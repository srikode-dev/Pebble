import AccountKind from "../models/AccountKind.js";

export const STARTER_ACCOUNT_KINDS = [
  ["daily", "Daily spend", "daily", "Day-to-day spending"],
  ["salary", "Salary", "salary", "Salary & main inflows"],
  ["bills", "Bills & rent", "bills", "Rent & fixed expenses"],
  ["holding", "Temp holding", "holding", "Held until payment date"],
  ["savings", "Savings", "savings", "Money you set aside"],
  ["cash", "Cash", "cash", "In your wallet"],
];

export const buildStarterAccountKinds = (userId) =>
  STARTER_ACCOUNT_KINDS.map(([key, name, icon, hint]) => ({ userId, key, name, icon, hint }));

/** Seeds starter account kinds for existing users created before this master existed */
export const ensureAccountKinds = async (userId) => {
  if (await AccountKind.exists({ userId })) return;
  await AccountKind.insertMany(buildStarterAccountKinds(userId), { ordered: false }).catch(() => {});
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
