import AccountKind from "../models/AccountKind.js";

export const STARTER_ACCOUNT_KINDS = [
  ["daily", "Daily spend", "daily", "Day-to-day spending"],
  ["salary", "Salary", "salary", "Salary & main inflows"],
  ["bills", "Bills & rent", "bills", "Rent & fixed expenses"],
  ["holding", "Temp holding", "holding", "Held until payment date"],
  ["savings", "Savings", "savings", "Money you set aside"],
  ["cash", "Cash", "cash", "In your wallet"],
  ["credit", "Credit card", "credit", "Pay later, repay from bank"],
];

export const buildStarterAccountKinds = (userId) =>
  STARTER_ACCOUNT_KINDS.map(([key, name, icon, hint]) => ({ userId, key, name, icon, hint }));

/** Seeds starter account kinds for existing users created before this master or new kinds existed */
export const ensureAccountKinds = async (userId) => {
  const existing = await AccountKind.find({ userId }).select("key name").lean();
  if (existing.length === 0) {
    await AccountKind.insertMany(buildStarterAccountKinds(userId), { ordered: false }).catch(() => {});
    return;
  }

  const hasCredit = existing.some((item) => item.key === "credit" || item.name.toLowerCase() === "credit card");
  if (!hasCredit) {
    const credit = STARTER_ACCOUNT_KINDS.find(([key]) => key === "credit");
    if (credit) {
      const [key, name, icon, hint] = credit;
      await AccountKind.create({ userId, key, name, icon, hint }).catch(() => {});
    }
  }
};

/** Returns account kind keys that behave as credit cards */
export const getCreditTypeKeys = async (userId) => {
  const kinds = await AccountKind.find({ userId, $or: [{ key: "credit" }, { icon: "credit" }] })
    .select("key")
    .lean();
  return new Set(["credit", ...kinds.map((item) => item.key)]);
};

/** Turns "Daily Returns!" into "daily-returns", or a unique fallback key */
export const makeKindKey = async (userId, name) => {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "custom";
  let candidate = base;
  let suffix = 2;
  while (await AccountKind.exists({ userId, key: candidate })) {
    candidate = `${base.slice(0, 28)}-${suffix}`;
    suffix += 1;
  }
  return candidate;
};
