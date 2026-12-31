import assert from "node:assert/strict";
import test from "node:test";
import { formatCode, toCodeName } from "../src/utils/transactionCode.js";

test("makes codes like tran-food-001", () => {
  assert.equal(formatCode(toCodeName("Food"), 1), "tran-food-001");
  assert.equal(formatCode("food", 1000), "tran-food-1000");
});

test("cleans up category names", () => {
  assert.equal(toCodeName("  Milk & Bread! "), "milk-bread");
  assert.equal(toCodeName("खाना"), "खाना");
  assert.equal(toCodeName("🍕"), "other");
});
