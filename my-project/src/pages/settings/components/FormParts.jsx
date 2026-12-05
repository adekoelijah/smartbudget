import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useId } from "react";

import { BUTTON } from "../../../components/ui/buttonStyles";

export const INPUT =
  "mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-500 aria-[invalid=true]:border-red-400";

export const Card = ({ title, description, children }) => {
  const id = useId();

  return (
    <section aria-labelledby={id} className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 id={id} className="text-lg font-bold text-slate-950">{title}</h2>
      {description && <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
};

export const Field = ({ label, error, hint, ...input }) => {
  const id = useId();

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-sm font-semibold text-slate-800">{label}</label>
      <input id={id} className={INPUT} aria-invalid={Boolean(error)} aria-describedby={error || hint ? `${id}-note` : undefined} {...input} />
      {(error || hint) && <p id={`${id}-note`} className={`mt-1 text-xs leading-5 ${error ? "text-red-600" : "text-slate-500"}`}>{error || hint}</p>}
    </div>
  );
};

export const Message = ({ error, success, onRetry }) => {
  if (!error && !success) return null;
  const Icon = error ? AlertCircle : CheckCircle2;

  return (
    <div role={error ? "alert" : "status"} className={`mt-4 flex flex-wrap items-center gap-3 rounded-2xl p-3.5 ${error ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 break-words text-sm">{error || success}</p>
      {onRetry && <button type="button" onClick={onRetry} className={BUTTON.secondary}>Try again</button>}
    </div>
  );
};
