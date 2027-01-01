import { z } from "zod";
import { email, id, name, paise, password } from "./common.js";

export const loginSchema = z.object({ email, password: z.string().min(1, "Password is required") });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: password });
export const updateMeSchema = z.object({
  name: name.optional(),
  defaultAccountId: id.optional(),
  dailyBudget: paise.positive("Daily budget must be more than 0").optional(),
  reminderEnabled: z.boolean().optional(),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url("Invalid push endpoint").max(2048),
  keys: z.object({
    p256dh: z.string().min(1).max(512),
    auth: z.string().min(1).max(512),
  }),
});

export const addFriendSchema = z.object({ name, email, temporaryPassword: password });
export const updateFriendSchema = z.object({ isActive: z.boolean() });
export const resetPasswordSchema = z.object({ temporaryPassword: password });
