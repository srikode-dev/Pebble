import Category from "../models/Category.js";
import Transaction from "../models/Transaction.js";
import { currentMonth, daysInMonth, firstDay, lastDay, shiftMonth, today } from "../utils/dateHelper.js";

/** How many days of this month are over, counting today. A past month counts in full. */
const daysPassed = (month) => {
  if (month < currentMonth()) return daysInMonth(month);
  if (month > currentMonth()) return 0;
  return Number(today().slice(8));
};

const sum = (rows) => rows.reduce((total, row) => total + row.total, 0);

/** Income, spending, daily spend and category totals for one month. Transfers are never counted. */
export const getMonthReport = async (userId, month) => {
  const [totals, categories] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId, type: { $ne: "transfer" }, date: { $gte: firstDay(month), $lte: lastDay(month) } } },
      { $group: { _id: { type: "$type", date: "$date", category: "$categoryId" }, total: { $sum: "$amount" } } },
    ]),
    Category.find({ userId, type: "expense" }).lean(),
  ]);

  const expenses = totals.filter((row) => row._id.type === "expense");
  const income = sum(totals.filter((row) => row._id.type === "income"));
  const spent = sum(expenses);

  const byDay = Array.from({ length: daysInMonth(month) }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, "0")}`;
    return { date, spent: sum(expenses.filter((row) => row._id.date === date)) };
  });

  const byCategory = categories
    .map(({ _id, name, icon, monthlyLimit, isArchived }) => ({
      categoryId: _id,
      name,
      icon,
      monthlyLimit: isArchived ? null : monthlyLimit, // an archived category has no limit to watch
      spent: sum(expenses.filter((row) => String(row._id.category) === String(_id))),
    }))
    .filter((category) => category.spent > 0 || category.monthlyLimit)
    .sort((a, b) => b.spent - a.spent);

  const passed = daysPassed(month);
  const averagePerDay = passed ? Math.round(spent / passed) : 0;

  return {
    month,
    income,
    spent,
    notSpent: income - spent,
    averagePerDay,
    expectedByMonthEnd: passed ? Math.round((spent / passed) * daysInMonth(month)) : 0,
    byDay,
    byCategory,
  };
};

/** Income and spending for the last few months, oldest first */
export const getTrend = async (userId, lastMonth, count = 6) => {
  const months = Array.from({ length: count }, (_, index) => shiftMonth(lastMonth, index - count + 1));

  const totals = await Transaction.aggregate([
    { $match: { userId, type: { $ne: "transfer" }, date: { $gte: firstDay(months[0]), $lte: lastDay(lastMonth) } } },
    { $group: { _id: { month: { $substrBytes: ["$date", 0, 7] }, type: "$type" }, total: { $sum: "$amount" } } },
  ]);

  const totalFor = (month, type) => sum(totals.filter((row) => row._id.month === month && row._id.type === type));
  return months.map((month) => ({ month, income: totalFor(month, "income"), spent: totalFor(month, "expense") }));
};

/** Balance of the daily account, shared equally over the days left in this month (today included) */
export const getSafeToSpend = (dailyBalance) => {
  const daysLeft = daysInMonth(currentMonth()) - Number(today().slice(8)) + 1;
  return { daysLeft, amount: Math.floor(Math.max(0, dailyBalance) / daysLeft) };
};

/** Summarizes active credit card accounts for the compact dashboard indicator */
export const summarizeCreditUsage = (accounts) => {
  const creditAccounts = accounts.filter((account) => account.isCredit);
  const used = creditAccounts.reduce((total, account) => total + Math.max(0, -account.balance), 0);
  const allHaveLimit = creditAccounts.length > 0 && creditAccounts.every((account) => account.creditLimit != null);
  const limit = allHaveLimit
    ? creditAccounts.reduce((total, account) => total + account.creditLimit, 0)
    : null;

  return {
    count: creditAccounts.length,
    used,
    limit,
    cards: creditAccounts.map(({ id, name, balance, creditLimit }) => ({
      id,
      name,
      used: Math.max(0, -balance),
      limit: creditLimit ?? null,
    })),
  };
};
