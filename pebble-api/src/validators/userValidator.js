import { z } from "zod";
import { email, id, name, paise, password } from "./common.js";

export const loginSchema = z.object({ email, password: z.string().min(1, "Password is required") });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: password });
export const updateMeSchema = z.object({
  name: name.optional(),
  defaultAccountId: id.optional(),
  dailyBudget: paise.positive("Daily budget must be more than 0").optional(),
});

export const addFriendSchema = z.object({ name, email, temporaryPassword: password });
export const updateFriendSchema = z.object({ isActive: z.boolean() });
export const resetPasswordSchema = z.object({ temporaryPassword: password });
