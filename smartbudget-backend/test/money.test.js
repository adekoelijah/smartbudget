import { test } from "node:test";
import assert from "node:assert/strict";
import { addMoney, isValidAmount, subtractMoney, sumMoney } from "../src/utils/money.js";

test("sums do not drift", () => {
  assert.equal(addMoney(0.1, 0.2), 0.3);
  assert.equal(subtractMoney(0.3, 0.1), 0.2);
  assert.equal(sumMoney(Array(1000).fill(0.01)), 10);
  assert.equal(sumMoney([{ a: 19.99 }, { a: 0.01 }], (x) => x.a), 20);
  assert.equal(sumMoney([]), 0);
});

test("amount validation", () => {
  assert.equal(isValidAmount(0), false);
  assert.equal(isValidAmount(0, { allowZero: true }), true);
  assert.equal(isValidAmount(NaN), false);
  assert.equal(isValidAmount(Infinity), false);
  assert.equal(isValidAmount(1.005), false);
  assert.equal(isValidAmount(1234567.89), true);
});
