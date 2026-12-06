// Pure rules for how a goal is going, from the goal and its recorded entries.
// Only completed entries count: an undone entry no longer changes the balance.

import { fromMinor, toMinor } from "../../../../utils/money";
import { toAmount } from "../SavingsForecast/forecast";

const TIME_ZONE = "Africa/Lagos";
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_MS = 30.4375 * DAY_MS;
const PACE_MONTHS = 3;
// Nothing is due in a goal's first month, so it cannot be behind yet.
const GRACE_MS = MONTH_MS;

export const toEntry = (raw) => {
  const at = new Date(raw.occurredAt);

  return {
    id: String(raw.id ?? raw._id),
    type: raw.type === "withdrawal" ? "withdrawal" : "deposit",
    amount: toAmount(raw.amount),
    status: raw.status,
    at: Number.isNaN(at.getTime()) ? null : at,
  };
};

const counted = (entries) => entries.filter((entry) => entry.status === "completed" && entry.at);
const signedMinor = (entry) => (entry.type === "withdrawal" ? -1 : 1) * toMinor(entry.amount);

const monthKey = (date) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit" })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );
  return `${parts.year}-${parts.month}`;
};

const shiftMonth = (key, by) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + by, 1)).toISOString().slice(0, 7);
};

const labelFor = (key) =>
  new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}-01T00:00:00Z`));

// Net saved in each of the last `count` calendar months, oldest first. A month
// where more was withdrawn than saved shows as zero.
export const monthlyTotals = (entries, now = new Date(), count = 6) => {
  const current = monthKey(now);
  const totals = new Map();

  for (const entry of counted(entries)) {
    const key = monthKey(entry.at);
    totals.set(key, (totals.get(key) ?? 0) + signedMinor(entry));
  }

  return Array.from({ length: count }, (_, index) => {
    const key = shiftMonth(current, index - count + 1);
    return {
      key,
      label: key === current ? "This month" : labelFor(key),
      amount: fromMinor(Math.max(totals.get(key) ?? 0, 0)),
      isCurrent: key === current,
    };
  });
};

// Average saved a month over the last three months, or since the goal began
// if that is shorter. Rounded down: this is what was achieved, not what is owed.
// The server sums the last three months per goal (goalPaceService), so the
// overview can use paceFromNet without loading every entry.
export const paceFromNet = (netMinor, createdAt, now = new Date()) => {
  const age = createdAt ? now.getTime() - new Date(createdAt).getTime() : PACE_MONTHS * MONTH_MS;
  const months = Math.min(Math.max(age / MONTH_MS, 1), PACE_MONTHS);

  return fromMinor(Math.floor(Math.max(netMinor, 0) / months));
};

export const paceMonthly = (entries, createdAt, now = new Date()) => {
  const start = now.getTime() - PACE_MONTHS * MONTH_MS;
  const net = counted(entries)
    .filter(({ at }) => at.getTime() >= start && at <= now)
    .reduce((sum, entry) => sum + signedMinor(entry), 0);

  return paceFromNet(net, createdAt, now);
};

export const PACE_STYLES = Object.freeze({
  ahead: { label: "Ahead", className: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  on_track: { label: "On track", className: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  slightly_behind: { label: "Slightly behind", className: "border-amber-200 bg-amber-50 text-amber-800" },
  behind: { label: "Behind", className: "border-red-200 bg-red-50 text-red-800" },
});

// Compares what is saved with an even climb from the day the goal was made to
// its target date. Null when that cannot be judged.
export const paceStatus = (goal, now = new Date()) => {
  if (goal.status !== "active" || goal.remainingAmount <= 0 || !goal.createdAt || !goal.targetDate) return null;

  const start = new Date(goal.createdAt).getTime();
  const end = new Date(goal.targetDate).getTime();
  const total = end - start;
  if (Number.isNaN(total) || total <= 0) return null;

  const elapsed = now.getTime() - start;
  if (elapsed < GRACE_MS) return "on_track";

  const expected = toMinor(goal.targetAmount) * Math.min(elapsed / total, 1);
  const saved = toMinor(goal.currentAmount);
  if (saved >= expected * 1.05) return "ahead";

  const shortfall = (expected - saved) / expected;
  return shortfall <= 0.05 ? "on_track" : shortfall <= 0.15 ? "slightly_behind" : "behind";
};

const SEVERITY = ["ahead", "on_track", "slightly_behind", "behind"];

// The balance can look fine while recent saving is too slow to finish on time.
// Show the worse of the two, so the badge never contradicts the projected finish.
// With no recent saving the balance alone decides, which keeps a new goal's grace month.
export const combineStatus = (byBalance, pace, required) => {
  if (!byBalance || !pace || !required) return byBalance;

  const ratio = pace / required;
  const byPace = ratio >= 1 ? "on_track" : ratio >= 0.85 ? "slightly_behind" : "behind";
  return SEVERITY.indexOf(byPace) > SEVERITY.indexOf(byBalance) ? byPace : byBalance;
};
