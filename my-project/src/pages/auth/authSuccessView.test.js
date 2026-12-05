import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearGoogleStart, markGoogleStart, readGoogleStart } from "../../utils/googleSignIn.js";
import { arrivalState, describeCompletionFailure } from "./authSuccessView.js";

describe("return from Google", () => {
  const store = new Map();
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
      removeItem: (key) => store.delete(key),
    });
  });
  afterEach(() => {
    store.clear();
    vi.unstubAllGlobals();
  });

  it("refuses a token this tab did not ask for", () => {
    expect(arrivalState({ token: "t", started: false, signedIn: false })).toBe("unstarted");
    expect(arrivalState({ token: "t", started: false, signedIn: true })).toBe("unstarted");
    expect(arrivalState({ token: "t", started: true, signedIn: false })).toBe("verify");
  });

  it("does not disturb someone already signed in who arrives with nothing", () => {
    expect(arrivalState({ token: null, started: false, signedIn: true })).toBe("already");
    expect(arrivalState({ token: null, started: false, signedIn: false })).toBe("missing");
  });

  it("remembers a started sign-in for ten minutes", () => {
    markGoogleStart("/app/reports?period=year", 1000);

    expect(readGoogleStart(1000 + 9 * 60_000)).toEqual({ returnTo: "/app/reports?period=year" });
    expect(readGoogleStart(1000 + 11 * 60_000)).toBeNull();
    clearGoogleStart();
    expect(readGoogleStart(1000)).toBeNull();
  });

  it("never returns anywhere outside the app", () => {
    for (const path of ["https://evil.example", "//evil.example", "/application", undefined]) {
      markGoogleStart(path, 0);
      expect(readGoogleStart(1).returnTo, String(path)).toBe("/app");
    }
  });

  it("offers a retry only when it could help", () => {
    expect(describeCompletionFailure().retry).toBe(true);
    expect(describeCompletionFailure({ status: 503 }).retry).toBe(true);
    expect(describeCompletionFailure({ status: 401 }).retry).toBe(false);
  });
});
