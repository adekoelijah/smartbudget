import { describe, expect, it } from "vitest";

import { categoryChoices, changeType, editForm, initialForm, toPayload, validateTransaction } from "./transactionForm.js";

const filled = { ...initialForm("expense", "2026-03-10"), title: " Rent ", amount: "1,250.50", category: "Rent" };
const saved = { type: "expense", title: "Clinic", amount: 40.5, category: "Healthcare", day: "2026-03-02", note: "" };

describe("transaction form", () => {
  it("accepts grouped amounts", () => {
    expect(validateTransaction(filled)).toEqual({});
    expect(toPayload(filled)).toMatchObject({ title: "Rent", amount: 1250.5, date: "2026-03-10" });
  });

  it("rejects amounts and titles the server would refuse", () => {
    for (const amount of ["", "0", "-5", "1.005", "1e3", "abc"]) {
      expect(validateTransaction({ ...filled, amount }).amount).toBeTruthy();
    }
    expect(validateTransaction({ ...filled, title: "x".repeat(121) }).title).toBeTruthy();
  });

  it("drops a category that does not belong to the new type", () => {
    expect(changeType(filled, "income").category).toBe("");
  });

  it("keeps an older category selectable while editing", () => {
    expect(categoryChoices("expense", editForm(saved).category)[0]).toBe("Healthcare");
    expect(validateTransaction(editForm(saved))).toEqual({});
  });

  it("only sends the date when it changed", () => {
    expect(toPayload(editForm(saved), saved)).not.toHaveProperty("date");
    expect(toPayload({ ...editForm(saved), date: "2026-03-03" }, saved).date).toBe("2026-03-03");
  });
});
