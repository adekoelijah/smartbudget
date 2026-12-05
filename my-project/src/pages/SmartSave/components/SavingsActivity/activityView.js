// Pure presentation rules for the savings activity page.

export const VIEWS = Object.freeze([
  { id: "all", label: "All" },
  { id: "completed", label: "Completed" },
  { id: "pending", label: "In progress" },
  { id: "unsuccessful", label: "Unsuccessful" },
]);

export const STATUS_META = Object.freeze({
  completed: { label: "Completed", title: "Saved to", badge: "bg-emerald-50 text-emerald-700" },
  pending: { label: "Pending", title: "Pending save to", badge: "bg-amber-50 text-amber-700" },
  processing: { label: "Processing", title: "Saving to", badge: "bg-blue-50 text-blue-700" },
  failed: { label: "Failed", title: "Failed save to", badge: "bg-red-50 text-red-700" },
  cancelled: { label: "Cancelled", title: "Cancelled save to", badge: "bg-slate-100 text-slate-600" },
  reversed: { label: "Reversed", title: "Reversed save to", badge: "bg-slate-100 text-slate-600" },
});

const WITHDRAWAL_TITLES = Object.freeze({ completed: "Withdrawn from", reversed: "Undone withdrawal from" });

const UNKNOWN_STATUS = { label: "Unknown", title: "Activity for", badge: "bg-slate-100 text-slate-600" };

const SOURCE_LABELS = Object.freeze({
  manual: "Manual",
  automatic: "Automatic",
  bank: "Bank transfer",
  payment: "Card payment",
  scheduled: "Scheduled",
  retry: "Retry",
});

export const describeActivity = (item) => {
  const status = STATUS_META[item.status] ?? UNKNOWN_STATUS;

  const isWithdrawal = item.type === "withdrawal";
  const title = (isWithdrawal && WITHDRAWAL_TITLES[item.status]) || status.title;
  const isDone = item.status === "completed";

  return {
    ...status,
    title: `${title} ${item.goal?.name ?? "a deleted goal"}`,
    sign: !isDone ? "" : isWithdrawal ? "−" : "+",
    isWithdrawal,
    source: SOURCE_LABELS[item.source] ?? "Other",
    isSaved: isDone && !isWithdrawal,
    // Money that never arrived, or was taken back, is struck through.
    isVoid: ["failed", "cancelled", "reversed"].includes(item.status),
  };
};

// A chosen day arrives as UTC midnight: it names a calendar date, not a moment.
const isDateOnly = (date) => date.getTime() % 864e5 === 0;

const toLocalDay = (value) => {
  const date = new Date(value);
  return isDateOnly(date) ? new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) : date;
};

export const timeLabel = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || isDateOnly(date)) return "";

  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};

const dayKey = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

export const dayLabel = (value, now = new Date()) => {
  const date = toLocalDay(value);
  if (Number.isNaN(date.getTime())) return "Date unknown";

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

  if (dayKey(date) === dayKey(now)) return "Today";
  if (dayKey(date) === dayKey(yesterday)) return "Yesterday";

  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// Items arrive newest first, so each day is a consecutive run.
export const groupByDay = (items, now = new Date()) =>
  items.reduce((groups, item) => {
    const label = dayLabel(item.occurredAt, now);
    const last = groups.at(-1);

    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });

    return groups;
  }, []);

export const readFilters = (params) => {
  const view = params.get("view");
  const page = Number(params.get("page"));

  return {
    view: VIEWS.some(({ id }) => id === view) ? view : "all",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
};
