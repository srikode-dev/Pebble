import bcrypt from "bcrypt";
import mongoose from "mongoose";
import AccountKind from "../models/AccountKind.js";
import Category from "../models/Category.js";
import User from "../models/User.js";
import { buildStarterAccountKinds } from "./accountKindService.js";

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

/** Creates a person together with their starter categories: both are saved, or neither */
export const createUser = async ({ name, email, password, role = "member", mustChangePassword = true }) => {
  const passwordHash = await hashPassword(password);
  const user = new User({ name, email, passwordHash, role, mustChangePassword });
  const categories = STARTER_CATEGORIES.map(([categoryName, type, icon]) => ({
    userId: user._id, name: categoryName, type, icon,
  }));

  await mongoose.connection.transaction(async (session) => {
    await user.save({ session });
    await Category.insertMany(categories, { session });
    await AccountKind.insertMany(buildStarterAccountKinds(user._id), { session });
  });
  return user;
};
