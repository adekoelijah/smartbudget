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

// Money moved to or from savings, and refunds, are neither earnings nor spending.
// Every estimate of what someone usually earns and spends reads rows this way.
export const kindOf = ({ type, category }) => {
  if (category === "Savings") return type === "expense" ? "saved" : "withdrawn";
  if (type === "income") return category === "Refund" ? "refund" : "income";
  return "expense";
};
