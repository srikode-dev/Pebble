import Transaction from "../models/Transaction.js";
import { getMonthStatements } from "../services/balanceService.js";
import { getMonthReport, getSafeToSpend, getTrend, summarizeCreditUsage } from "../services/reportService.js";
import { currentMonth, today } from "../utils/dateHelper.js";
import { monthSchema } from "../validators/moneyValidator.js";

/** GET /reports/dashboard - everything the Home screen needs, in one call */
export const getDashboard = async (req, res) => {
  const userId = req.user._id;
  const month = currentMonth();

  const [statements, report, todayEntries] = await Promise.all([
    getMonthStatements(userId, month),
    getMonthReport(userId, month),
    Transaction.find({ userId, date: today() }).sort({ createdAt: -1, _id: -1 }).limit(50).lean(),
  ]);

  const accounts = statements
    .filter((account) => !account.isArchived)
    .map(({ _id, name, type, purpose, isCredit, creditLimit, statement }) => ({
      id: _id,
      name,
      type,
      purpose,
      isCredit: Boolean(isCredit),
      creditLimit: isCredit ? (creditLimit ?? null) : null,
      balance: statement.closing,
    }));

  const cashAccounts = accounts.filter((account) => !account.isCredit);
  const daily = accounts.find((account) => String(account.id) === String(req.user.defaultAccountId));
  const spentToday = todayEntries
    .filter((entry) => entry.type === "expense")
    .reduce((total, entry) => total + entry.amount, 0);

  res.json({
    success: true,
    today: today(),
    accounts,
    totalBalance: cashAccounts.reduce((total, account) => total + account.balance, 0),
    creditUsage: summarizeCreditUsage(accounts),
    spentToday,
    dailyBudget: req.user.dailyBudget ?? 10000,
    safeToSpend: getSafeToSpend(daily?.balance ?? 0),
    report,
    todayEntries,
  });
};

/** GET /reports/monthly?month=2027-01 */
export const getMonthly = async (req, res) => {
  const { month } = monthSchema.parse({ month: req.query.month || currentMonth() });
  const [report, trend] = await Promise.all([getMonthReport(req.user._id, month), getTrend(req.user._id, month)]);
  res.json({ success: true, report, trend });
};
