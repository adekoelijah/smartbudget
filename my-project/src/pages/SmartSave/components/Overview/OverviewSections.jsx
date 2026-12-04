import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { describeTimeToTarget } from "../EmergencyFund/emergencyFundView";
import { describeActivity, dayLabel } from "../SavingsActivity/activityView";
import { formatTargetDate } from "../SavingsGoals/goalView";
import { STANDING_META } from "../SavingsInsights/insightView";

const LINK = "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const naira = (value) => formatSavingsCurrency(value, "NGN");

const Bar = ({ label, percent, tone = "bg-blue-600", track = "bg-slate-100" }) => (
  <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className={`h-2.5 overflow-hidden rounded-full ${track}`}>
    <div className={`h-full rounded-full ${tone}`} style={{ width: `${percent}%` }} />
  </div>
);

export const SummaryBand = ({ summary, savedThisMonth, attention }) => (
  <section aria-label="Savings summary" className="rounded-3xl bg-slate-950 p-6 sm:p-8">
    <p className="text-sm font-medium text-slate-400">Saved towards your goals</p>
    <p className="mt-1 break-words text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{naira(summary.saved)}</p>
    <p className="mt-1 text-sm text-slate-400">
      {summary.percent}% of {naira(summary.target)}
      {summary.otherCurrencies > 0 && `. Goals in other currencies (${summary.otherCurrencies}) are not included`}
    </p>
    <div className="mt-4">
      <Bar label="Overall savings progress" percent={summary.percent} tone="bg-emerald-400" track="bg-white/10" />
    </div>
    <dl className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3">
      {[
        ["Saved this month", savedThisMonth === null ? "Unavailable" : naira(savedThisMonth)],
        ["Planned each month", summary.plannedMonthly === null ? "Unavailable" : naira(summary.plannedMonthly)],
        ["Goals needing attention", attention ?? "Unavailable"],
      ].map(([label, value]) => (
        <div key={label} className="min-w-0 rounded-2xl bg-white/5 p-4">
          <dt className="text-xs font-medium text-slate-400">{label}</dt>
          <dd className="mt-1 break-words text-xl font-bold text-white">{value}</dd>
        </div>
      ))}
    </dl>
  </section>
);

export const Panel = ({ title, link, children }) => {
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id={id} className="text-lg font-bold text-slate-950">{title}</h2>
        {link && (
          <Link to={link.to} className={`${LINK} inline-flex min-h-10 items-center gap-1 text-sm font-bold text-blue-700 hover:text-blue-800`}>
            {link.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
};

export const SectionError = ({ section, onRetry }) =>
  section.error ? (
    <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-red-50 p-3.5">
      <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm text-red-800">
        {section.data === undefined ? section.error : `This may be out of date. ${section.error}`}
      </p>
      <button type="button" onClick={onRetry} className={BUTTON.secondary}>Try again</button>
    </div>
  ) : null;

const Quiet = ({ children }) => <p className="mt-3 text-sm leading-6 text-slate-500">{children}</p>;

// `complete` is true only when every source loaded, so an empty list can be trusted.
export const Attention = ({ items, complete, insights, onRetry }) => (
  <Panel title="Needs your attention" link={{ to: "/app/smart-save/insights", label: "All insights" }}>
    <SectionError section={insights} onRetry={onRetry} />
    {complete && items.length === 0 && (
      <p className="mt-3 flex gap-2 rounded-2xl bg-emerald-50 p-3.5 text-sm leading-6 text-emerald-800">
        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
        Nothing needs your attention right now.
      </p>
    )}
    {items.length > 0 && (
      <ul className="mt-2 divide-y divide-slate-100">
        {items.slice(0, 3).map(({ goalId, name, standing, message, step }) => {
          const { label, icon: Icon, badge } = STANDING_META[standing];

          return (
            <li key={goalId} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
              <div className="min-w-0 flex-1 basis-60">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="min-w-0 break-words text-sm font-bold text-slate-950">{name}</h3>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${badge}`}>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {label}
                  </span>
                </div>
                <p className="mt-1 break-words text-sm leading-6 text-slate-600">{message}</p>
              </div>
              <Link to={step.to} className={BUTTON.secondary}>
                {step.label}
                <span className="sr-only"> for {name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    )}
    {items.length > 3 && <Quiet>And {items.length - 3} more.</Quiet>}
  </Panel>
);

export const Goals = ({ summary }) => (
  <Panel title="Your goals" link={{ to: "/app/smart-save/goals", label: "Manage goals" }}>
    {summary.goals.length === 0 ? (
      <Quiet>You have no goals in progress.</Quiet>
    ) : (
      <>
        <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-x-8 gap-y-5">
          {summary.goals.map((goal) => {
            const percent = Math.floor(goal.progress);
            const money = (value) => formatSavingsCurrency(value, goal.currency);

            return (
              <li key={goal.id} className="min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="min-w-0 break-words text-sm font-bold text-slate-950">
                    {goal.name}
                    {goal.status === "paused" && <span className="ml-2 text-xs font-semibold text-amber-700">Paused</span>}
                  </h3>
                  <span className="text-sm font-bold text-slate-700">{percent}%</span>
                </div>
                <div className="mt-2"><Bar label={`${goal.name} progress`} percent={percent} /></div>
                <p className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-xs text-slate-500">
                  <span className="break-words">{money(goal.currentAmount)} of {money(goal.targetAmount)}</span>
                  {goal.targetDate && <span>Due {formatTargetDate(goal.targetDate)}</span>}
                </p>
              </li>
            );
          })}
        </ul>
        {summary.openCount > summary.goals.length && <Quiet>Showing the {summary.goals.length} due soonest of {summary.openCount}.</Quiet>}
      </>
    )}
  </Panel>
);

export const RecentActivity = ({ section, onRetry }) => (
  <Panel title="Recent activity" link={{ to: "/app/smart-save/activity", label: "All activity" }}>
    <SectionError section={section} onRetry={onRetry} />
    {section.data?.items.length === 0 && <Quiet>No savings have been recorded yet.</Quiet>}
    {section.data?.items.length > 0 && (
      <ul className="mt-2 divide-y divide-slate-100">
        {section.data.items.map((item) => {
          const meta = describeActivity(item);

          return (
            <li key={`${item.kind}-${item.id}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-slate-900">{meta.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{meta.label} · {dayLabel(item.occurredAt)}</p>
              </div>
              <p className={`text-sm font-bold tabular-nums ${meta.isSaved ? "text-emerald-700" : meta.isVoid ? "text-slate-400 line-through" : "text-slate-700"}`}>
                {meta.isSaved ? "+" : ""}
                {formatSavingsCurrency(item.amount, item.currency || "NGN")}
              </p>
            </li>
          );
        })}
      </ul>
    )}
  </Panel>
);

export const EmergencyFund = ({ section, onRetry }) => {
  const fund = section.data;

  return (
    <Panel title="Emergency fund" link={fund && { to: "/app/smart-save/emergency-fund", label: "Manage fund" }}>
      <SectionError section={section} onRetry={onRetry} />
      {fund === null && (
        <>
          <Quiet>See how many months of essential expenses your savings would cover.</Quiet>
          <div className="mt-auto pt-4">
            <Link to="/app/smart-save/emergency-fund" className={BUTTON.secondary}>Set up emergency fund</Link>
          </div>
        </>
      )}
      {fund && (
        <>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950">
            {fund.snapshot.monthsCovered} of {fund.snapshot.targetMonths} months covered
          </p>
          <p className="mt-1 text-sm text-slate-500">{fund.snapshot.healthLabel}</p>
          <div className="mt-4"><Bar label="Emergency fund progress" percent={Math.min(100, Math.floor(fund.snapshot.progressPercentage))} /></div>
          <p className="mt-1.5 text-xs text-slate-500">{naira(fund.snapshot.currentFund)} of {naira(fund.snapshot.targetAmount)}</p>
          <p className="mt-3 text-sm text-slate-600">Time to target: {describeTimeToTarget(fund.snapshot.remainingMonths)}</p>
        </>
      )}
    </Panel>
  );
};
