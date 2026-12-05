import { describe, expect, it } from "vitest";

import { arrivalNotice, describeFailure, returnPath, validateLogin } from "./loginForm.js";

describe("sign-in form", () => {
  it("asks for a complete email and a password, without revealing password rules", () => {
    expect(Object.keys(validateLogin({ email: "", password: "" }))).toEqual(["email", "password"]);
    expect(validateLogin({ email: "ada@", password: "x" }).email).toContain("full email");
    expect(validateLogin({ email: " ada@example.com ", password: "short" })).toEqual({});
  });

  it("returns to the page that asked for sign-in, but never outside the app", () => {
    expect(returnPath({ from: { pathname: "/app/reports", search: "?period=year" } })).toBe("/app/reports?period=year");

    for (const pathname of ["//evil.example", "/application", "https://evil.example", "/login", undefined]) {
      expect(returnPath({ from: { pathname } }), String(pathname)).toBe("/app");
    }
  });

  it("explains each kind of failure", () => {
    expect(describeFailure({}).text).toContain("could not reach");
    expect(describeFailure({ status: 429, retryAfter: 601 }).text).toContain("11 minutes");
    expect(describeFailure({ status: 500, message: "stack" }).text).not.toContain("stack");
    expect(describeFailure({ status: 403, code: "EMAIL_NOT_VERIFIED", message: "Verify" }).unverified).toBe(true);
    // The generic refusal mentions nothing about verification, and must not offer to resend.
    expect(describeFailure({ status: 401, code: "INVALID_CREDENTIALS", message: "Invalid" }).unverified).toBe(false);
  });

  it("shows only its own wording for codes in the address", () => {
    expect(arrivalNotice("google_expired", false).tone).toBe("error");
    expect(arrivalNotice("<b>call us</b>", false)).toBeNull();
    expect(arrivalNotice(null, true).text).toContain("session ended");
  });
});
