import { AlertCircle, RefreshCw, ShieldCheck } from "lucide-react";

import useEmergencyFund from "../../../../hooks/useEmergencyFund";
import EmergencyFundForm from "./EmergencyFundForm";
import EmergencyFundSummary from "./EmergencyFundSummary";

const Loading = () => (
  <div
    role="status"
    className="
      grid lg:grid-cols-5
      mt-6
      animate-pulse
      gap-6
    "
  >
    <span
      className="
        sr-only
      "
    >Loading your emergency fund</span>
    <div
      aria-hidden="true"
      className="
        h-96
        bg-slate-200
        rounded-3xl
        lg:col-span-3
      "
      /
    >
    <div
      aria-hidden="true"
      className="
        h-96
        bg-slate-200
        rounded-3xl
        lg:col-span-2
      "
      /
    >
  </div>
);

const LoadError = ({ message, onRetry }) => (
  <div
    role="alert"
    className="
      flex flex-wrap items-center
      mt-6 p-5
      bg-red-50
      border border-red-200 rounded-2xl
      gap-3
    "
  >
    <AlertCircle
      className="
        w-5 h-5
        text-red-600
        shrink-0
      "
      aria-hidden="true" /
    >
    <p
      className="
        flex-1
        min-w-0
        text-red-800 text-sm
      "
    >{message}</p>
    <button
      type="button"
      onClick={onRetry}
      className="
        inline-flex items-center
        px-3 py-2
        font-semibold text-red-700 text-sm
        bg-white hover:bg-red-100
        border border-red-200 rounded-lg
        gap-2
      "
    >
      <RefreshCw
        className="
          w-4 h-4
        "
        aria-hidden="true" /
      >
      Try again
    </button>
  </div>
);

const Introduction = () => (
  <section
    className="
      p-8
      text-center
      bg-white
      border border-slate-300 border-dashed rounded-3xl
    "
  >
    <div
      className="
        flex justify-center items-center
        w-16 h-16
        mx-auto
        text-blue-600
        bg-blue-50
        rounded-full
      "
    >
      <ShieldCheck
        className="
          w-7 h-7
        "
        aria-hidden="true" /
      >
    </div>
    <h2
      className="
        mt-5
        font-bold text-slate-950 text-xl
      "
    >Build your financial safety net</h2>
    <p
      className="
        max-w-md
        mx-auto mt-2
        text-slate-500 text-sm leading-6
      "
    >
      An emergency fund covers your essentials when income stops or a large bill arrives. Enter your
      monthly expenses to see your target and how far you have to go.
    </p>
  </section>
);

const EmergencyFundPage = () => {
  const { fund, loading, loadError, reload, save } = useEmergencyFund();

  const renderContent = () => {
    if (loading) return <Loading />;
    // Showing the empty form after a failed load could overwrite a saved plan.
    if (loadError) return <LoadError message={loadError} onRetry={reload} />;

    return (
      <div
        className="
          items-start grid lg:grid-cols-5
          mt-6
          gap-6
        "
      >
        <div
          className="
            lg:col-span-3
          "
        >{fund ? <EmergencyFundSummary fund={fund} /> : <Introduction />}</div>
        <div
          className="
            lg:col-span-2
          "
        >
          <EmergencyFundForm plan={fund?.plan ?? null} onSave={save} />
        </div>
      </div>
    );
  };

  return (
    <div
      className="
        min-h-full
        px-4 sm:px-6 lg:px-8 py-6
        bg-slate-50
      "
    >
      <div
        className="
          max-w-6xl
          mx-auto
        "
      >
        <header>
          <h1
            className="
              font-extrabold text-slate-950 text-2xl sm:text-3xl tracking-tight
            "
          >Emergency fund</h1>
          <p
            className="
              mt-1
              text-slate-500 text-sm
            "
          >
            A buffer for the unexpected, measured in months of essential expenses.
          </p>
        </header>
        {renderContent()}
      </div>
    </div>
  );
};

export default EmergencyFundPage;
