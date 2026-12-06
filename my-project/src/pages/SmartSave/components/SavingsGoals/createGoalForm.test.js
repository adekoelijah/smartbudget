import { describe, expect, it } from "vitest";

import { formatTyped, newCreateValues, parseCreateForm, previewGoal } from "./createGoalForm";

const today = { y: 2026, m: 11, d: 6 };
const filled = (extra = {}) => ({ ...newCreateValues(), name: "New laptop", target: "1,200,000", saved: "200,000", months: 13, ...extra });

describe("formatTyped", () => {
  it("groups digits and limits decimals", () => {
    expect(formatTyped("1200000")).toBe("1,200,000");
    expect(formatTyped("1,200,000.456")).toBe("1,200,000.45");
    expect(formatTyped("abc12x3")).toBe("123");
    expect(formatTyped("007")).toBe("7");
    expect(formatTyped("")).toBe("");
  });
});

describe("parseCreateForm", () => {
  it("builds the request and the amount already saved", () => {
    const result = parseCreateForm(filled(), today);

    expect(result.isValid).toBe(true);
    expect(result.saved).toBe(200000);
    expect(result.payload).toMatchObject({ name: "New laptop", targetAmount: 1200000, targetDate: "2028-01-05", currency: "NGN" });
  });

  it("reports each problem next to its field", () => {
    const { errors, payload } = parseCreateForm(filled({ name: " a", target: "0", saved: "x", months: 61 }), today);

    expect(Object.keys(errors).sort()).toEqual(["months", "name", "saved", "target"]);
    expect(payload).toBeNull();
  });

  it("rejects a goal that is already full", () => {
    expect(parseCreateForm(filled({ saved: "1,200,000" }), today).errors.saved).toMatch(/less than the target/);
  });

  it("treats an empty saved amount as zero", () => {
    expect(parseCreateForm(filled({ saved: "" }), today).saved).toBe(0);
  });
});

describe("previewGoal", () => {
  it("waits until the target makes sense", () => {
    expect(previewGoal(filled({ target: "" }), today)).toBeNull();
    expect(previewGoal(filled({ saved: "2,000,000" }), today)).toBeNull();
    expect(previewGoal(filled(), today)).toEqual({ target: 1200000, saved: 200000, targetDate: "2028-01-05" });
  });
});
