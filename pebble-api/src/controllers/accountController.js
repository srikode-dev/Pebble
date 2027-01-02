import Account from "../models/Account.js";
import { getCreditTypeKeys } from "../services/accountKindService.js";
import { getMonthStatements } from "../services/balanceService.js";
import { currentMonth, today } from "../utils/dateHelper.js";
import httpError from "../utils/httpError.js";
import { createAccountSchema, monthSchema, updateAccountSchema } from "../validators/moneyValidator.js";

/** GET /accounts?month=2027-01 - every account with its statement for that month */
export const listAccounts = async (req, res) => {
  const { month } = monthSchema.parse({ month: req.query.month || currentMonth() });
  res.json({ success: true, month, accounts: await getMonthStatements(req.user._id, month) });
};

/** POST /accounts */
export const createAccount = async (req, res) => {
  const data = createAccountSchema.parse(req.body);
  if (data.openingDate > today()) throw httpError(400, "Start date can't be in the future");

  const creditKeys = await getCreditTypeKeys(req.user._id);
  const isCredit = creditKeys.has(data.type);
  const account = await Account.create({
    ...data,
    creditLimit: isCredit ? (data.creditLimit ?? null) : null,
    userId: req.user._id,
  });

  // The first daily account becomes the default for quick add
  if (!req.user.defaultAccountId && !isCredit && account.type === "daily") {
    req.user.defaultAccountId = account._id;
    await req.user.save();
  }
  res.status(201).json({ success: true, account });
};

/** PATCH /accounts/:id */
export const updateAccount = async (req, res) => {
  const changes = updateAccountSchema.parse(req.body);
  const account = await Account.findOne({ _id: req.params.id, userId: req.user._id });
  if (!account) throw httpError(404, "Account not found");

  account.set(changes);
  const isCredit = (await getCreditTypeKeys(req.user._id)).has(account.type);
  if (!isCredit) account.creditLimit = null;

  if (account.isArchived) {
    if (String(req.user.defaultAccountId) === String(account._id)) {
      throw httpError(400, "Choose another default account first");
    }
    // An archived account must be empty/paid off, so no money or usage disappears from totals
    const statements = await getMonthStatements(req.user._id, currentMonth());
    const saved = statements.find((item) => String(item._id) === String(account._id));
    const balance = saved.statement.closing - saved.openingBalance + account.openingBalance;
    if (balance !== 0) {
      throw httpError(
        400,
        isCredit && balance < 0 ? "Pay off the remaining credit usage before archiving" : "Move the remaining money out before archiving"
      );
    }
  }

  await account.save();
  res.json({ success: true, account });
};
