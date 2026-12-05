import { describe, expect, it } from "vitest";

import { destination, normalizeNotification, readFilters, timeAgo, toQuery } from "./notificationView.js";

const filters = (search) => readFilters(new URLSearchParams(search));

describe("notification filters", () => {
  it("turns the address into a server query", () => {
    expect(toQuery(filters("show=unread&q=%20rent%20&page=3"))).toBe("page=3&limit=20&isRead=false&q=rent");
    expect(toQuery(filters("show=junk&page=-1"))).toBe("page=1&limit=20");
    expect(filters(`q=${"x".repeat(150)}`).query).toHaveLength(100);
  });
});

describe("notification links", () => {
  it("never leaves the app", () => {
    for (const actionUrl of ["https://evil.example", "//evil.example", "javascript:alert(1)", "/application", "/app\\..\\x"]) {
      expect(destination({ type: "transaction", actionUrl }).to).toBe("/app/transactions");
    }
    expect(destination({ type: "system", actionUrl: "//evil.example" })).toBeNull();
    expect(destination({ type: "system", actionUrl: "/app/budgets?show=attention" }).to).toBe("/app/budgets?show=attention");
  });
});

describe("notification records", () => {
  it("fills gaps and marks unread", () => {
    expect(normalizeNotification({ _id: "1" })).toMatchObject({ unread: true, title: "Notification", type: "system", day: "" });
  });

  it("describes recent times", () => {
    const now = new Date("2026-03-15T12:00:00Z");
    expect(timeAgo("2026-03-15T11:59:40Z", now)).toBe("Just now");
    expect(timeAgo("2026-03-15T11:15:00Z", now)).toBe("45 min ago");
    expect(timeAgo("2026-03-15T07:00:00Z", now)).toBe("5 hr ago");
    expect(timeAgo("nonsense", now)).toBe("");
  });
});
