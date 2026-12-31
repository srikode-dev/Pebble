import Account from "../models/Account.js";
import ArchivedTransaction from "../models/ArchivedTransaction.js";
import Category from "../models/Category.js";
import Transaction from "../models/Transaction.js";
import { archiveEntry, restoreEntry } from "../services/archiveService.js";
import { getNextCode } from "../services/transactionCodeService.js";
import { currentMonth, firstDay, lastDay, today } from "../utils/dateHelper.js";
import httpError from "../utils/httpError.js";
import { listTransactionsSchema, transactionSchema } from "../validators/moneyValidator.js";

/** The account must belong to this person, be active, and already be open on that date */
const checkAccount = async (userId, accountId, date) => {
  const account = await Account.findOne({ _id: accountId, userId });
  if (!account) throw httpError(404, "Account not found");
  if (account.isArchived) throw httpError(400, `${account.name} is archived`);
  if (date < account.openingDate) throw httpError(400, `${account.name} starts on ${account.openingDate}`);
};

/** Checks the input. Returns the exact fields to save, and the name used in the entry's code. */
const readEntry = async (userId, body) => {
  const entry = transactionSchema.parse(body);
  if (entry.date > today()) throw httpError(400, "Date can't be in the future");
  await checkAccount(userId, entry.accountId, entry.date);

  if (entry.type === "transfer") {
    if (entry.accountId === entry.toAccountId) throw httpError(400, "Choose two different accounts");
    await checkAccount(userId, entry.toAccountId, entry.date);
    return { fields: { ...entry, categoryId: null }, codeName: "transfer" };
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

/** GET /transactions?month=2027-01&type=expense&accountId=...&categoryId=... */
export const listTransactions = async (req, res) => {
  const { month, accountId, ...filters } = listTransactionsSchema.parse({ month: currentMonth(), ...req.query });

  const query = { ...filters, userId: req.user._id, date: { $gte: firstDay(month), $lte: lastDay(month) } };
  // A transfer belongs to both of its accounts
  if (accountId) query.$or = [{ accountId }, { toAccountId: accountId }];

  const transactions = await Transaction.find(query).sort({ date: -1, createdAt: -1 });
  res.json({ success: true, month, transactions });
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
  const { fields } = await readEntry(req.user._id, req.body); // the code stays the same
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
  const transactions = await ArchivedTransaction.find({ userId: req.user._id }).sort({ deletedAt: -1 });
  res.json({ success: true, transactions });
};

/** POST /transactions/:id/restore */
export const restoreTransaction = async (req, res) => {
  const archived = await findEntry(req, ArchivedTransaction);
  await checkNotArchived(archived);
  await restoreEntry(req.user._id, archived._id);
  res.json({ success: true, transaction: await findEntry(req) });
};
