import assert from "node:assert/strict";
import test from "node:test";
import { summarizeCreditUsage } from "../src/services/reportService.js";

test("returns zeroed credit summary when no credit accounts exist", () => {
  const summary = summarizeCreditUsage([
    { id: "1", name: "BOI", isCredit: false, balance: 500000, creditLimit: null },
  ]);
  assert.deepEqual(summary, { count: 0, used: 0, limit: null, cards: [] });
});

test("computes credit used and limit from negative credit card balances", () => {
  const summary = summarizeCreditUsage([
    { id: "1", name: "BOI", isCredit: false, balance: 2000000, creditLimit: null },
    { id: "2", name: "HDFC Card", isCredit: true, balance: -320000, creditLimit: 5000000 },
  ]);
  assert.deepEqual(summary, {
    count: 1,
    used: 320000,
    limit: 5000000,
    cards: [{ id: "2", name: "HDFC Card", used: 320000, limit: 5000000 }],
  });
});

test("clamps overpaid credit surplus to 0 used and omits combined limit if any card has no limit", () => {
  const summary = summarizeCreditUsage([
    { id: "2", name: "HDFC", isCredit: true, balance: 15000, creditLimit: 5000000 },
    { id: "3", name: "Axis", isCredit: true, balance: -125000, creditLimit: null },
  ]);
  assert.equal(summary.count, 2);
  assert.equal(summary.used, 125000);
  assert.equal(summary.limit, null);
  assert.deepEqual(summary.cards, [
    { id: "2", name: "HDFC", used: 0, limit: 5000000 },
    { id: "3", name: "Axis", used: 125000, limit: null },
  ]);
});
