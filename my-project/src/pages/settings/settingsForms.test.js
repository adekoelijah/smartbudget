import { describe, expect, it } from "vitest";
import { initials, parsePasswordForm, parseProfileForm, timeZones, toProfileValues } from "./settingsForms.js";

const user = { firstName: "Ada", lastName: "Obi", email: "ada@example.com" };

describe("settings forms", () => {
  it("sends only what changed", () => {
    const values = { ...toProfileValues(user), firstName: " Adaeze " };

    expect(parseProfileForm(values, user)).toMatchObject({ isValid: true, payload: { firstName: "Adaeze" } });
    expect(parseProfileForm(toProfileValues(user), user).isDirty).toBe(false);
    expect(parseProfileForm({ ...toProfileValues(user), email: "ADA@example.com" }, user).isDirty).toBe(false);
  });

  it("lets a cleared name be submitted so the problem is explained", () => {
    const result = parseProfileForm({ ...toProfileValues(user), firstName: " " }, user);

    expect(result).toMatchObject({ isDirty: true, isValid: false });
    expect(result.errors).toHaveProperty("firstName");
  });

  it("asks for the password only when the email changes", () => {
    const values = { ...toProfileValues(user), email: "new@example.com" };

    expect(parseProfileForm(values, user).errors).toHaveProperty("currentPassword");
    expect(parseProfileForm({ ...values, currentPassword: "x" }, user).payload).toEqual({ email: "new@example.com", currentPassword: "x" });
  });

  it("applies the same password rules as the API", () => {
    const base = { currentPassword: "Old!pass1", newPassword: "New!pass2", confirmPassword: "New!pass2" };

    expect(parsePasswordForm(base).isValid).toBe(true);
    expect(parsePasswordForm({ ...base, newPassword: "newpassword", confirmPassword: "newpassword" }).errors).toHaveProperty("newPassword");
    expect(parsePasswordForm({ ...base, newPassword: "Old!pass1", confirmPassword: "Old!pass1" }).errors).toHaveProperty("newPassword");
    expect(parsePasswordForm({ ...base, confirmPassword: "no" }).errors).toHaveProperty("confirmPassword");
  });

  it("describes the account", () => {
    expect(initials(user)).toBe("AO");
    expect(initials(null)).toBe("?");
    expect(timeZones("Etc/Custom")[0]).toBe("Etc/Custom");
  });
});
