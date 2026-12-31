import assert from "node:assert/strict";
import test from "node:test";
import { daysInMonth, isRealDate, lastDay, shiftMonth, today } from "../src/utils/dateHelper.js";

test("knows how long a month is, including leap years", () => {
  assert.equal(daysInMonth("2027-02"), 28);
  assert.equal(daysInMonth("2028-02"), 29);
  assert.equal(lastDay("2027-01"), "2027-01-31");
});

test("moves across years", () => {
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
});

test("rejects dates that don't exist", () => {
  assert.equal(isRealDate("2027-02-30"), false);
  assert.equal(isRealDate("2027-02-28"), true);
});

test("12:30 AM in India counts as the new day", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2027-01-13T19:00:00Z") });
  assert.equal(today(), "2027-01-14");
});
