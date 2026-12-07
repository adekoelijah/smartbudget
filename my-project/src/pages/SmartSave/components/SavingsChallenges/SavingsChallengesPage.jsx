import { AlertCircle, Info, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import useSavingsChallenges from "../../../../hooks/useSavingsChallenges";
import useSavingsGoals from "../../../../hooks/useSavingsGoals";
import EntryDialog from "../SavingsGoals/EntryDialog";
import { makeMoney } from "../SavingsGoals/goalView";
import { getMoneyActions } from "../SavingsGoals/ledgerForm";
import ChallengeDetailsModal from "./ChallengeDetailsModal";
import ChallengeEmptyState, { NEW_CHALLENGE_PATH } from "./ChallengeEmptyState";
import SavingsChallengeCard from "./SavingsChallengeCard";
import { TABS, filterByTab, summarize } from "./challengeView";

const money = makeMoney("NGN");

const Tile = ({ label, value, note }) => (
  <div className="min-w-0 rounded-2xl bg-white/5 p-4">
    <dt className="text-xs font-medium text-slate-400">{label}</dt>
    <dd className="mt-1 break-words text-xl font-bold tracking-tight text-white sm:text-2xl">{value}</dd>
    {note && <dd className="mt-1 text-xs leading-5 text-slate-400">{note}</dd>}
  </div>
);

const Summary = ({ challenges }) => {
  const totals = summarize(challenges);

  return (
    <section aria-label="Challenge summary" className="mt-6 rounded-3xl bg-slate-950 p-5 sm:p-6">
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile
          label="Active challenges"
          value={totals.active}
          note={totals.active === 0 ? "Start one to push a goal forward" : totals.behind > 0 ? `${totals.behind} behind schedule` : "All on schedule"}
        />
        <Tile label="Due now" value={money(totals.dueNow)} note={totals.dueNow > 0 ? "to be on schedule today" : "You are up to date"} />
        <Tile label="Saved in running challenges" value={money(totals.saved)} note={`of ${money(totals.target)}`} />
        <Tile label="Completed" value={totals.completed} note="challenges finished" />
      </dl>
      {totals.otherCurrencies > 0 && <p className="mt-3 text-xs text-slate-400">Challenges in other currencies are not included in these totals.</p>}
    </section>
  );
};

const Loading = () => (
  <div role="status" className="mt-6 grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-3">
    <span className="sr-only">Loading your challenges</span>
    {[0, 1, 2].map((card) => (
      <div key={card} aria-hidden="true" className="h-72 rounded-3xl bg-slate-200" />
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
          selected === id ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
        }`}
      >
        {label} <span className="opacity-60">{filterByTab(challenges, id).length}</span>
      </button>
    ))}
  </div>
);

const SavingsChallengesPage = () => {
  const { challenges, loading, loadError, busyId, reload, act } = useSavingsChallenges();
  const goalsState = useSavingsGoals();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(null);
  const [notice, setNotice] = useState(location.state?.notice ?? "");

  const tab = TABS.some(({ id }) => id === params.get("view")) ? params.get("view") : "all";
  const showTab = (id) => setParams({ view: id });

  const items = challenges ?? [];
  const visible = filterByTab(items, tab);
  // Looked up by id so the dialogs always show the latest copy.
  const open = items.find(({ _id }) => _id === openId);
  const goalOf = (challenge) => goalsState.goals?.find(({ id }) => id === String(challenge.savingGoal));
  const addingGoal = adding && goalsState.goals?.find(({ id }) => id === adding.goalId);

  const handleCardAction = (challenge, action) => {
    setNotice("");
    act(challenge._id, action).catch((error) => setNotice(error.message));
  };

  const repeat = (challenge) => navigate(`${NEW_CHALLENGE_PATH}?repeat=${challenge._id}`);

  const renderContent = () => {
    if (!challenges) return loading ? <Loading /> : <Alert message={loadError} action="Try again" onAction={reload} />;

    return (
      <>
        {loadError && <Alert message={`This list may be out of date. ${loadError}`} action="Try again" onAction={reload} />}
        {goalsState.loadError && <Alert message={`Your goals could not be loaded, so you cannot add savings right now. ${goalsState.loadError}`} action="Try again" onAction={goalsState.reload} />}
        {items.length > 0 && (
          <>
            <Summary challenges={items} />
            <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-500">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>A challenge counts the money you add to its goal while the challenge is running. SmartBudget does not move money for you.</span>
            </p>
            <Tabs challenges={items} selected={tab} onSelect={showTab} />
          </>
        )}

        {visible.length > 0 ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-4">
            {visible.map((challenge) => {
              const goal = goalOf(challenge);

              return (
                <SavingsChallengeCard
                  key={challenge._id}
                  challenge={challenge}
                  goal={goal}
                  canAdd={Boolean(goal && getMoneyActions(goal).canDeposit)}
                  busy={busyId === challenge._id}
                  onOpen={() => setOpenId(challenge._id)}
                  onAction={handleCardAction}
                  onAdd={() => setAdding({ goalId: goal.id })}
                  onRepeat={repeat}
                />
              );
            })}
          </ul>
        ) : (
          <div className={items.length === 0 ? "mt-6" : undefined}>
            <ChallengeEmptyState hasChallenges={items.length > 0} onShowAll={() => showTab("all")} />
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
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Savings challenges</h1>
            <p className="mt-1 text-sm text-slate-500">Short sprints that push a goal forward, with a clear amount to save each period.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                reload();
                goalsState.reload();
              }}
              disabled={loading}
              aria-label="Refresh challenges"
              title="Refresh"
              className={BUTTON.secondary}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            </button>
            <Link to={NEW_CHALLENGE_PATH} className={BUTTON.primary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New challenge
            </Link>
          </div>
        </header>

        {notice && <Alert message={notice} action="Dismiss" onAction={() => setNotice("")} />}
        {renderContent()}
      </div>

      {open && (
        <ChallengeDetailsModal
          key={open._id}
          challenge={open}
          goal={goalOf(open)}
          busy={busyId === open._id}
          onClose={() => setOpenId(null)}
          onAction={(challenge, action) => act(challenge._id, action)}
          onRepeat={repeat}
        />
      )}
      {addingGoal && (
        <EntryDialog
          type="deposit"
          goal={addingGoal}
          onClose={() => setAdding(null)}
          // The goal and its challenges both change, so both are reloaded.
          onSubmit={(entry, key) => goalsState.record(addingGoal.id, entry, key).then(reload)}
        />
      )}
    </div>
  );
};

export default SavingsChallengesPage;
