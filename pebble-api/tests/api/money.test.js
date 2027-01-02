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

test("supports salary, bills and holding accounts with custom purpose and transfers", async () => {
  const { token } = await addPerson("Jaya");
  const start = { openingDate: firstDay(lastMonth) };
  const boi = await addAccount(token, { name: "Bank of India", type: "daily", purpose: "Daily spends", openingBalance: 0, ...start });
  const axis = await addAccount(token, { name: "AXIS", type: "salary", purpose: "Salary account", openingBalance: 0, ...start });
  const slice = await addAccount(token, { name: "Slice", type: "holding", purpose: "Daily returns (Temp)", openingBalance: 0, ...start });
  const hdfc = await addAccount(token, { name: "HDFC", type: "bills", purpose: "Rent & fixed bills", openingBalance: 0, ...start });
  const pay = await findCategory(token, "Salary", "income");

  await addEntry(token, { type: "income", amount: 5000000, accountId: axis, categoryId: pay, date: today() });
  await addEntry(token, { type: "transfer", amount: 1500000, accountId: axis, toAccountId: slice, date: today() });
  await addEntry(token, { type: "transfer", amount: 1200000, accountId: axis, toAccountId: hdfc, date: today() });
  await addEntry(token, { type: "transfer", amount: 1000000, accountId: axis, toAccountId: boi, date: today() });

  const patched = await call("PATCH", `/accounts/${slice}`, { token, body: { type: "holding", purpose: "Rent park + returns" } });
  assert.equal(patched.status, 200);
  assert.equal(patched.body.account.purpose, "Rent park + returns");

  const { body } = await call("GET", "/reports/dashboard", { token });
  assert.equal(body.totalBalance, 5000000);
  assert.equal(body.report.spent, 0);
  assert.equal(body.spentToday, 0);
  assert.equal(body.dailyBudget, 10000);
  assert.equal(body.accounts.find((a) => a.id === boi).balance, 1000000);
  assert.equal(body.accounts.find((a) => a.id === slice).purpose, "Rent park + returns");
});

test("supports custom account kinds master and creating accounts with them", async () => {
  const { token } = await addPerson("Kavya");
  const list = await call("GET", "/account-kinds", { token });
  assert.equal(list.status, 200);
  assert.ok(list.body.accountKinds.length >= 6);

  const created = await call("POST", "/account-kinds", {
    token,
    body: { name: "Daily Returns Pot", icon: "holding", hint: "Temporary high-yield hold" },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.accountKind.key, "daily-returns-pot");

  const accountId = await addAccount(token, {
    name: "Slice",
    type: created.body.accountKind.key,
    openingBalance: 150000,
    openingDate: today(),
  });
  const accounts = await call("GET", "/accounts", { token });
  assert.equal(accounts.body.accounts.find((a) => a._id === accountId).type, "daily-returns-pot");
});

test("paginates transactions and filters by exact date and week/date range", async () => {
  const { token } = await addPerson("Lata");
  const start = { openingDate: "2026-12-01" };
  const boi = await addAccount(token, { name: "BOI", type: "daily", openingBalance: 500000, ...start });
  const food = await findCategory(token, "Food");

  const dates = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"];
  for (const date of dates) {
    await addEntry(token, { type: "expense", amount: 10000, accountId: boi, categoryId: food, date });
  }

  // Page 1 of 2-item pages across cross-month week range
  const page1 = await call("GET", "/transactions?from=2026-12-28&to=2027-01-01&page=1&limit=2", { token });
  assert.equal(page1.status, 200);
  assert.equal(page1.body.transactions.length, 2);
  assert.deepEqual(page1.body.pagination, { page: 1, limit: 2, total: 5, totalPages: 3, hasMore: true });
  assert.equal(page1.body.summary.spent, 50000);

  const page3 = await call("GET", "/transactions?from=2026-12-28&to=2027-01-01&page=3&limit=2", { token });
  assert.equal(page3.body.transactions.length, 1);
  assert.equal(page3.body.pagination.hasMore, false);
  assert.equal(page3.body.transactions[0].date, "2026-12-28");

  // Single-date filter
  const single = await call("GET", "/transactions?date=2026-12-30", { token });
  assert.equal(single.body.transactions.length, 1);
  assert.equal(single.body.transactions[0].date, "2026-12-30");

  // Invalid reversed range
  const bad = await call("GET", "/transactions?from=2027-01-05&to=2027-01-01", { token });
  assert.equal(bad.status, 400);
});

test("blocks transfers and expenses exceeding available account balance", async () => {
  const { token } = await addPerson("Manoj");
  const start = { openingDate: today() };
  const axis = await addAccount(token, { name: "AXIS", type: "salary", openingBalance: 0, ...start });
  const boi = await addAccount(token, { name: "BOI", type: "daily", openingBalance: 50000, ...start });
  const food = await findCategory(token, "Food");

  // Cannot transfer or spend from ₹0 AXIS account
  const zeroTransfer = await call("POST", "/transactions", {
    token,
    body: { type: "transfer", amount: 10000, accountId: axis, toAccountId: boi, date: today() },
  });
  assert.equal(zeroTransfer.status, 400);
  assert.match(zeroTransfer.body.message, /Not enough money in AXIS \(₹0 available\)/);

  const zeroExpense = await call("POST", "/transactions", {
    token,
    body: { type: "expense", amount: 10000, accountId: axis, categoryId: food, date: today() },
  });
  assert.equal(zeroExpense.status, 400);

  // Can transfer within BOI's ₹500 balance, and edit it up to ₹500, but not ₹600
  const transfer = await addEntry(token, { type: "transfer", amount: 30000, accountId: boi, toAccountId: axis, date: today() });
  const overEdit = await call("PUT", `/transactions/${transfer._id}`, {
    token,
    body: { type: "transfer", amount: 60000, accountId: boi, toAccountId: axis, date: today() },
  });
  assert.equal(overEdit.status, 400);

  const validEdit = await call("PUT", `/transactions/${transfer._id}`, {
    token,
    body: { type: "transfer", amount: 50000, accountId: boi, toAccountId: axis, date: today() },
  });
  assert.equal(validEdit.status, 200);
});

test("tracks credit card usage, limits, bill payments, and dashboard summary without altering cash total", async () => {
  const { token } = await addPerson("Nikhil");
  const start = { openingDate: firstDay(lastMonth) };
  const boi = await addAccount(token, { name: "BOI", type: "daily", openingBalance: 2000000, ...start });
  const card = await addAccount(token, {
    name: "HDFC Card",
    type: "credit",
    openingBalance: -200000,
    creditLimit: 1000000,
    ...start,
  });
  const food = await findCategory(token, "Food");

  // Spending ₹3,000 on card increases usage to ₹5,000 and counts in spending
  await addEntry(token, { type: "expense", amount: 300000, accountId: card, categoryId: food, date: today() });

  // Spending ₹6,000 more exceeds ₹10,000 limit (only ₹5,000 left)
  const overLimit = await call("POST", "/transactions", {
    token,
    body: { type: "expense", amount: 600000, accountId: card, categoryId: food, date: today() },
  });
  assert.equal(overLimit.status, 400);
  assert.match(overLimit.body.message, /Not enough credit limit on HDFC Card/);

  // Dashboard shows ₹20,000 cash balance, ₹3,000 spent today, and ₹5,000 of ₹10,000 credit used
  const dash1 = (await call("GET", "/reports/dashboard", { token })).body;
  assert.equal(dash1.totalBalance, 2000000);
  assert.equal(dash1.spentToday, 300000);
  assert.deepEqual(dash1.creditUsage, {
    count: 1,
    used: 500000,
    limit: 1000000,
    cards: [{ id: card, name: "HDFC Card", used: 500000, limit: 1000000 }],
  });

  // Cannot archive an unpaid credit card
  const archiveUnpaid = await call("PATCH", `/accounts/${card}`, { token, body: { isArchived: true } });
  assert.equal(archiveUnpaid.status, 400);
  assert.match(archiveUnpaid.body.message, /Pay off the remaining credit usage/);

  // Paying ₹5,000 bill via transfer reduces BOI & clears credit usage without counting as spending
  await addEntry(token, { type: "transfer", amount: 500000, accountId: boi, toAccountId: card, date: today() });
  const dash2 = (await call("GET", "/reports/dashboard", { token })).body;
  assert.equal(dash2.totalBalance, 1500000);
  assert.equal(dash2.spentToday, 300000);
  assert.equal(dash2.creditUsage.used, 0);

  // History filtered by credit card returns accurate summary
  const history = (await call("GET", `/transactions?accountId=${card}`, { token })).body;
  assert.equal(history.transactions.length, 2);
  assert.equal(history.summary.spent, 300000);

  // Paid-off card can now be archived
  const archivePaid = await call("PATCH", `/accounts/${card}`, { token, body: { isArchived: true } });
  assert.equal(archivePaid.status, 200);
});
