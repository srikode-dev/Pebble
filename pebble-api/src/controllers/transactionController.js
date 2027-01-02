import mongoose from "mongoose";
import Account from "../models/Account.js";
import ArchivedTransaction from "../models/ArchivedTransaction.js";
import Category from "../models/Category.js";
import Transaction from "../models/Transaction.js";
import { getCreditTypeKeys } from "../services/accountKindService.js";
import { archiveEntry, restoreEntry } from "../services/archiveService.js";
import { getAccountBalance } from "../services/balanceService.js";
import { getNextCode } from "../services/transactionCodeService.js";
import { currentMonth, firstDay, lastDay, today } from "../utils/dateHelper.js";
import httpError from "../utils/httpError.js";
import { listTransactionsSchema, paginationSchema, transactionSchema } from "../validators/moneyValidator.js";

const plainRupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const paiseRupees = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2 });
const formatMoney = (paise) => {
  const rupees = Math.abs(paise) / 100;
  return `${paise < 0 ? "−" : ""}₹${Number.isInteger(rupees) ? plainRupees.format(rupees) : paiseRupees.format(rupees)}`;
};

/** The account must belong to this person, be active, and already be open on that date */
const checkAccount = async (userId, accountId, date) => {
  const account = await Account.findOne({ _id: accountId, userId });
  if (!account) throw httpError(404, "Account not found");
  if (account.isArchived) throw httpError(400, `${account.name} is archived`);
  if (date < account.openingDate) throw httpError(400, `${account.name} starts on ${account.openingDate}`);
  return account;
};

/** Expenses and transfers cannot spend or move more money than the account holds (or exceed a credit card limit) */
const checkBalance = async (userId, account, amount, excludeId = null) => {
  const [available, creditKeys] = await Promise.all([
    getAccountBalance(userId, account, excludeId),
    getCreditTypeKeys(userId),
  ]);

  if (creditKeys.has(account.type)) {
    if (account.creditLimit == null) return;
    const availableCredit = account.creditLimit + available;
    if (amount > availableCredit) {
      throw httpError(400, `Not enough credit limit on ${account.name} (${formatMoney(Math.max(0, availableCredit))} available)`);
    }
    return;
  }

  if (amount > available) {
    throw httpError(400, `Not enough money in ${account.name} (${formatMoney(Math.max(0, available))} available)`);
  }
};

/** Checks the input. Returns the exact fields to save, and the name used in the entry's code. */
const readEntry = async (userId, body, excludeId = null) => {
  const entry = transactionSchema.parse(body);
  if (entry.date > today()) throw httpError(400, "Date can't be in the future");
  const account = await checkAccount(userId, entry.accountId, entry.date);

  if (entry.type === "transfer") {
    if (entry.accountId === entry.toAccountId) throw httpError(400, "Choose two different accounts");
    await checkAccount(userId, entry.toAccountId, entry.date);
    await checkBalance(userId, account, entry.amount, excludeId);
    return { fields: { ...entry, categoryId: null }, codeName: "transfer" };
  }

  if (entry.type === "expense") {
    await checkBalance(userId, account, entry.amount, excludeId);
  }

  const category = await Category.findOne({ _id: entry.categoryId, userId, type: entry.type });
  if (!category) throw httpError(404, "Category not found");
  return { fields: { ...entry, toAccountId: null }, codeName: category.name };
};

const findEntry = async (req, model = Transaction) => {
  const transaction = await model.findOne({ _id: req.params.id, userId: req.user._id });
  if (!transaction) throw httpError(404, "Entry not found");
  return transaction;
};

/** Changing an old entry would change the balance of an archived account, so it is blocked */
const checkNotArchived = async ({ userId, accountId, toAccountId }) => {
  const ids = [accountId, toAccountId].filter(Boolean);
  const archived = await Account.findOne({ _id: { $in: ids }, userId, isArchived: true });
  if (archived) throw httpError(400, `${archived.name} is archived`);
};

/** GET /transactions?month=2027-01&from=2027-01-01&to=2027-01-07&date=2027-01-14&page=1&limit=25 */
export const listTransactions = async (req, res) => {
  const { month, date, from, to, accountId, page, limit, ...filters } = listTransactionsSchema.parse(req.query);
  if (from && to && from > to) throw httpError(400, "Start date can't be after end date");

  const activeMonth = month || currentMonth();
  let dateQuery;
  if (date) dateQuery = date;
  else if (from || to) dateQuery = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  else dateQuery = { $gte: firstDay(activeMonth), $lte: lastDay(activeMonth) };

  const query = { ...filters, userId: req.user._id, date: dateQuery };
  // A transfer belongs to both of its accounts
  if (accountId) query.$or = [{ accountId }, { toAccountId: accountId }];

  // Aggregate pipelines do not auto-cast string ObjectIds like find/countDocuments do
  const aggregateMatch = { ...query };
  if (aggregateMatch.categoryId) aggregateMatch.categoryId = new mongoose.Types.ObjectId(aggregateMatch.categoryId);
  if (accountId) {
    const objectId = new mongoose.Types.ObjectId(accountId);
    aggregateMatch.$or = [{ accountId: objectId }, { toAccountId: objectId }];
  }

  const skip = (page - 1) * limit;
  const [transactions, total, totals] = await Promise.all([
    Transaction.find(query).sort({ date: -1, createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    Transaction.countDocuments(query),
    Transaction.aggregate([
      { $match: aggregateMatch },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]),
  ]);

  const totalOf = (kind) => totals.find((row) => row._id === kind)?.total ?? 0;

  res.json({
    success: true,
    month: date || from || to ? null : activeMonth,
    transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      hasMore: skip + transactions.length < total,
    },
    summary: { spent: totalOf("expense"), income: totalOf("income") },
  });
};

/** POST /transactions */
export const createTransaction = async (req, res) => {
  const { fields, codeName } = await readEntry(req.user._id, req.body);
  const code = await getNextCode(req.user._id, codeName);
  const transaction = await Transaction.create({ ...fields, code, userId: req.user._id });
  res.status(201).json({ success: true, transaction });
};

/** PUT /transactions/:id - send the full entry again */
export const updateTransaction = async (req, res) => {
  const transaction = await findEntry(req);
  await checkNotArchived(transaction);
  const { fields } = await readEntry(req.user._id, req.body, transaction._id); // the code stays the same
  transaction.set(fields);
  await transaction.save();
  res.json({ success: true, transaction });
};

/** DELETE /transactions/:id - moves the entry to the archive, nothing is lost */
export const deleteTransaction = async (req, res) => {
  const transaction = await findEntry(req);
  await checkNotArchived(transaction);
  await archiveEntry(req.user._id, transaction._id);
  res.json({ success: true });
};

/** GET /transactions/archive - deleted entries, latest first */
export const listArchive = async (req, res) => {
  const { page, limit } = paginationSchema.parse(req.query);
  const query = { userId: req.user._id };
  const skip = (page - 1) * limit;

  const [transactions, total] = await Promise.all([
    ArchivedTransaction.find(query).sort({ deletedAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    ArchivedTransaction.countDocuments(query),
  ]);

  res.json({
    success: true,
    transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      hasMore: skip + transactions.length < total,
    },
  });
};

/** POST /transactions/:id/restore */
export const restoreTransaction = async (req, res) => {
  const archived = await findEntry(req, ArchivedTransaction);
  await checkNotArchived(archived);
  if (archived.type === "expense" || archived.type === "transfer") {
    const account = await Account.findOne({ _id: archived.accountId, userId: req.user._id });
    if (account) await checkBalance(req.user._id, account, archived.amount);
  }
  await restoreEntry(req.user._id, archived._id);
  res.json({ success: true, transaction: await findEntry(req) });
};
