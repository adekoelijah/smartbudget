import { ArrowRight, ChevronDown, Lightbulb } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { SEVERITY_TONE, STANDING_META, clampPercent, formatDay, nextStep } from "./insightView";

// The marker shows where an even pace would be today.
const Progress = ({ name, snapshot, barClassName }) => {
  const value = clampPercent(snapshot.progressPercentage);
  const expected = snapshot.expectedPercentage;

  return (
    <div>
      <div className="relative">
        <div
          role="progressbar"
          aria-label={`${name} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
          className="h-2.5 overflow-hidden rounded-full bg-slate-100"
        >
          <div className={`h-full rounded-full ${barClassName}`} style={{ width: `${value}%` }} />
        </div>
        {expected !== null && (
          <span
            aria-hidden="true"
            className="absolute -top-1 h-4.5 w-0.5 -translate-x-1/2 rounded bg-slate-900"
            style={{ left: `${clampPercent(expected)}%` }}
          />
        )}
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-xs text-slate-500">
        <span>{value}% saved</span>
        {expected !== null && <span>Even pace today: {expected}%</span>}
      </p>
    </div>
  );
};

const GoalInsightCard = ({ result }) => {
  const { goal, standing, snapshot, insights } = result;
  const { label, icon: Icon, badge, bar } = STANDING_META[standing];
  const [headline, ...others] = insights;
  const link = nextStep(result);
  const titleId = useId();
  const money = (value) => formatSavingsCurrency(value, goal.currency);
  const due = formatDay(goal.targetDate);

  return (
    <article aria-labelledby={titleId} className="flex min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="break-words text-lg font-bold text-slate-950">{goal.name}</h2>
          {due && <p className="mt-0.5 text-xs text-slate-500">Target date {due}</p>}
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${badge}`}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {label}
        </span>
      </header>

      <p className="mt-4 break-words text-2xl font-extrabold tracking-tight text-slate-950">
        {money(snapshot.currentAmount)}
        <span className="ml-2 text-sm font-medium text-slate-500">of {money(snapshot.targetAmount)}</span>
      </p>

      <div className="mt-3">
        <Progress name={goal.name} snapshot={snapshot} barClassName={bar} />
      </div>

      <div className={`mt-4 rounded-2xl border p-4 ${SEVERITY_TONE[headline.severity].panel}`}>
        <h3 className="text-sm font-bold text-slate-950">{headline.title}</h3>
        <p className="mt-1 break-words text-sm leading-6 text-slate-700">{headline.message}</p>
        {headline.recommendation && (
          <p className="mt-3 flex gap-2 text-sm font-semibold leading-6 text-slate-900">
            <Lightbulb className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">{headline.recommendation}</span>
          </p>
        )}
      </div>

      {others.length > 0 && (
        <details className="group mt-3">
          <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
            More about this goal ({others.length})
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="space-y-3 pt-2">
            {others.map((item) => (
              <li key={item.id} className="flex gap-3">
                <span aria-hidden="true" className={`mt-2 h-2 w-2 shrink-0 rounded-full ${SEVERITY_TONE[item.severity].dot}`} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="break-words text-sm leading-6 text-slate-600">
                    {item.message} {item.recommendation}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-auto pt-4">
        <Link to={link.to} className={`${BUTTON.secondary} w-full sm:w-auto`}>
          {link.label}
          <span className="sr-only"> for {goal.name}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
};

export default GoalInsightCard;
