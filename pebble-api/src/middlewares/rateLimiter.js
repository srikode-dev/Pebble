import { rateLimit } from "express-rate-limit";
import MongoLimitStore from "../utils/mongoLimitStore.js";

const limiter = (max, message, extra = {}) =>
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: max,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
    ...extra,
  });

export const globalLimiter = limiter(500, "Too many requests. Please wait a few minutes.");

// Only failed tries count
export const loginLimiter = limiter(5, "Too many failed logins. Please wait 15 minutes.", {
  skipSuccessfulRequests: true,
  store: new MongoLimitStore("login"),
});

// Stops someone with a stolen token from guessing the current password
export const passwordLimiter = limiter(5, "Too many failed tries. Please wait 15 minutes.", {
  skipSuccessfulRequests: true,
  store: new MongoLimitStore("password"),
});
