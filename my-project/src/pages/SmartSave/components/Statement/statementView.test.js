import { describe, expect, it } from "vitest";

import { MAX_FILE_BYTES, checkFile, describeChange, describeReading, includedRows, passwordPrompt, readShow, toBuckets, toImportPayload, toRows } from "./statementView.js";

const file = (name, size = 10) => ({ name, size });

describe("statement page rules", () => {
  it("accepts only files the server can read", () => {
    expect(checkFile(file("oct.CSV"))).toBe("");
    expect(checkFile(file("oct.xlsx"))).toBe("");
    expect(checkFile(file("oct.PDF"))).toBe("");
    expect(checkFile(file("oct.xls"))).toMatch(/PDF, Excel/);
    expect(checkFile(file("oct.csv", MAX_FILE_BYTES + 1))).toMatch(/4 MB/);
    expect(checkFile(undefined)).toBeTruthy();
  });

  it("asks for a password only when the PDF needs one", () => {
    const locked = file("oct.pdf");
    expect(passwordPrompt(locked, { code: "PASSWORD_REQUIRED", message: "x" })).toEqual({ file: locked, error: "" });
    expect(passwordPrompt(locked, { code: "PASSWORD_INCORRECT", message: "Wrong" }).error).toBe("Wrong");
    expect(passwordPrompt(locked, { code: "SCANNED_PDF" })).toBeNull();
    expect(passwordPrompt(locked, undefined)).toBeNull();
  });

  it("says how far the rows can be trusted", () => {
    expect(describeReading({ name: "a.pdf", balanceCheck: { checked: 5, mismatched: 2 } }).text).toContain("2 rows do not add up");
    expect(describeReading({ name: "a.pdf", balanceCheck: { checked: 5, mismatched: 0 } }).tone).toBe("good");
    expect(describeReading({ name: "a.pdf", balanceCheck: null }).tone).toBe("warning");
    expect(describeReading({ name: "a.csv" })).toBeNull();
  });

  it("analyses kept rows and imports only the new ones among them", () => {
    const rows = toRows([{ title: "a", alreadyRecorded: true }, { title: "b", alreadyRecorded: false }, { title: "c", alreadyRecorded: false }]);
    rows[2].included = false;

    expect(includedRows(rows).map(({ title }) => title)).toEqual(["a", "b"]);
    expect(toImportPayload(rows).map(({ title }) => title)).toEqual(["b"]);
    expect(toImportPayload(rows)[0]).not.toHaveProperty("id");
  });

  it("labels months and changes in words", () => {
    expect(toBuckets([{ key: "2026-10", full: false, income: 1, expense: 2, net: -1 }])[0]).toMatchObject({ name: "Oct 2026 (part)", label: "Oct" });
    expect(describeChange(12)).toBe("Up 12% last month");
    expect(describeChange(-2)).toBe("Steady last month");
    expect(readShow(new URLSearchParams("show=nope")).id).toBe("all");
  });
});
