import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { today } from "../../src/utils/dateHelper.js";
import { addAccount, addEntry, addPerson, call, findCategory, startTestApp, stopTestApp } from "./testApp.js";

let owner;
let friend;
before(async () => {
  await startTestApp();
  owner = await addPerson("Asha", "owner");
  friend = await addPerson("Ravi");
});
after(stopTestApp);

const statuses = (answers) => [...new Set(answers.map(({ status }) => status))];

test("a friend can't see or change my data, even with the right ids", async () => {
  const accountId = await addAccount(owner.token, { name: "Mine", type: "daily", openingBalance: 5000, openingDate: today() });
  const categoryId = await findCategory(owner.token, "Food");
  const entry = { type: "expense", amount: 100, accountId, categoryId, date: today() };
  const { _id } = await addEntry(owner.token, entry);
  const deleted = await addEntry(owner.token, entry);
  await call("DELETE", `/transactions/${deleted._id}`, { token: owner.token });

  const { token } = friend;
  const tries = await Promise.all([
    call("PUT", `/transactions/${_id}`, { token, body: entry }),
    call("DELETE", `/transactions/${_id}`, { token }),
    call("POST", `/transactions/${deleted._id}/restore`, { token }),
    call("POST", "/transactions", { token, body: entry }),
    call("PATCH", `/accounts/${accountId}`, { token, body: { name: "Taken" } }),
    call("PATCH", `/categories/${categoryId}`, { token, body: { name: "Taken" } }),
    call("PATCH", "/auth/me", { token, body: { defaultAccountId: accountId } }),
  ]);
  assert.deepEqual(statuses(tries), [404]);

  assert.equal((await call("GET", "/accounts", { token })).body.accounts.length, 0);
  assert.equal((await call("GET", `/transactions?accountId=${accountId}`, { token })).body.transactions.length, 0);
  assert.equal((await call("GET", "/transactions/archive", { token })).body.transactions.length, 0);
  assert.equal((await call("GET", "/reports/dashboard", { token })).body.totalBalance, 0);
});

test("only the owner can manage friends", async () => {
  const { token } = friend;
  const body = { name: "X", email: "x@test.example", temporaryPassword: "Temporary-1" };
  const tries = await Promise.all([
    call("GET", "/friends", { token }),
    call("POST", "/friends", { token, body }),
    call("PATCH", `/friends/${friend.id}`, { token, body: { isActive: false } }),
    call("POST", `/friends/${friend.id}/reset-password`, { token, body }),
  ]);
  assert.deepEqual(statuses(tries), [403]);
});

test("the friends list holds login details only", async () => {
  const { body } = await call("GET", "/friends", { token: owner.token });
  assert.deepEqual(Object.keys(body.friends[0]).sort(), ["createdAt", "email", "id", "isActive", "lastLoginAt", "name"]);
});

test("a new friend must choose a password before anything else opens", async () => {
  const body = { name: "Sam", email: "sam@test.example", temporaryPassword: "Temporary-1" };
  await call("POST", "/friends", { token: owner.token, body });
  const login = await call("POST", "/auth/login", { body: { email: body.email, password: body.temporaryPassword } });

  const paths = ["/accounts", "/account-kinds", "/categories", "/transactions", "/transactions/archive", "/reports/dashboard"];
  const answers = await Promise.all(paths.map((path) => call("GET", path, { token: login.body.token })));
  assert.deepEqual(statuses(answers), [403]);
});

test("pausing ends a friend's login, and allowing them again doesn't bring it back", async () => {
  const { id, token } = await addPerson("Tara");
  const setActive = (isActive) => call("PATCH", `/friends/${id}`, { token: owner.token, body: { isActive } });

  await setActive(false);
  assert.equal((await call("GET", "/auth/me", { token })).status, 401);
  await setActive(true);
  assert.equal((await call("GET", "/auth/me", { token })).status, 401);
});
