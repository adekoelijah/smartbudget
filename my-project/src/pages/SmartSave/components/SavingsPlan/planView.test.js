import { describe, expect, it } from "vitest";
import { parsePlanForm, toFormValues } from "./planForm.js";
import { VIEWS, amountFor, assessPlan, describeSchedule, goalsWithoutPlan, inView, summarizePlans, toPlans } from "./planView.js";

const today = { y: 2026, m: 0, d: 1 };
const money = (value) => ({ $numberDecimal: String(value) });
const goal = (id, extra = {}) => ({
  _id: id, name: id, status: "active", currency: "NGN",
  targetAmount: money(1200), currentAmount: money(0), targetDate: "2026-12-31T00:00:00.000Z", ...extra,
});
// The shape the API returns.
const apiPlan = (id, goalId, extra = {}) => ({
  _id: id, name: id, status: "active", goal: goalId, target: { currency: "NGN" },
  contribution: { frequency: "monthly", amount: money(100), dayOfMonth: 5 }, ...extra,
});

describe("saving plan view", () => {
  const goals = [goal("a"), goal("b"), goal("done", { status: "completed" })];

  it("reads decimal amounts and joins the goal", () => {
    const [plan] = toPlans([apiPlan("p", "a")], goals);

    expect(plan).toMatchObject({ amount: 100, goal: { name: "a", target: 1200 } });
    expect(describeSchedule(plan)).toBe("Monthly on day 5");
  });

  it("says whether a plan reaches the target in time", () => {
    const assess = (amount, goalId = "a") => {
      const raw = apiPlan("p", goalId, { contribution: { frequency: "monthly", amount: money(amount) } });
      return assessPlan(toPlans([raw], goals)[0], today);
    };

    expect(assess(100).kind).toBe("covers");
    expect(assess(60)).toMatchObject({ kind: "short", required: 100, shortfall: 40 });
    expect(assess(100, "gone").kind).toBe("no_goal");
    expect(assess(0).kind).toBe("unknown");
  });

  it("totals active plans and filters by status", () => {
    const plans = toPlans([apiPlan("p", "a"), apiPlan("q", "b", { status: "cancelled" })], goals);

    expect(summarizePlans(plans, today)).toMatchObject({ active: 1, monthly: 100, short: 0 });
    expect(inView(plans, VIEWS[0])).toHaveLength(1);
  });

  it("offers only unfinished goals without an open plan", () => {
    const plans = toPlans([apiPlan("p", "a")], goals);

    expect(goalsWithoutPlan(goals, plans).map(({ id }) => id)).toEqual(["b"]);
  });

  it("converts a monthly need into a payment that covers it", () => {
    expect(amountFor("monthly", 100)).toBe(100);
    expect(amountFor("quarterly", 100)).toBeGreaterThanOrEqual(300);
  });
});

describe("saving plan form", () => {
  const values = { ...toFormValues(), goalId: "a", name: "Plan", amount: "5,000", frequency: "weekly", dayOfWeek: "friday" };

  it("sends a weekday name and clears the unused day", () => {
    expect(parsePlanForm(values).payload).toMatchObject({
      goal: "a",
      status: "active",
      contribution: { method: "manual", amount: 5000, dayOfWeek: "friday", dayOfMonth: null },
    });
  });

  it("rejects missing or impossible values", () => {
    const { errors } = parsePlanForm({ ...values, goalId: "", amount: "-1", frequency: "monthly", dayOfMonth: "40" });

    expect(Object.keys(errors)).toEqual(["goalId", "amount", "dayOfMonth"]);
  });

  it("keeps the schedule of a percentage plan when it is edited", () => {
    const raw = apiPlan("share", "a", { contribution: { frequency: "monthly", percentage: 10 } });
    const [plan] = toPlans([raw], [goal("a")]);
    const result = parsePlanForm(toFormValues(plan), { plan });

    expect(result.isValid).toBe(true);
    expect(result.payload).toEqual({ name: "share", description: "" });
  });
});
