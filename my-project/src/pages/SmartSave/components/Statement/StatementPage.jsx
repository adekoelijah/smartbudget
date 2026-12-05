import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import useLoaded from "../../../../hooks/useLoaded";
import { getEmergencyFund } from "../../../../services/emergencyFundService";
import { listGoals } from "../../../../services/savingsGoalService";
import { listTransactions } from "../../../../services/transactionService";
import { withParam } from "../../../../utils/searchParams";
import { normalizeTransactions } from "../../../../utils/transactions";
import CashFlow from "../../../dashboard/components/CashFlow";
import { localDay } from "../SavingsForecast/forecast";
import PasswordDialog from "./PasswordDialog";
import PlanRecommendation from "./PlanRecommendation";
import ReviewRows from "./ReviewRows";
import { CategoryPanel, ForecastPanel, RecurringPanel, SummaryBand } from "./SpendingSections";
import { advise } from "./statementAdvice";
import { analyseStatement } from "./statementAnalysis";
import { describeReading, includedRows, readShow, rowsToImport, toBuckets } from "./statementView";
import UploadPanel from "./UploadPanel";

const loadSavings = () => Promise.all([listGoals(), getEmergencyFund()]).then(([goals, emergencyFund]) => ({ goals, emergencyFund }));
const loadRecords = () => listTransactions().then((list) => normalizeTransactions(list).map(({ day, ...row }) => ({ ...row, date: day })));

const Alert = ({ message, onRetry }) => (
  <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
    <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
    <p className="min-w-0 flex-1 text-sm text-red-800">{message}</p>
    {onRetry && <button type="button" onClick={onRetry} className={BUTTON.secondary}>Try again</button>}
  </div>
);

const Loading = ({ label }) => (
  <div role="status" className="mt-6 animate-pulse">
    <span className="sr-only">{label}</span>
    <div aria-hidden="true" className="h-40 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="mt-4 h-72 rounded-3xl bg-slate-200" />
  </div>
);

// The analysis of any list of transactions, with the plan it suggests.
const Analysis = ({ rows, children }) => {
  const savings = useLoaded(loadSavings, "Unable to load your goals and emergency fund.");
  const [params, setParams] = useSearchParams();
  const [today] = useState(() => localDay(new Date()));
  const analysis = useMemo(() => analyseStatement(rows), [rows]);
  const advice = useMemo(() => advise(analysis), [analysis]);
  const context = savings.data && { ...savings.data, today };

  if (!analysis) {
    return (
      <>
        <p role="status" className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          There are no transactions to analyse.
        </p>
        {children}
      </>
    );
  }

  return (
    <>
      <SummaryBand analysis={analysis} />
      <div className="mt-4 grid gap-4">
        <PlanRecommendation advice={advice} context={context} pace={params.get("pace")} onPace={(id) => setParams(withParam(params, "pace", id), { replace: true })}>
          {savings.error && <Alert message={savings.data ? `Goals may be out of date. ${savings.error}` : savings.error} onRetry={savings.reload} />}
          {!savings.data && savings.loading && <p role="status" className="mt-3 text-sm text-slate-500">Loading your goals…</p>}
        </PlanRecommendation>
        <CashFlow buckets={toBuckets(analysis.months)} unit="month" truncated={analysis.months.length > 12} />
        {analysis.enough && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] items-start gap-4">
            <CategoryPanel categories={analysis.categories} />
            <ForecastPanel forecast={analysis.forecast} />
            <RecurringPanel recurring={analysis.recurring} />
          </div>
        )}
        {children}
      </div>
    </>
  );
};

const Records = () => {
  const records = useLoaded(loadRecords, "Unable to load your transactions.");

  if (!records.data) return records.error ? <Alert message={records.error} onRetry={records.reload} /> : <Loading label="Loading your transactions" />;

  return (
    <>
      {records.error && <Alert message={`These figures may be out of date. ${records.error}`} onRetry={records.reload} />}
      {records.data.length === 0 ? (
        <p role="status" className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          You have not recorded any transactions yet. Upload a statement, or <Link to="/app/transactions?add=expense" className="font-bold text-blue-700 underline">add one</Link>.
        </p>
      ) : (
        <Analysis rows={records.data} />
      )}
    </>
  );
};

const Uploaded = ({ session }) => {
  const { statement, busy, editRow, save } = session;
  const [params, setParams] = useSearchParams();
  const rows = useMemo(() => includedRows(statement.rows), [statement.rows]);
  const pending = rowsToImport(statement.rows).length;
  const reading = describeReading(statement);

  return (
    <>
      <section aria-label="Import" className="mt-6 flex flex-wrap items-center gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="min-w-0 flex-1 basis-60 text-sm leading-6 text-slate-600">
          <strong className="block break-all text-slate-950">{statement.name}</strong>
          {pending ? `${pending} transactions are not in your records yet. Importing also updates your budgets and reports.` : "Everything you kept is in your records."}
        </p>
        <button type="button" onClick={save} disabled={!pending || Boolean(busy)} className={BUTTON.primary}>
          {busy === "importing" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {busy === "importing" ? "Importing…" : pending ? `Import ${pending} to transactions` : "Nothing to import"}
        </button>
      </section>
      {reading && (
        <p className={`mt-3 flex items-start gap-2 rounded-2xl border p-4 text-sm leading-6 ${reading.tone === "good" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
          {reading.tone === "good" ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />}
          {reading.text}
        </p>
      )}
      {statement.skippedCount > 0 && (
        <details className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 text-sm text-amber-900">
          <summary className="min-h-10 cursor-pointer py-2.5 font-semibold">{statement.skippedCount === 1 ? "1 row could not be read and is" : `${statement.skippedCount} rows could not be read and are`} not included</summary>
          <ul className="list-disc pb-3 pl-5">
            {statement.skipped.map(({ line, title, reason }) => <li key={line} className="break-words">{title} (line {line}): {reason}</li>)}
          </ul>
        </details>
      )}
      <Analysis rows={rows}>
        <ReviewRows rows={statement.rows} show={readShow(params)} onShow={(id) => setParams(withParam(params, "show", id === "all" ? "" : id), { replace: true })} onEdit={editRow} disabled={Boolean(busy)} />
      </Analysis>
    </>
  );
};

const StatementPage = () => {
  const session = useOutletContext();
  const [params, setParams] = useSearchParams();
  const records = params.get("source") === "records";

  const startOver = () => {
    session.clear();
    setParams({});
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Statement analysis</h1>
            <p className="mt-1 text-sm text-slate-500">See your spending pattern and a saving plan that fits it.</p>
          </div>
          {(records || session.statement) && (
            <button type="button" onClick={startOver} disabled={Boolean(session.busy)} className={BUTTON.secondary}>Upload another statement</button>
          )}
        </header>

        {session.error && <Alert message={session.error} />}
        <p role="status" className={session.notice ? "mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm font-medium text-emerald-900" : "sr-only"}>
          {session.notice && (
            <>
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              {session.notice}
              <Link to="/app/transactions" className="font-bold underline">View transactions</Link>
            </>
          )}
        </p>

        {records ? (
          <Records />
        ) : session.statement ? (
          <Uploaded session={session} />
        ) : (
          <UploadPanel busy={session.busy === "reading"} onFile={(file) => session.upload(file)} onUseRecords={() => setParams({ source: "records" })} />
        )}

        {session.locked && !records && (
          <PasswordDialog
            name={session.locked.file.name}
            error={session.locked.error}
            busy={session.busy === "reading"}
            onSubmit={(password) => session.upload(session.locked.file, password)}
            onClose={session.clear}
          />
        )}
      </div>
    </div>
  );
};

export default StatementPage;
