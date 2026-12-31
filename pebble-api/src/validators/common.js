import { z } from "zod";
import { isRealDate } from "../utils/dateHelper.js";

export const id = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
export const name = z.string().trim().min(1, "Name is required").max(40, "Name is too long");
export const paise = z.number().int("Amount must be in paise").max(100_000_000_000, "Amount is too large");
export const date = z.string().refine((text) => /^\d{4}-\d{2}-\d{2}$/.test(text) && isRealDate(text), "Invalid date");
export const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must look like 2027-01");
export const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"));
// bcrypt ignores everything after 72 bytes. Some letters take more than one byte, so bytes are counted.
export const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .refine((text) => Buffer.byteLength(text) <= 72, "Password is too long");
