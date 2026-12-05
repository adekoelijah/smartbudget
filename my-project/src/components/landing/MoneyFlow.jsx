import { Check, X } from "lucide-react";

import { formatSavingsCurrency } from "../../utils/smartSave/savingsFormatters";
import { DOES, DOES_NOT, EXAMPLE, MONEY_STEPS } from "./content";
import { Section } from "./parts";
import { exampleLedger } from "./landingView";

const naira = (value) => `${value < 0 ? "−" : ""}${formatSavingsCurrency(Math.abs(value), "NGN")}`;

const List = ({ title, items, icon, tone }) => {
  const Icon = icon;

  return (
    <div>
      <h3 className="text-base font-bold text-slate-950">{title}</h3>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-6 text-slate-600">
            <Icon className={`mt-1 h-4 w-4 shrink-0 ${tone}`} aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
};

const MoneyFlow = () => (
  <Section
    id="money"
    eyebrow="How money works here"
    title="Your money never passes through us"
    intro="SmartBudget is the record book beside your bank, not a place to deposit. Here is the whole journey."
  >
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {MONEY_STEPS.map((step, index) => {
        const inApp = step.where === "In SmartBudget";

        return (
          <li key={step.title} className={`rounded-3xl border p-6 ${inApp ? "border-blue-200 bg-blue-50" : "border-slate-200 bg-white"}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-sm font-bold text-white">{index + 1}</span>
            <h3 className="mt-5 text-lg font-bold text-slate-950">{step.title}</h3>
            <p className={`mt-1 text-xs font-bold ${inApp ? "text-blue-700" : "text-slate-500"}`}>{step.where}</p>
            <p className="mt-3 text-sm leading-6 text-slate-600">{step.text}</p>
          </li>
        );
      })}
    </ol>

    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="rounded-3xl bg-slate-950 p-6 sm:p-8">
        <h3 className="text-base font-bold text-white">A month, worked through</h3>
        <p className="mt-1 text-sm text-slate-400">Example figures</p>
        <dl className="mt-5">
          {exampleLedger(EXAMPLE).map((row) => (
            <div key={row.label} className={`flex flex-wrap items-baseline justify-between gap-x-4 py-3 ${row.total ? "border-t border-white/20" : ""}`}>
              <dt className={`text-sm ${row.total ? "font-bold text-white" : "text-slate-300"}`}>{row.label}</dt>
              <dd className={`tabular-nums ${row.total ? "text-xl font-extrabold text-white" : "text-sm font-semibold text-slate-300"}`}>{naira(row.amount)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid content-start gap-8 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-2 sm:p-8">
        <List title="SmartBudget does" items={DOES} icon={Check} tone="text-emerald-600" />
        <List title="SmartBudget does not" items={DOES_NOT} icon={X} tone="text-slate-400" />
      </div>
    </div>
  </Section>
);

export default MoneyFlow;
