import { AlertCircle, Info, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import useSavingsChallenges from "../../../../hooks/useSavingsChallenges";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import ChallengeDetailsModal from "./ChallengeDetailsModal";
import ChallengeEmptyState from "./ChallengeEmptyState";
import CreateChallengeModal from "./CreateChallengeModal";
import SavingsChallengeCard from "./SavingsChallengeCard";
import { TABS, filterByTab, summarize } from "./challengeView";
import { BUTTON } from "../../../../components/ui/buttonStyles";

const money = (value) => formatSavingsCurrency(value, "NGN");

const Summary = ({ challenges }) => {
  const totals = summarize(challenges);

  return (
    <>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Active", totals.active],
          ["Completed", totals.completed],
          ["Saved in running challenges", `${money(totals.saved)} of ${money(totals.target)}`, "col-span-2"],
        ].map(([label, value, span = ""]) => (
          <div key={label} className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${span}`}>
            <dt className="text-xs font-medium text-slate-500">{label}</dt>
            <dd className="mt-1 break-words text-xl font-extrabold text-slate-950">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-500">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Saved amounts update when contributions are recorded, which is not available yet.
          {totals.otherCurrencies > 0 && " Challenges in other currencies are not included in the total."}
        </span>
      </p>
    </>
  );
};

const Loading = () => (
  <div role="status" className="mt-6 grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-3">
    <span className="sr-only">Loading your challenges</span>
    {[0, 1, 2].map((card) => (
      <div key={card} aria-hidden="true" className="h-56 rounded-3xl bg-slate-200" />
    ))}
  </div>
);

const Alert = ({ message, action, onAction }) => (
  <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
    <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
    <p className="min-w-0 flex-1 text-sm text-red-800">{message}</p>
    <button type="button" onClick={onAction} className={BUTTON.secondary}>
      {action}
    </button>
  </div>
);

const Tabs = ({ challenges, selected, onSelect }) => (
  <div role="group" aria-label="Filter challenges" className="my-6 flex flex-wrap gap-2">
    {TABS.map(({ id, label }) => (
      <button
        key={id}
        type="button"
        aria-pressed={selected === id}
        onClick={() => onSelect(id)}
        className={`min-h-10 rounded-full px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
          selected === id
            ? "bg-slate-950 text-white"
            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
        }`}
      >
        {label} <span className="opacity-60">{filterByTab(challenges, id).length}</span>
      </button>
    ))}
  </div>
);

const SavingsChallengesPage = () => {
  const { challenges, loading, loadError, busyId, reload, create, act } = useSavingsChallenges();
  const [params, setParams] = useSearchParams();
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [notice, setNotice] = useState("");

  const tab = TABS.some(({ id }) => id === params.get("view")) ? params.get("view") : "all";
  const showTab = (id) => setParams({ view: id });

  const items = challenges ?? [];
  const visible = filterByTab(items, tab);
  // Looked up by id so the dialog always shows the latest copy.
  const open = items.find(({ _id }) => _id === openId);

  const handleCreate = async (payload, options) => {
    const { startError } = await create(payload, options);
    setCreating(false);
    setNotice(startError);
    showTab("all");
  };

  const handleCardAction = (challenge, action) => {
    setNotice("");
    act(challenge._id, action).catch((error) => setNotice(error.message));
  };

  const renderContent = () => {
    if (!challenges) {
      return loading ? <Loading /> : <Alert message={loadError} action="Try again" onAction={reload} />;
    }

    return (
      <>
        {loadError && (
          <Alert message={`This list may be out of date. ${loadError}`} action="Try again" onAction={reload} />
        )}
        {items.length > 0 && (
          <>
            <Summary challenges={items} />
            <Tabs challenges={items} selected={tab} onSelect={showTab} />
          </>
        )}

        {visible.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((challenge) => (
              <SavingsChallengeCard
                key={challenge._id}
                challenge={challenge}
                busy={busyId === challenge._id}
                onOpen={() => setOpenId(challenge._id)}
                onAction={handleCardAction}
              />
            ))}
          </ul>
        ) : (
          <div className={items.length === 0 ? "mt-6" : undefined}>
            <ChallengeEmptyState
              hasChallenges={items.length > 0}
              onCreate={() => setCreating(true)}
              onShowAll={() => showTab("all")}
            />
          </div>
        )}
      </>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Savings challenges</h1>
            <p className="mt-1 text-sm text-slate-500">Short, focused targets that build the saving habit.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={reload}
              disabled={loading}
              aria-label="Refresh challenges"
              title="Refresh"
              className={BUTTON.secondary}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setCreating(true)} disabled={!challenges} className={BUTTON.primary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New challenge
            </button>
          </div>
        </header>

        {notice && <Alert message={notice} action="Dismiss" onAction={() => setNotice("")} />}
        {renderContent()}
      </div>

      {creating && <CreateChallengeModal onClose={() => setCreating(false)} onCreate={handleCreate} />}
      {open && (
        <ChallengeDetailsModal
          key={open._id}
          challenge={open}
          busy={busyId === open._id}
          onClose={() => setOpenId(null)}
          onAction={(challenge, action) => act(challenge._id, action)}
        />
      )}
    </div>
  );
};

export default SavingsChallengesPage;
