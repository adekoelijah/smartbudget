import { AlertCircle, ArrowDownLeft, Clock3, RotateCcw, XCircle } from "lucide-react";

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { describeActivity, groupByDay } from "./activityView";

const ICONS = {
  completed: ArrowDownLeft,
  pending: Clock3,
  processing: Clock3,
  failed: AlertCircle,
  cancelled: XCircle,
  reversed: RotateCcw,
};

const ActivityRow = ({ item }) => {
  const meta = describeActivity(item);
  const Icon = ICONS[item.status] ?? Clock3;
  const time = new Date(item.occurredAt);

  return (
    <li className="flex items-start gap-3 px-4 py-4 sm:gap-4 sm:px-5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${meta.badge}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="min-w-0 break-words text-sm font-semibold text-slate-900">{meta.title}</p>
          <p
            className={`text-sm font-bold tabular-nums ${
              meta.isSaved ? "text-emerald-700" : meta.isVoid ? "text-slate-400 line-through" : "text-slate-700"
            }`}
          >
            {meta.isSaved ? "+" : ""}
            {formatSavingsCurrency(item.amount, item.currency || "NGN")}
          </p>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className={`rounded-full px-2 py-0.5 font-semibold ${meta.badge}`}>{meta.label}</span>
          <span>{meta.source}</span>
          {!Number.isNaN(time.getTime()) && (
            <time dateTime={time.toISOString()}>
              {time.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
            </time>
          )}
        </div>

        {item.note && <p className="mt-1.5 break-words text-xs leading-5 text-slate-500">{item.note}</p>}
      </div>
    </li>
  );
};

const SavingsActivityList = ({ items }) => (
  <div className="space-y-6">
    {groupByDay(items).map((group) => (
      <section key={group.label} aria-label={group.label}>
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{group.label}</h2>
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {group.items.map((item) => (
            <ActivityRow key={`${item.kind}-${item.id}`} item={item} />
          ))}
        </ul>
      </section>
    ))}
  </div>
);

export default SavingsActivityList;
