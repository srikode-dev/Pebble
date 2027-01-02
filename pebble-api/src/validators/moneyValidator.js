import { z } from "zod";
import { date, id, month, name, paise } from "./common.js";

const accountType = z.string().trim().toLowerCase().min(1, "Choose a kind").max(40, "Kind is too long");
const purpose = z.string().trim().max(40, "Purpose is too long");
const kindIcon = z.enum(["daily", "salary", "bills", "holding", "savings", "cash", "credit", "other"]);
const creditLimit = paise.positive("Credit limit must be more than 0").nullable().optional();

export const createAccountKindSchema = z.object({
  name,
  icon: kindIcon.default("other"),
  hint: purpose.default(""),
});

export const updateAccountKindSchema = z.object({
  name: name.optional(),
  icon: kindIcon.optional(),
  hint: purpose.optional(),
  isArchived: z.boolean().optional(),
});

export const createAccountSchema = z.object({
  name,
  type: accountType,
  purpose: purpose.default(""),
  openingBalance: paise,
  openingDate: date,
  creditLimit,
});

export const updateAccountSchema = z.object({
  name: name.optional(),
  type: accountType.optional(),
  purpose: purpose.optional(),
  openingBalance: paise.optional(),
  creditLimit,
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

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const listTransactionsSchema = paginationSchema.extend({
  month: month.optional(),
  date: date.optional(),
  from: date.optional(),
  to: date.optional(),
  type: z.enum(["expense", "income", "transfer"]).optional(),
  accountId: id.optional(),
  categoryId: id.optional(),
});

export const monthSchema = z.object({ month });
