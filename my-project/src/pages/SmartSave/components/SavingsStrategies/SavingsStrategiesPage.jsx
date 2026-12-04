import { AlertCircle, Info, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import useSavingsStrategies from "../../../../hooks/useSavingsStrategies";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { localDay } from "../SavingsForecast/forecast";
import { goalsWithoutPlan, isOpen } from "../SavingsPlan/planView";
import StrategyCard from "./StrategyCard";
import { STRATEGIES, monthlyHistory } from "./strategyView";

const History = ({ history }) => (
  <section aria-label="Your monthly averages" className="mt-6 rounded-3xl bg-slate-950 p-6 sm:p-8">
    {history ? (
      <>
        <dl className="grid gap-4 sm:grid-cols-3">
          {[["Income", history.income], ["Spending", history.expense], ["Left over", history.surplus]].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm font-medium text-slate-400">{label} each month</dt>
              <dd className="mt-1 break-words text-2xl font-extrabold tracking-tight text-white">{formatSavingsCurrency(value, "NGN")}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-slate-400">
          Average of your transactions over {history.months === 1 ? "the last full month" : `the last ${history.months} full months`}.
        </p>
      </>
    ) : (
      <p className="text-sm leading-6 text-slate-300">
        There are no transactions from a finished month yet.{" "}
        <Link to="/app/transactions" className="font-bold text-white underline underline-offset-2">View transactions</Link>
      </p>
    )}
  </section>
);

const GoalPicker = ({ goals, selected, onChange }) =>
  goals.length === 0 ? (
    <p className="my-6 rounded-3xl border border-dashed border-slate-300 bg-white p-5 text-sm leading-6 text-slate-600">
      Create a savings goal to turn a strategy into a plan.{" "}
      <Link to="/app/smart-save/goals" className="font-bold text-blue-700 underline underline-offset-2">Go to goals</Link>
    </p>
  ) : (
    <div className="my-6 max-w-md">
      <label htmlFor="strategy-goal" className="text-sm font-semibold text-slate-800">Goal</label>
      <select
        id="strategy-goal"
        value={selected.id}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      >
        {goals.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </div>
  );

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse">
    <span className="sr-only">Loading your savings strategies</span>
    <div aria-hidden="true" className="h-32 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="mt-6 grid gap-4 sm:grid-cols-2">
      {[0, 1, 2, 3].map((key) => <div key={key} className="h-72 rounded-3xl bg-slate-200" />)}
    </div>
  </div>
);

const SavingsStrategiesPage = () => {
  const { data, loading, loadError, reload } = useSavingsStrategies();
  // The chosen goal lives in the address bar, so reload and Back keep it.
  const [params, setParams] = useSearchParams();
  const [today] = useState(() => localDay(new Date()));

  const renderContent = () => {
    if (!data) return loading ? <Loading /> : null;

    // Every unfinished goal, whether or not it already has a plan.
    const goals = goalsWithoutPlan(data.goals, []);
    const goal = goals.find(({ id }) => id === params.get("goal")) ?? goals[0];
    const hasPlan = data.plans.some((plan) => isOpen(plan) && plan.goal?.id === goal?.id);
    const history = monthlyHistory(data.transactions, today);

    return (
      <>
        <History history={history} />
        <GoalPicker goals={goals} selected={goal} onChange={(id) => setParams({ goal: id }, { replace: true })} />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))] gap-4">
          {STRATEGIES.map((strategy) => (
            <StrategyCard key={strategy.id} strategy={strategy} goal={goal} hasPlan={hasPlan} history={history} today={today} />
          ))}
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          These are estimates from your records. Choosing one sets up a plan for you to review; it does not move money.
        </p>
      </>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Savings strategies</h1>
            <p className="mt-1 text-sm text-slate-500">Compare ways to choose how much to save each month.</p>
          </div>
          <button type="button" onClick={reload} disabled={loading} className={BUTTON.secondary}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
        </header>

        {loadError && (
          <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <p className="min-w-0 flex-1 text-sm text-red-800">{data ? `These figures may be out of date. ${loadError}` : loadError}</p>
            <button type="button" onClick={reload} className={BUTTON.secondary}>Try again</button>
          </div>
        )}
        {renderContent()}
      </div>
    </div>
  );
};

export default SavingsStrategiesPage;
