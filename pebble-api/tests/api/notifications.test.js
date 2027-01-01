import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { generateVAPIDKeys } from "web-push";

const keys = generateVAPIDKeys();
process.env.VAPID_PUBLIC_KEY = keys.publicKey;
process.env.VAPID_PRIVATE_KEY = keys.privateKey;
process.env.CRON_SECRET = "test-cron-secret-for-pebble-reminders";

const { today } = await import("../../src/utils/dateHelper.js");
const { default: PushSubscription } = await import("../../src/models/PushSubscription.js");
const { REMINDER_MESSAGES, sendDailyReminders } = await import("../../src/services/reminderService.js");
const { addAccount, addEntry, addPerson, call, findCategory, startTestApp, stopTestApp } = await import("./testApp.js");

before(startTestApp);
after(stopTestApp);

const fakeSub = (suffix) => ({
  endpoint: `https://push.example.test/${suffix}`,
  keys: { p256dh: `p256dh-${suffix}`, auth: `auth-${suffix}` },
});

test("subscribes, unsubscribes, and exposes vapidPublicKey", async () => {
  const { body: keyBody } = await call("GET", "/security/key");
  assert.equal(keyBody.vapidPublicKey, keys.publicKey);

  const { token } = await addPerson("Nisha");
  const sub = fakeSub("nisha-phone");

  const res = await call("POST", "/notifications/subscribe", { token, body: sub });
  assert.equal(res.status, 201);
  assert.equal(res.body.reminderEnabled, true);
  assert.equal((await call("GET", "/auth/me", { token })).body.user.reminderEnabled, true);

  const del = await call("DELETE", "/notifications/subscribe", { token, body: { endpoint: sub.endpoint } });
  assert.equal(del.status, 200);
  assert.equal(del.body.reminderEnabled, false);
});

test("cron route requires CRON_SECRET", async () => {
  assert.equal((await call("GET", "/cron/daily-reminder")).status, 401);
  assert.equal((await call("GET", "/cron/daily-reminder", { token: "wrong" })).status, 401);
});

test("daily reminders skip users who logged today, send varied messages, and clean expired subs", async () => {
  const loggedUser = await addPerson("Omkar");
  const quietUser = await addPerson("Priya");

  const accountId = await addAccount(loggedUser.token, { name: "BOI", type: "daily", openingBalance: 50000, openingDate: today() });
  await addEntry(loggedUser.token, { type: "expense", amount: 5000, accountId, categoryId: await findCategory(loggedUser.token, "Food"), date: today() });

  await call("POST", "/notifications/subscribe", { token: loggedUser.token, body: fakeSub("omkar-1") });
  await call("POST", "/notifications/subscribe", { token: quietUser.token, body: fakeSub("priya-active") });
  await call("POST", "/notifications/subscribe", { token: quietUser.token, body: fakeSub("priya-expired") });

  const delivered = [];
  const result = await sendDailyReminders({
    sendFn: async (sub, message) => {
      if (sub.endpoint.endsWith("priya-expired")) throw Object.assign(new Error("Gone"), { statusCode: 410 });
      delivered.push({ endpoint: sub.endpoint, message });
    },
  });

  assert.equal(result.skipped, 1);
  assert.equal(result.sent, 1);
  assert.equal(result.removed, 1);
  assert.equal(delivered.length, 1);
  assert.equal(delivered[0].endpoint, "https://push.example.test/priya-active");
  assert.ok(REMINDER_MESSAGES.some((m) => m.title === delivered[0].message.title && m.body === delivered[0].message.body));
  assert.equal(await PushSubscription.countDocuments({ endpoint: "https://push.example.test/priya-expired" }), 0);
});
