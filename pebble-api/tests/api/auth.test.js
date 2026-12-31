import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../../src/config/envConfig.js";
import LoginAttempt from "../../src/models/LoginAttempt.js";
import User from "../../src/models/User.js";
import MongoLimitStore from "../../src/utils/mongoLimitStore.js";
import { addPerson, call, PASSWORD, startTestApp, stopTestApp } from "./testApp.js";

let person;
before(async () => {
  await startTestApp();
  person = await addPerson("Asha", "owner");
});
after(stopTestApp);

const login = (email, password) => call("POST", "/auth/login", { body: { email, password } });

test("login gives a token and never the password hash", async () => {
  const { status, body } = await login(person.email, PASSWORD);
  assert.equal(status, 200);
  assert.ok(body.token);
  assert.doesNotMatch(JSON.stringify(body), /passwordHash|\$2b\$/);

  const saved = await User.findById(person.id).select("+passwordHash");
  assert.match(saved.passwordHash, /^\$2b\$12\$/);
});

test("refuses missing, fake and expired tokens", async () => {
  const payload = { userId: person.id, tokenVersion: 0 };
  const issuer = "pebble-api";
  const badTokens = [
    undefined,
    jwt.sign(payload, "", { algorithm: "none", issuer }),
    jwt.sign(payload, "x".repeat(40), { issuer }),
    jwt.sign(payload, JWT_SECRET, { algorithm: "HS512", issuer }),
    jwt.sign(payload, JWT_SECRET, { expiresIn: -5, issuer }),
  ];
  for (const token of badTokens) assert.equal((await call("GET", "/auth/me", { token })).status, 401);
});

test("refuses database operators instead of text", async () => {
  assert.equal((await login({ $ne: null }, { $ne: null })).status, 400);
});

test("nobody can change their own role", async () => {
  const friend = await addPerson("Meera");
  const { body } = await call("PATCH", "/auth/me", { token: friend.token, body: { name: "Meera S", role: "owner" } });
  assert.equal(body.user.name, "Meera S");
  assert.equal(body.user.role, "member");
});

test("changing the password ends every older login", async () => {
  const { token } = await addPerson("Kiran");
  const body = { currentPassword: PASSWORD, newPassword: "Another-password-2" };
  const changed = await call("POST", "/auth/change-password", { token, body });
  assert.equal(changed.status, 200);
  assert.equal((await call("GET", "/auth/me", { token })).status, 401);
  assert.equal((await call("GET", "/auth/me", { token: changed.body.token })).status, 200);
});

test("two copies of the server share one counter, and it starts again after the wait", async () => {
  const copies = [new MongoLimitStore("test"), new MongoLimitStore("test")];
  for (const copy of copies) copy.init({ windowMs: 60_000 });

  const answers = await Promise.all(Array.from({ length: 10 }, (_, index) => copies[index % 2].increment("1.2.3.4")));
  assert.deepEqual(answers.map(({ totalHits }) => totalHits).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

  await copies[0].decrement("1.2.3.4");
  assert.equal((await copies[1].increment("1.2.3.4")).totalHits, 10);
  assert.doesNotMatch(JSON.stringify(await LoginAttempt.find()), /1\.2\.3\.4/); // no IP address is saved

  await LoginAttempt.updateMany({}, { resetAt: new Date(Date.now() - 1000) });
  assert.equal((await copies[0].increment("1.2.3.4")).totalHits, 1);
});

// Keep this test last: it locks the login for this test run
test("same answer for unknown emails, then a lock after 5 failures", async () => {
  const known = await login(person.email, "wrong");
  const unknown = await login("nobody@test.example", "wrong");
  assert.deepEqual(known, unknown);
  assert.equal(known.body.message, "Wrong email or password");

  for (let i = 0; i < 4; i += 1) await login(person.email, "wrong");
  assert.equal((await login(person.email, "wrong")).status, 429);
});
