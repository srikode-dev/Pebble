import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { getSafeToSpend } from "../../src/services/reportService.js";
import { currentMonth, firstDay, lastDay, shiftMonth, today } from "../../src/utils/dateHelper.js";
import { addAccount, addEntry, addPerson, call, findCategory, startTestApp, stopTestApp } from "./testApp.js";

const lastMonth = shiftMonth(currentMonth(), -1);
before(startTestApp);
after(stopTestApp);

/** A new person with the example from the guide: Salary 23,500 and Savings 18,000 */
const startExample = async (name) => {
  const { token } = await addPerson(name);
  const start = { openingDate: firstDay(lastMonth) };
  const salary = await addAccount(token, { name: "Salary", type: "daily", openingBalance: 200000, ...start });
  const savings = await addAccount(token, { name: "Savings", type: "savings", openingBalance: 1000000, ...start });
  const food = await findCategory(token, "Food");
  const pay = await findCategory(token, "Salary", "income");

  const entry = { accountId: salary, date: lastDay(lastMonth) };
  const income = await addEntry(token, { ...entry, type: "income", amount: 3000000, categoryId: pay });
  const transfer = await addEntry(token, { ...entry, type: "transfer", amount: 800000, toAccountId: savings });
  const expense = await addEntry(token, { ...entry, type: "expense", amount: 50000, categoryId: food });

  const statements = async (month) => {
    const { body } = await call("GET", `/accounts?month=${month}`, { token });
    return [salary, savings].map((id) => body.accounts.find((account) => account._id === id).statement);
  };
  const balances = async (month = currentMonth()) => (await statements(month)).map(({ closing }) => closing);
  return { token, salary, savings, food, pay, income, transfer, expense, statements, balances };
};

test("balances match the guide and carry into the next month", async () => {
  const { statements, balances } = await startExample("Asha");
  assert.deepEqual(await balances(lastMonth), [2350000, 1800000]);
  const next = await statements(currentMonth());
  assert.deepEqual(next.map(({ opening }) => opening), [2350000, 1800000]);
});

test("editing an old entry corrects later months and keeps its code", async () => {
  const { token, salary, pay, income, balances } = await startExample("Bela");
  const body = { type: "income", amount: 2900000, accountId: salary, categoryId: pay, date: income.date };
  const edited = await call("PUT", `/transactions/${income._id}`, { token, body });
  assert.equal(edited.body.transaction.code, "tran-salary-001");
  assert.deepEqual(await balances(), [2250000, 1800000]);
});

test("a deleted entry goes to the archive and can be restored exactly", async () => {
  const { token, transfer, balances } = await startExample("Chetan");
  const path = `/transactions/${transfer._id}`;

  assert.equal((await call("DELETE", path, { token })).status, 200);
  assert.deepEqual(await balances(), [3150000, 1000000]);
  const archive = await call("GET", "/transactions/archive", { token });
  assert.deepEqual(archive.body.transactions.map(({ code }) => code), ["tran-transfer-001"]);

  const restored = await call("POST", `${path}/restore`, { token });
  assert.deepEqual(restored.body.transaction.code, "tran-transfer-001");
  assert.equal(restored.body.transaction.createdAt, transfer.createdAt);
  assert.deepEqual(await balances(), [2350000, 1800000]);
});

test("restoring three times at once adds the entry back only once", async () => {
  const { token, transfer, balances } = await startExample("Divya");
  const path = `/transactions/${transfer._id}`;
  await call("DELETE", path, { token });

  const answers = await Promise.all([1, 2, 3].map(() => call("POST", `${path}/restore`, { token })));
  assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 404, 404]);
  assert.deepEqual(await balances(), [2350000, 1800000]);
});

test("a deleted entry's number is never used again", async () => {
  const { token, salary, food, expense } = await startExample("Esha");
  await call("DELETE", `/transactions/${expense._id}`, { token });
  const next = await addEntry(token, { type: "expense", amount: 100, accountId: salary, categoryId: food, date: today() });
  assert.equal(next.code, "tran-food-002");
});

test("transfers and deleted entries are not spending", async () => {
  const { token, salary, food } = await startExample("Farah");
  const extra = await addEntry(token, { type: "expense", amount: 700, accountId: salary, categoryId: food, date: lastDay(lastMonth) });
  await call("DELETE", `/transactions/${extra._id}`, { token });

  const { report } = (await call("GET", `/reports/monthly?month=${lastMonth}`, { token })).body;
  assert.equal(report.income, 3000000);
  assert.equal(report.spent, 50000);
  assert.equal(report.byDay.reduce((total, day) => total + day.spent, 0), report.spent);
});

test("₹0.10 + ₹0.20 is exactly ₹0.30", async () => {
  const { token, salary, food } = await startExample("Isha");
  const entry = { type: "expense", accountId: salary, categoryId: food, date: today() };
  await addEntry(token, { ...entry, amount: 10 });
  await addEntry(token, { ...entry, amount: 20 });
  const { report } = (await call("GET", "/reports/monthly", { token })).body;
  assert.equal(report.spent, 30);
});

test("spend today: the last day divides by 1, and a negative balance gives 0", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2027-01-31T06:00:00Z") });
  assert.deepEqual(getSafeToSpend(5000), { daysLeft: 1, amount: 5000 });
  assert.equal(getSafeToSpend(-5000).amount, 0);
});

test("refuses entries that make no sense", async () => {
  const { token, salary, food } = await startExample("Gauri");
  const good = { type: "expense", amount: 100, accountId: salary, categoryId: food, date: today() };
  const bad = [
    { ...good, amount: 0 },
    { ...good, amount: 10.5 },
    { ...good, date: "2099-01-01" },
    { ...good, date: "2020-01-01" },
    { ...good, date: "2027-02-30" },
    { type: "transfer", amount: 100, accountId: salary, toAccountId: salary, date: today() },
  ];
  for (const body of bad) assert.equal((await call("POST", "/transactions", { token, body })).status, 400);
});

test("an account with money, or the default one, can't be archived", async () => {
  const { token, salary, savings } = await startExample("Hari");
  for (const id of [salary, savings]) {
    const answer = await call("PATCH", `/accounts/${id}`, { token, body: { isArchived: true } });
    assert.equal(answer.status, 400);
  }
});
