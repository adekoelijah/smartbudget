import { describe, expect, it } from "vitest";

import { meetsPasswordRules } from "../../utils/passwordRules.js";
import { describeSignupFailure, FIELDS, toAccount, validateSignup } from "./signupForm.js";

const GOOD = { firstName: "Mary-Jane", lastName: "O'Brien Adéọlá", email: "MJ@Example.com ", password: "Passw0rd#", confirmPassword: "Passw0rd#" };

describe("signup form", () => {
  it("asks for every field", () => {
    expect(Object.keys(validateSignup(Object.fromEntries(FIELDS.map((name) => [name, ""]))))).toEqual(FIELDS);
  });

  // The page once refused symbols such as # that the API accepts.
  it("accepts any password and name the API accepts", () => {
    expect(validateSignup(GOOD)).toEqual({});
    expect(meetsPasswordRules('Passw0rd"')).toBe(true);
    expect(meetsPasswordRules(`Aa1!${"x".repeat(125)}`)).toBe(false);
  });

  it("refuses what the API would refuse", () => {
    expect(validateSignup({ ...GOOD, firstName: "<script>" }).firstName).toContain("letters");
    expect(validateSignup({ ...GOOD, lastName: "O" }).lastName).toContain("2 to 40");
    expect(validateSignup({ ...GOOD, confirmPassword: "other" }).confirmPassword).toContain("do not match");
  });

  it("sends tidy details and never the confirmation", () => {
    expect(toAccount({ ...GOOD, firstName: "  Mary   Jane " })).toEqual({ firstName: "Mary Jane", lastName: "O'Brien Adéọlá", email: "mj@example.com", password: "Passw0rd#" });
  });

  // The page once showed "Request failed with status code 400" instead of the reason.
  it("shows the reason the API gave", () => {
    expect(describeSignupFailure({ status: 400, message: "Password is too short" })).toBe("Password is too short");
    expect(describeSignupFailure({ status: 429, retryAfter: 30 })).toContain("1 minute");
    expect(describeSignupFailure({ status: 500, message: "stack" })).not.toContain("stack");
    expect(describeSignupFailure({})).toContain("could not reach");
  });
});
