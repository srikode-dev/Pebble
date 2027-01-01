import dotenv from "dotenv";
dotenv.config({ quiet: true });

const isLocalOrigin = (url) => /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url);

export const PORT = process.env.PORT || 5000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const MONGO_URI = process.env.MONGO_URI;
export const JWT_SECRET = process.env.JWT_SECRET;
export const CLIENT_URLS = (process.env.CLIENT_URLS || "")
  .split(",")
  .map((url) => url.trim().replace(/\/+$/, ""))
  .filter((url) => url && (NODE_ENV !== "production" || !isLocalOrigin(url)));

export const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || "";
export const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || "";
export const VAPID_SUBJECT = process.env.VAPID_SUBJECT || "mailto:admin@pebble.app";
export const CRON_SECRET = process.env.CRON_SECRET || "";

// Stop at once with a clear message instead of failing later in a confusing way
if (!MONGO_URI || !JWT_SECRET) {
  throw new Error("MONGO_URI and JWT_SECRET must be set in the .env file");
}

// A short secret can be guessed, and then anyone could make their own login token
if (JWT_SECRET.length < 32) throw new Error("JWT_SECRET must have at least 32 characters");
