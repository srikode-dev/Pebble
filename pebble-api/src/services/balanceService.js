import Account from "../models/Account.js";
import Transaction from "../models/Transaction.js";
import { firstDay, lastDay } from "../utils/dateHelper.js";

/**
 * Turns each entry into "account + kind + change" lines.
 * Income and expense give one line. A transfer gives two: out of one account, into another.
 */
const minusAmount = { $multiply: ["$amount", -1] };

const toLines = {
  $switch: {
    branches: [
      { case: { $eq: ["$type", "income"] }, then: [{ account: "$accountId", kind: "income", change: "$amount" }] },
      { case: { $eq: ["$type", "expense"] }, then: [{ account: "$accountId", kind: "spent", change: minusAmount }] },
    ],
    default: [
      { account: "$accountId", kind: "movedOut", change: minusAmount },
      { account: "$toAccountId", kind: "movedIn", change: "$amount" },
    ],
  },
};

/**
 * What happened in every account in one month.
 *
 * opening = starting balance + everything before this month  (this is the carry forward)
 * closing = opening + everything in this month
 */
export const getMonthStatements = async (userId, month) => {
  const monthStart = firstDay(month);
  const monthEnd = lastDay(month);

  const [accounts, totals] = await Promise.all([
    Account.find({ userId, openingDate: { $lte: monthEnd } }).sort({ createdAt: 1 }).lean(),
    Transaction.aggregate([
      { $match: { userId, date: { $lte: monthEnd } } },
      { $project: { lines: toLines, isEarlier: { $lt: ["$date", monthStart] } } },
      { $unwind: "$lines" },
      {
        $group: {
          _id: { account: "$lines.account", kind: "$lines.kind", isEarlier: "$isEarlier" },
          total: { $sum: "$lines.change" },
        },
      },
    ]),
  ]);

  return accounts.map((account) => {
    const statement = { opening: account.openingBalance, income: 0, movedIn: 0, movedOut: 0, spent: 0 };

    for (const { _id, total } of totals) {
      if (String(_id.account) !== String(account._id)) continue;
      if (_id.isEarlier) statement.opening += total;
      else statement[_id.kind] += total;
    }

    const { opening, income, movedIn, movedOut, spent } = statement;
    return { ...account, statement: { ...statement, closing: opening + income + movedIn + movedOut + spent } };
  });
};
