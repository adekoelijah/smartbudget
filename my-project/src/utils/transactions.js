import { dateKey } from "./dates.js";
import { fromMinor, toMinor } from "./money.js";

export const normalizeTransaction = (item, index = 0) => ({
  id: String(item?._id ?? item?.id ?? `row-${index}`),
  title: item?.title?.trim() || "Untitled",
  category: item?.category?.trim() || "Uncategorised",
  type: item?.type === "income" ? "income" : "expense",
  amount: fromMinor(toMinor(item?.amount)),
  day: dateKey(item?.date || item?.createdAt || ""),
  createdAt: item?.createdAt || "",
  note: item?.note || "",
});

export const normalizeTransactions = (list) => (Array.isArray(list) ? list.filter(Boolean).map(normalizeTransaction) : []);
