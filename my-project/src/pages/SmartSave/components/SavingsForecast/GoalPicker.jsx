import { makeMoney } from "../SavingsGoals/goalView";
import StatusBadge from "./StatusBadge";
import { defaultMonthly, forecastGoal, formatDay } from "./forecast";

const percentOf = (goal) => (goal.target > 0 ? Math.min(100, Math.floor((goal.saved / goal.target) * 100)) : 0);

// A dropdown on small screens, a list beside the forecast on large ones.
const GoalPicker = ({ goals, today, selected, onSelect }) => (
  <nav aria-label="Choose a goal" className="min-w-0">
    <label className="block lg:hidden">
      <span className="text-sm font-semibold text-slate-800">Goal</span>
      <select
        value={selected}
        onChange={(event) => onSelect(event.target.value)}
        className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
      >
        {goals.map((goal) => (
          <option key={goal.id} value={goal.id}>
            {goal.name}
          </option>
        ))}
      </select>
    </label>

    <ul className="hidden space-y-2 lg:block">
      {goals.map((goal) => {
        const result = forecastGoal(goal, defaultMonthly(goal, today), today);
        const percent = percentOf(goal);
        const isSelected = goal.id === selected;

        return (
          <li key={goal.id}>
            <button
              type="button"
              aria-current={isSelected ? "true" : undefined}
              onClick={() => onSelect(goal.id)}
              className={`w-full rounded-2xl border bg-white p-4 text-left transition focus-visible:outline-2 focus-visible:outline-blue-600 ${
                isSelected ? "border-blue-600 ring-1 ring-blue-600" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="min-w-0 truncate text-sm font-bold text-slate-900">{goal.name}</span>
                <StatusBadge status={result.status} />
              </span>
              <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                <span className="block h-full rounded-full bg-blue-600" style={{ width: `${percent}%` }} />
              </span>
              <span className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>{percent}% saved of {makeMoney(goal.currency)(goal.target)}</span>
                <span className="shrink-0">Due {formatDay(result.targetDay, { day: "numeric", month: "short", year: "numeric" })}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  </nav>
);

export default GoalPicker;
