import { Info, ShieldCheck, Target } from "lucide-react";
import { Link } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import { Panel } from "../../../../components/ui/Panel";
import { naira } from "../../../../utils/naira";
import { allocate, describeAssessment } from "./statementAdvice";

const Cuts = ({ cuts }) =>
  cuts.length > 0 && (
    <div className="mt-5">
      <h3 className="text-sm font-bold text-slate-950">Ways to free up more</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
        {cuts.map(({ category, monthly, frees }) => (
          <li key={category}>A tenth less on {category} (usually {naira(monthly)}) frees {naira(frees)} a month.</li>
        ))}
      </ul>
    </div>
  );

const Message = ({ children, cuts = [] }) => (
  <>
    <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">{children}</p>
    <Cuts cuts={cuts} />
  </>
);

const Line = ({ icon: Icon, name, amount, detail, to, action }) => (
  <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
    <Icon className="h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
    <div className="min-w-0 flex-1 basis-48">
      <p className="break-words text-sm font-bold text-slate-950">{name}</p>
      <p className="text-xs leading-5 text-slate-500">{detail}</p>
    </div>
    <p className="text-base font-extrabold tabular-nums text-slate-950">{naira(amount)}<span className="text-xs font-medium text-slate-500"> a month</span></p>
    {to && <Link to={to} aria-label={`${action}: ${name}`} className={BUTTON.secondary}>{action}</Link>}
  </li>
);

const emergencyDetail = ({ target, current, months, saved, funded, monthsToTarget }) => {
  const goal = `Target ${naira(target)}, ${months} months of essential spending${saved ? " from your plan" : ""}.`;
  if (funded) return `${goal} Already covered.`;
  return `${goal} ${naira(current)} saved.${monthsToTarget ? ` About ${monthsToTarget} ${monthsToTarget === 1 ? "month" : "months"} to go at this amount.` : ""}`;
};

const Ready = ({ advice, context, pace, onPace }) => {
  const chosen = advice.options.find(({ id, amount }) => id === pace && amount) ?? advice.options.find(({ id }) => id === advice.recommended);
  const split = context && allocate(chosen.amount, advice, context);

  return (
    <>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        You can expect about <strong className="text-slate-950">{naira(advice.spare)}</strong> to be left in a month. {advice.reason}
      </p>
      <fieldset className="mt-4">
        <legend className="text-sm font-bold text-slate-950">How much to save each month</legend>
        <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3">
          {advice.options.map((option) => (
            <label
              key={option.id}
              className="flex cursor-pointer flex-col rounded-2xl border border-slate-200 p-4 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600"
            >
              <span className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <input type="radio" name="pace" checked={chosen.id === option.id} disabled={!option.amount} onChange={() => onPace(option.id)} className="h-4 w-4 accent-blue-600" />
                {option.label}
                {option.id === advice.recommended && <span className="ml-auto rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">Suggested</span>}
              </span>
              <span className="mt-2 break-words text-xl font-extrabold text-slate-950">{naira(option.amount)}</span>
              <span className="text-xs text-slate-500">{option.share}% of what is left</span>
            </label>
          ))}
        </div>
      </fieldset>

      {split && (
        <>
          <h3 className="mt-6 text-sm font-bold text-slate-950">Where to put {naira(chosen.amount)}</h3>
          <ul className="mt-1 divide-y divide-slate-100">
            <Line icon={ShieldCheck} name="Emergency fund" amount={split.emergency.amount} detail={emergencyDetail(split.emergency)} to="/app/smart-save/emergency-fund" action={split.emergency.saved ? "Update fund" : "Set up fund"} />
            {split.goals.map((goal) => (
              <Line key={goal.id} icon={Target} name={goal.name} amount={goal.amount} detail={describeAssessment(goal)} to={goal.link} action="Use in a plan" />
            ))}
          </ul>
          {split.goals.length === 0 && (
            <p className="text-sm leading-6 text-slate-600">
              You have no active naira goal. <Link to="/app/smart-save/goals" className="font-bold text-blue-700 underline">Create a goal</Link> to put part of this towards it.
            </p>
          )}
          {split.unassigned > 0 && <p className="mt-2 text-sm text-slate-600">{naira(split.unassigned)} is not needed by any goal. Add a new goal for it.</p>}
        </>
      )}

      <Cuts cuts={advice.cuts} />
      <p className="mt-5 flex gap-2 text-xs leading-5 text-slate-500">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {advice.payday && `Your pay usually arrives just before day ${advice.payday}, so plans start from that day. `}
          A plan records what you intend to save. It does not move money. This is a calculation from your records, not financial advice.
        </span>
      </p>
    </>
  );
};

// `context` is null until goals and the emergency fund have loaded.
const PlanRecommendation = ({ advice, context, pace, onPace, children }) => (
  <Panel title="Your suggested saving plan">
    {advice.status === "short_history" && <Message>Add at least four weeks of transactions to get a forecast and a saving plan.</Message>}
    {advice.status === "no_income" && <Message cuts={advice.cuts}>No income was found, so we cannot say what you can afford to save. Check that money received is included.</Message>}
    {advice.status === "no_surplus" && (
      <Message cuts={advice.cuts}>
        {advice.gap > 0 ? `Spending is expected to exceed income by ${naira(advice.gap)} next month.` : "Almost nothing is expected to be left over."} Close that gap before committing to a plan.
      </Message>
    )}
    {advice.status === "ready" && (
      <>
        {children}
        <Ready advice={advice} context={context} pace={pace} onPace={onPace} />
      </>
    )}
  </Panel>
);

export default PlanRecommendation;
