import { rateLimit } from "express-rate-limit";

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

// Only wrong passwords count
export const loginLimiter = limiter(5, "Too many failed logins. Please wait 15 minutes.", {
  skipSuccessfulRequests: true,
});
