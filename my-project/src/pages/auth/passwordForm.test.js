import { describe, expect, it } from "vitest";

import { describeResetFailure, validateNewPassword } from "./passwordForm.js";

describe("password pages", () => {
  // The old page sent any matching pair, leaving the rules to be discovered one error at a time.
  it("checks the new password before sending it", () => {
    expect(Object.keys(validateNewPassword({ password: "weak", confirmPassword: "weak" }))).toEqual(["password"]);
    expect(Object.keys(validateNewPassword({ password: "Passw0rd#", confirmPassword: "" }))).toEqual(["confirmPassword"]);
    expect(validateNewPassword({ password: "Passw0rd#", confirmPassword: "Passw0rd#" })).toEqual({});
  });

  it("recognises a dead link and explains other failures", () => {
    expect(describeResetFailure({ status: 400, code: "INVALID_LINK" }).deadLink).toBe(true);
    expect(describeResetFailure({ status: 400, code: "VALIDATION_ERROR", message: "Too short" })).toEqual({ text: "Too short", deadLink: false });
    expect(describeResetFailure({ status: 429, retryAfter: 600 }).text).toContain("10 minutes");
    expect(describeResetFailure({ status: 500, message: "stack" }).text).not.toContain("stack");
    expect(describeResetFailure({}).text).toContain("could not reach");
  });
});
