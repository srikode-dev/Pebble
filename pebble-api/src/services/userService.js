import bcrypt from "bcrypt";
import Category from "../models/Category.js";
import User from "../models/User.js";

const STARTER_CATEGORIES = [
  ["Food", "expense", "food"],
  ["Groceries", "expense", "groceries"],
  ["Travel", "expense", "travel"],
  ["Bills", "expense", "bills"],
  ["Shopping", "expense", "shopping"],
  ["Health", "expense", "health"],
  ["Recharge", "expense", "recharge"],
  ["Other", "expense", "other"],
  ["Salary", "income", "salary"],
  ["Freelance", "income", "freelance"],
  ["Refund", "income", "refund"],
  ["Other", "income", "other"],
];

export const hashPassword = (password) => bcrypt.hash(password, 12);

/** Creates a person together with their starter categories */
export const createUser = async ({ name, email, password, role = "member", mustChangePassword = true }) => {
  const passwordHash = await hashPassword(password);
  const user = await User.create({ name, email, passwordHash, role, mustChangePassword });

  await Category.insertMany(
    STARTER_CATEGORIES.map(([categoryName, type, icon]) => ({ userId: user._id, name: categoryName, type, icon }))
  );
  return user;
};
