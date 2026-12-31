import { z } from "zod";
import { date, id, month, name, paise } from "./common.js";

export const createAccountSchema = z.object({
  name,
  type: z.enum(["daily", "savings", "cash"]),
  openingBalance: paise,
  openingDate: date,
});

export const updateAccountSchema = z.object({
  name: name.optional(),
  openingBalance: paise.optional(),
  isArchived: z.boolean().optional(),
});

const icon = z.string().max(20);
const monthlyLimit = paise.positive("Limit must be more than 0").nullable();

export const createCategorySchema = z.object({
  name,
  type: z.enum(["expense", "income"]),
  icon: icon.optional(),
  monthlyLimit: monthlyLimit.optional(),
});

export const updateCategorySchema = z.object({
  name: name.optional(),
  icon: icon.optional(),
  monthlyLimit: monthlyLimit.optional(),
  isArchived: z.boolean().optional(),
});

// Shared by all three entry types
const entry = {
  amount: paise.positive("Amount must be more than 0"),
  accountId: id,
  date,
  note: z.string().trim().max(100, "Note is too long").default(""),
};

// The "type" field decides which other fields are needed
export const transactionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("expense"), categoryId: id, ...entry }),
  z.object({ type: z.literal("income"), categoryId: id, ...entry }),
  z.object({ type: z.literal("transfer"), toAccountId: id, ...entry }),
]);

export const listTransactionsSchema = z.object({
  month,
  type: z.enum(["expense", "income", "transfer"]).optional(),
  accountId: id.optional(),
  categoryId: id.optional(),
});

export const monthSchema = z.object({ month });
