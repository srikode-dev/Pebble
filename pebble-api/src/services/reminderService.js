import { sendNotification, setVapidDetails } from "web-push";
import { VAPID_PRIVATE_KEY, VAPID_PUBLIC_KEY, VAPID_SUBJECT } from "../config/envConfig.js";
import logger from "../config/logger.js";
import PushSubscription from "../models/PushSubscription.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";
import { today } from "../utils/dateHelper.js";

// Privacy-safe evening nudges (never expose balances or amounts on the lock screen)
export const REMINDER_MESSAGES = [
  { title: "Pebble · 9 PM check-in", body: "Quick 10-second log before you unwind. Drop today's spends in!" },
  { title: "Small spends add up ✨", body: "Tea, UPI, cab, or snacks—log today's pebbles before they slip your mind." },
  { title: "Wrap up your day cleanly", body: "Your future self will thank you tomorrow morning. Tap to log today!" },
  { title: "Keep your streak alive", body: "Nothing logged today yet. Any quick spends to add before bed?" },
  { title: "Bedtime balance check 🌙", body: "Take 15 seconds to record today's expenses while they're fresh." },
  { title: "Every rupee has a story", body: "Where did today's money go? Tap to save your entries in two taps." },
  { title: "End-of-day Pebble nudge", body: "Before the day ends, toss today's expenses onto the stack." },
  { title: "Daily budget check-in", body: "See how today went against your daily budget—tap to add any spends!" },
  { title: "Stay on top of your month", body: "A quick log tonight keeps your reports crystal clear tomorrow." },
  { title: "Pocket check! 🪙", body: "Any cash or UPI payments today? Add them now in a few taps." },
];

export const isPushConfigured = () => Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);

let configured = false;
const ensureVapid = () => {
  if (!isPushConfigured()) throw new Error("Push notifications are not configured yet");
  if (!configured) {
    setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    configured = true;
  }
};

/** Rotates through messages by day so users see varied nudges across the month */
export const pickReminderMessage = (dateText = today(), seed = 0) => {
  const dayNum = Number(dateText.replaceAll("-", "")) || 0;
  return REMINDER_MESSAGES[(dayNum + seed) % REMINDER_MESSAGES.length];
};

/** Sends one Web Push payload with a 3-hour TTL so off-overnight devices don't get stale morning nags */
export const pushNotification = async (subscription, message) => {
  ensureVapid();
  const payload = JSON.stringify({ ...message, url: "/add" });
  return sendNotification(
    { endpoint: subscription.endpoint, keys: subscription.keys },
    payload,
    { TTL: 3 * 60 * 60 }
  );
};

/** Sends the 9 PM daily reminder to opted-in users who haven't logged an entry today */
export const sendDailyReminders = async ({ sendFn = pushNotification } = {}) => {
  const currentDay = today();
  const users = await User.find({ isActive: true, reminderEnabled: true }).select("_id").lean();
  if (!users.length) return { sent: 0, skipped: 0, removed: 0, failed: 0 };

  let sent = 0;
  let skipped = 0;
  let removed = 0;
  let failed = 0;

  for (let i = 0; i < users.length; i += 1) {
    const userId = users[i]._id;
    const hasEntryToday = await Transaction.exists({ userId, date: currentDay });
    if (hasEntryToday) {
      skipped += 1;
      continue;
    }

    const subscriptions = await PushSubscription.find({ userId }).lean();
    if (!subscriptions.length) continue;

    const message = pickReminderMessage(currentDay, i);
    for (const sub of subscriptions) {
      try {
        await sendFn(sub, message);
        sent += 1;
      } catch (error) {
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
          removed += 1;
        } else {
          failed += 1;
          logger.error(`Push send failed: ${error?.message}`);
        }
      }
    }
  }

  return { sent, skipped, removed, failed };
};
