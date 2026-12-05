import { describe, expect, it } from "vitest";

import { withParam } from "./searchParams.js";

describe("address parameters", () => {
  const defaults = { show: "all", sort: "usage", page: "1" };

  it("keeps a search that happens to match another filter's default", () => {
    expect(withParam("", "q", "all", defaults).toString()).toBe("q=all");
    expect(withParam("", "q", "usage", defaults).toString()).toBe("q=usage");
  });

  it("drops empty values and defaults", () => {
    expect(withParam("show=unread&q=a", "show", "all", defaults).toString()).toBe("q=a");
    expect(withParam("q=a", "q", "", defaults).toString()).toBe("");
    expect(withParam("page=3", "page", 1, defaults).toString()).toBe("");
  });
});
