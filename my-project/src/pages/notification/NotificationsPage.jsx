import { BellOff, CheckCheck, ChevronLeft, ChevronRight, RefreshCw, Search, Settings, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { BUTTON } from "../../components/ui/buttonStyles";
import { SectionError } from "../../components/ui/Panel";
import useNotificationInbox from "../../hooks/useNotificationInbox";
import { localDateString } from "../../utils/dates";
import { withParam } from "../../utils/searchParams";
import { groupByDay } from "../transactions/transactionsView";
import ClearDialog from "./components/ClearDialog";
import NotificationItem from "./components/NotificationItem";
import { SEARCH_LIMIT, SHOWS, normalizeNotification, readFilters, toQuery } from "./notificationView";

const TYPING_PAUSE_MS = 300;
const DEFAULTS = { show: "all", page: "1" };

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse space-y-6">
    <span className="sr-only">Loading your notifications</span>
    <div aria-hidden="true" className="h-36 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="h-96 rounded-3xl bg-slate-200" />
  </div>
);

const Empty = ({ filters, onClear }) => {
  const filtered = Boolean(filters.query.trim()) || filters.show !== "all";
  const title = filters.query.trim() ? "Nothing matches your search" : filtered ? "You have read everything" : "No notifications yet";

  return (
    <div className="border-t border-slate-100 px-6 py-12 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
        <BellOff className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="mt-5 text-lg font-bold text-slate-950">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {filtered
          ? "Show all notifications to see the rest."
          : "With transaction notifications turned on, a message appears here when you record income or an expense."}
      </p>
      {filtered && <button type="button" onClick={onClear} className={`${BUTTON.secondary} mt-5`}>Show all</button>}
    </div>
  );
};

const Pager = ({ page, pages, total, onPage }) => (
  <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 sm:px-5">
    <p role="status" className="text-sm text-slate-500">Page {page} of {pages} · {total} in all</p>
    <div className="flex gap-2">
      <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} className={BUTTON.secondary}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Newer
      </button>
      <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} className={BUTTON.secondary}>
        Older
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  </nav>
);

const NotificationsPage = () => {
  // Filters and the page number live in the address bar, so reload and Back keep them.
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  // The server is asked once typing pauses, not on every key.
  const [searched, setSearched] = useState(filters.query);
  useEffect(() => {
    const timer = setTimeout(() => setSearched(filters.query), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [filters.query]);

  const inbox = useNotificationInbox(toQuery({ ...filters, query: searched }));
  const { section, loading, unreadCount, reload } = inbox;
  const [busy, setBusy] = useState("");
  const [failure, setFailure] = useState("");
  const [clearing, setClearing] = useState(false);

  const change = (key, value) =>
    setParams(
      (previous) => {
        const next = withParam(previous, key, value, DEFAULTS);
        // A new filter starts again from the first page.
        if (key !== "page") next.delete("page");
        return next;
      },
      { replace: true }
    );
  const showAll = () => setParams({}, { replace: true });

  const data = section.data;
  const items = data?.notifications.map(normalizeNotification) ?? [];
  const pages = data?.pagination.pages ?? 0;
  const total = data?.pagination.total ?? 0;
  // Deleting the last entry of the last page leaves the address pointing past the end.
  const pastEnd = Boolean(data) && !loading && items.length === 0 && total > 0;
  useEffect(() => {
    if (pastEnd) change("page", pages);
  });

  const act = async (key, action, message) => {
    setBusy(key);
    setFailure("");
    try {
      await action();
    } catch (error) {
      setFailure(error?.response?.data?.message || message);
    } finally {
      setBusy("");
    }
  };
  const read = (item) => act(item.id, () => inbox.markRead(item.id), "The notification could not be marked as read.");
  const remove = (item) => act(item.id, () => inbox.remove(item.id), "The notification could not be deleted.");
  const readAll = () => act("all", inbox.markAllRead, "Your notifications could not be marked as read.");

  const filtered = filters.show !== "all" || Boolean(filters.query.trim());

  const renderContent = () => {
    if (!data) return section.error ? null : <Loading />;

    return (
      <div className="mt-6 space-y-6">
        <section aria-label="Unread notifications" className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-slate-950 p-6 shadow-lg shadow-slate-950/10 sm:p-8">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-400">Unread</p>
            <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums text-white sm:text-5xl">{unreadCount.toLocaleString("en-NG")}</p>
            <p className="mt-2 text-sm text-slate-400">{unreadCount === 0 ? "You are up to date." : "Waiting for you to read."}</p>
          </div>
          <button type="button" onClick={readAll} disabled={unreadCount === 0 || busy === "all"} className={BUTTON.primary}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            {busy === "all" ? "Marking…" : "Mark all as read"}
          </button>
        </section>

        <section aria-labelledby="inbox-title" aria-busy={loading} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <h2 id="inbox-title" className="sr-only">Inbox</h2>
          <div className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
            <div role="group" aria-label="Show" className="flex gap-2">
              {SHOWS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={filters.show === option.value}
                  onClick={() => change("show", option.value)}
                  className={`min-h-10 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${filters.show === option.value ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"}`}
                >
                  {option.label}
                  {option.value === "unread" && ` (${unreadCount})`}
                </button>
              ))}
            </div>
            <div className="relative min-w-0 flex-1 basis-52">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search notifications"
                placeholder="Search notifications"
                maxLength={SEARCH_LIMIT}
                value={filters.query}
                onChange={(event) => change("q", event.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
              />
            </div>
          </div>

          {items.length === 0 ? (
            <Empty filters={filters} onClear={showAll} />
          ) : (
            <div className={loading ? "opacity-60" : ""}>
              {groupByDay(items, localDateString()).map((group) => (
                <section key={group.day || "none"} aria-label={group.label}>
                  <h3 className="border-y border-slate-100 bg-slate-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-slate-600 sm:px-5">{group.label}</h3>
                  <ul className="divide-y divide-slate-100">
                    {group.items.map((item) => (
                      <NotificationItem key={item.id} item={item} busy={busy === item.id} onOpen={read} onRead={read} onDelete={remove} />
                    ))}
                  </ul>
                </section>
              ))}
              <Pager page={data.pagination.page} pages={pages} total={total} onPage={(page) => change("page", page)} />
            </div>
          )}
        </section>

        {(total > 0 || filtered) && (
          <div className="flex justify-end">
            <button type="button" onClick={() => setClearing(true)} className={BUTTON.danger}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete all notifications
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Notifications</h1>
            <p className="mt-1 text-sm text-slate-500">Messages about your account and records.</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 *:flex-auto sm:w-auto">
            <Link to="/app/settings/preferences" className={BUTTON.secondary}>
              <Settings className="h-4 w-4" aria-hidden="true" />
              Settings<span className="sr-only"> for notifications</span>
            </Link>
            <button type="button" onClick={reload} disabled={loading} className={BUTTON.secondary}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </button>
          </div>
        </header>

        {failure && <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-3.5 text-sm text-red-800">{failure}</p>}
        <SectionError section={section} onRetry={reload} />
        {renderContent()}

        {clearing && <ClearDialog unread={unreadCount} onClear={inbox.clearAll} onClose={() => setClearing(false)} />}
      </div>
    </div>
  );
};

export default NotificationsPage;
