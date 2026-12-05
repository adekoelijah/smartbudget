import { describe, expect, it } from "vitest";

import { normalizeTransactions } from "../../utils/transactions.js";
import {
  applyFilters,
  categoryOptions,
  describeFilters,
  groupByDay,
  paginate,
  rangeError,
  readFilters,
  signedTotal,
} from "./transactionsView.js";

const TODAY = "2026-03-15";
const list = normalizeTransactions([
  { _id: "1", type: "income", amount: 1000, category: "Salary", title: "Pay", date: "2026-03-01" },
  { _id: "2", type: "expense", amount: 0.1, category: "food", title: "Bread", date: "2026-03-15", note: "corner shop" },
  { _id: "3", type: "expense", amount: 0.2, category: "Food", title: "Milk", date: "2026-03-14" },
  { _id: "4", type: "expense", amount: 500, category: "Rent", title: "Rent", date: "2026-02-10" },
]);
const filters = (search = "") => readFilters(new URLSearchParams(search));
const ids = (search) => applyFilters(list, filters(search), TODAY).map((item) => item.id);

describe("filters", () => {
  it("falls back to defaults for unknown address values", () => {
    expect(filters("type=x&sort=y&period=z&page=-3&from=soon")).toMatchObject({
      type: "all",
      sort: "newest",
      period: "all",
      page: 1,
      from: "",
    });
  });

  it("combines type, category, period and search", () => {
    expect(ids("")).toEqual(["2", "3", "1", "4"]);
    expect(ids("type=expense&category=food")).toEqual(["2", "3"]);
    expect(ids("period=last-month")).toEqual(["4"]);
    expect(ids("q=corner")).toEqual(["2"]);
    expect(ids("sort=largest")).toEqual(["1", "4", "3", "2"]);
  });

  it("accepts an open-ended custom range and refuses a reversed one", () => {
    expect(ids("period=custom&to=2026-02-28")).toEqual(["4"]);
    expect(ids("period=custom&from=2026-03-14")).toEqual(["2", "3"]);
    const reversed = filters("period=custom&from=2026-03-02&to=2026-03-01");
    expect(rangeError(reversed)).toBeTruthy();
    expect(applyFilters(list, reversed, TODAY)).toEqual([]);
  });

  it("lists a category once whatever its capitals", () => {
    expect(categoryOptions(list).map((option) => option.value)).toEqual(["food", "rent", "salary"]);
  });

  it("describes what an export contains", () => {
    expect(describeFilters(filters(""), TODAY)).toBe("All dates");
    expect(describeFilters(filters("period=custom&to=2026-02-28&type=expense"), TODAY)).toBe("Up to 28 Feb 2026 · Money out");
  });
});

describe("list", () => {
  it("stays on the last page when the requested one no longer exists", () => {
    expect(paginate(list, 9, 3)).toMatchObject({ page: 2, pages: 2, first: 4, last: 4, total: 4 });
    expect(paginate([], 2, 3)).toMatchObject({ page: 1, pages: 1, first: 0, last: 0 });
  });

  it("heads each day and nets it without rounding errors", () => {
    const groups = groupByDay(applyFilters(list, filters("type=expense&category=food"), TODAY), TODAY);
    expect(groups.map((group) => group.label)).toEqual(["Today", "Yesterday"]);
    expect(signedTotal(groups.flatMap((group) => group.items))).toBe(-0.3);
  });
});
