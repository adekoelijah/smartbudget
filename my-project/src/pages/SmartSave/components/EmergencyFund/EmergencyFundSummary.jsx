import { CheckCircle2, Lightbulb } from "lucide-react";

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import ProgressRing from "../SavingsGoals/ProgressRing";
import { HEALTH_STYLES, describeTimeToTarget, getNextSteps } from "./emergencyFundView";

const money = (value) => formatSavingsCurrency(value, "NGN");

const Stat = ({ label, value }) => (
  <div className="min-w-0 rounded-2xl bg-white/5 p-4">
    <dt className="text-xs font-medium text-slate-400">{label}</dt>
    <dd className="mt-1 break-words text-lg font-bold text-white">{value}</dd>
  </div>
);

const EmergencyFundSummary = ({ fund }) => {
  const { plan, snapshot } = fund;
  const style = HEALTH_STYLES[snapshot.health] ?? HEALTH_STYLES.fair;

  return (
    <div className="space-y-6">
      <section aria-labelledby="coverage-heading" className="rounded-3xl bg-slate-950 p-6 sm:p-8">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <ProgressRing
            value={snapshot.progressPercentage}
            label="Progress to emergency fund target"
            className="h-28 w-28"
            trackClassName="stroke-white/10"
            barClassName={style.ring}
            textClassName="text-2xl text-white"
          />
          <div className="min-w-0">
            <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${style.badge}`}>
              {snapshot.healthLabel}
            </span>
            <h2 id="coverage-heading" className="mt-3 text-2xl font-extrabold tracking-tight text-white">
              {snapshot.monthsCovered} of {snapshot.targetMonths} months covered
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-400">{snapshot.healthMessage}</p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Stat label="Saved" value={money(snapshot.currentFund)} />
          <Stat label="Target" value={money(snapshot.targetAmount)} />
          <Stat label="Still to save" value={money(snapshot.remainingAmount)} />
          <Stat label="Time to target" value={describeTimeToTarget(snapshot.remainingMonths)} />
          {plan.monthlyIncome > 0 && <Stat label="Saving rate" value={`${snapshot.savingRate}% of income`} />}
        </dl>
      </section>

      <section aria-labelledby="steps-heading" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 id="steps-heading" className="flex items-center gap-2 text-lg font-bold text-slate-950">
          <Lightbulb className="h-5 w-5 text-amber-500" aria-hidden="true" />
          Next steps
        </h2>
        <ul className="mt-4 space-y-3">
          {getNextSteps(fund, money).map((step) => (
            <li key={step} className="flex items-start gap-3 text-sm leading-6 text-slate-600">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
              {step}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default EmergencyFundSummary;
