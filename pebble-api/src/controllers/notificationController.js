import crypto from "node:crypto";
import { CRON_SECRET } from "../config/envConfig.js";
import PushSubscription from "../models/PushSubscription.js";
import { isPushConfigured, pickReminderMessage, pushNotification, sendDailyReminders } from "../services/reminderService.js";
import httpError from "../utils/httpError.js";
import { pushSubscriptionSchema } from "../validators/userValidator.js";

const safeEquals = (a, b) => {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

/** POST /notifications/subscribe */
export const subscribe = async (req, res) => {
  if (!isPushConfigured()) throw httpError(503, "Reminders are not enabled on the server yet");
  const { endpoint, keys } = pushSubscriptionSchema.parse(req.body);

  await PushSubscription.findOneAndUpdate(
    { endpoint },
    { userId: req.user._id, endpoint, keys },
    { upsert: true, new: true }
  );

  if (!req.user.reminderEnabled) {
    req.user.reminderEnabled = true;
    await req.user.save();
  }

  res.status(201).json({ success: true, reminderEnabled: true });
};

/** DELETE /notifications/subscribe */
export const unsubscribe = async (req, res) => {
  const endpoint = req.body?.endpoint;
  if (typeof endpoint === "string" && endpoint) {
    await PushSubscription.deleteOne({ userId: req.user._id, endpoint });
  } else {
    await PushSubscription.deleteMany({ userId: req.user._id });
  }

  req.user.reminderEnabled = false;
  await req.user.save();
  res.json({ success: true, reminderEnabled: false });
};

/** POST /notifications/test - sends a real sample reminder to this person's devices */
export const sendTestNotification = async (req, res) => {
  if (!isPushConfigured()) throw httpError(503, "Reminders are not enabled on the server yet");
  const subs = await PushSubscription.find({ userId: req.user._id }).lean();
  if (!subs.length) throw httpError(400, "Turn on reminders on this device first");

  const message = pickReminderMessage();
  let sent = 0;
  for (const sub of subs) {
    try {
      await pushNotification(sub, message);
      sent += 1;
    } catch (error) {
      if (error?.statusCode === 404 || error?.statusCode === 410) {
        await PushSubscription.deleteOne({ _id: sub._id });
      }
    }
  }

  if (!sent) throw httpError(400, "This device subscription expired. Please turn reminders off and on again.");
  res.json({ success: true, message: "Test reminder sent" });
};

/** GET /cron/daily-reminder - triggered at 9:00 PM IST by Vercel Cron */
export const runDailyReminderCron = async (req, res) => {
  const auth = req.headers.authorization || "";
  const expected = `Bearer ${CRON_SECRET}`;
  if (!CRON_SECRET || !safeEquals(auth, expected)) throw httpError(401, "Unauthorized");
  if (!isPushConfigured()) throw httpError(503, "Push notifications are not configured");

  const result = await sendDailyReminders();
  res.json({ success: true, ...result });
};
