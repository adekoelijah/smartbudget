import { describe, expect, it } from "vitest";
import { toCsv } from "./csv.js";

describe("M-15: CSV export", () => {
  it("quotes text, neutralises formulas and leaves numbers alone", () => {
    expect(toCsv([["Title", "Amount"], ['Rent, "March"', -5], ["=SUM(A1)", 1.5]])).toBe(
      '"Title","Amount"\n"Rent, ""March""",-5\n"\'=SUM(A1)",1.5',
    );
    expect(toCsv([[null, undefined]])).toBe('"",""');
  });
});
