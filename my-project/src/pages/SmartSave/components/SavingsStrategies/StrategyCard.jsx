import { AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import { useId, useState } from "react";
import { Link } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { formatDay } from "../SavingsForecast/forecast";
import { planLink, suggest } from "./strategyView";

const Note = ({ icon: Icon, tone, children }) => (
  <p className={`mt-3 flex gap-2 rounded-2xl p-3.5 text-sm leading-6 ${tone}`}>
    <Icon className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
    <span className="min-w-0 break-words">{children}</span>
  </p>
);

const Verdict = ({ assessment, money }) => {
  if (assessment.kind === "covers") {
    return (
      <Note icon={CheckCircle2} tone="bg-emerald-50 text-emerald-800">
        Reaches your goal in time{assessment.finishDay && `, around ${formatDay(assessment.finishDay, { month: "short", year: "numeric" })}`}.
      </Note>
    );
  }
  if (assessment.kind === "short") {
    return (
      <Note icon={Clock3} tone="bg-amber-50 text-amber-900">
        {money(assessment.shortfall)} a month short of finishing on time.
      </Note>
    );
  }
  if (assessment.kind === "overdue") {
    return <Note icon={AlertTriangle} tone="bg-red-50 text-red-800">The target date has passed.</Note>;
  }
  return null;
};

const StrategyCard = ({ strategy, goal, hasPlan, history, today }) => {
  const titleId = useId();
  const [choice, setChoice] = useState(strategy.initial);
  const { monthly, reason, assessment, stretch } = suggest(strategy, choice, { goal, history, today });
  const money = (value) => formatSavingsCurrency(value, goal?.currency ?? "NGN");

  return (
    <article aria-labelledby={titleId} className="flex min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 id={titleId} className="text-lg font-bold text-slate-950">{strategy.title}</h2>
      <p className="mt-1 text-sm leading-6 text-slate-500">{strategy.summary}</p>

      {strategy.choices && (
        <div role="group" aria-label={strategy.choiceLabel} className="mt-4 flex flex-wrap gap-2">
          {strategy.choices.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={choice === option.value}
              onClick={() => setChoice(option.value)}
              className={`min-h-10 rounded-full px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                choice === option.value ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      <div role="status">
        {reason ? (
          <p className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-sm leading-6 text-slate-600">{reason}</p>
        ) : (
          <>
            <p className="mt-4 break-words text-2xl font-extrabold tracking-tight text-slate-950">
              {money(monthly)} <span className="text-sm font-semibold text-slate-500">a month</span>
            </p>
            {assessment && <Verdict assessment={assessment} money={money} />}
            {stretch && (
              <Note icon={AlertTriangle} tone="bg-amber-50 text-amber-900">
                This is more than you usually have left over each month.
              </Note>
            )}
          </>
        )}
      </div>

      {!reason && goal && (
        <div className="mt-auto pt-5">
          <Link to={planLink(goal.id, monthly)} className={`${BUTTON.primary} w-full`}>
            {hasPlan ? "Update this goal's plan" : "Make this a plan"}
            <span className="sr-only"> using {strategy.title}</span>
          </Link>
        </div>
      )}
    </article>
  );
};

export default StrategyCard;
