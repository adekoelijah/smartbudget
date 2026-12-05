import {
  ArrowLeftRight,
  Bell,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  PiggyBank,
  PlusCircle,
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";

import { useNotifications } from "../context/useNotifications";
import { useAuth } from "../hooks/useAuth";
import { useUser } from "../hooks/useUser";

const NAV = [
  { label: "Dashboard", to: "/app", icon: LayoutDashboard, end: true },
  { label: "Transactions", to: "/app/transactions", icon: ArrowLeftRight },
  { label: "Add transaction", to: "/app/add", icon: PlusCircle },
  { label: "Budgets", to: "/app/budgets", icon: PieChart },
  { label: "Smart Save", to: "/app/smart-save", icon: PiggyBank },
  { label: "Reports", to: "/app/reports", icon: FileText },
  { label: "Notifications", to: "/app/notifications", icon: Bell, unread: true },
  { label: "Settings", to: "/app/settings", icon: Settings },
];

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";

const countText = (count) => (count > 99 ? "99+" : count);

const Brand = () => (
  <Link to="/app" className={`flex min-h-10 items-center gap-3 rounded-xl ${FOCUS}`}>
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
      <Wallet className="h-5 w-5" aria-hidden="true" />
    </span>
    <span className="text-lg font-extrabold tracking-tight text-white">SmartBudget</span>
  </Link>
);

const SidebarContent = ({ unread, onNavigate, close }) => {
  const { logout } = useAuth();
  const { user } = useUser();
  const [leaving, setLeaving] = useState(false);
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Your account";

  return (
    <div className="flex h-full flex-col bg-slate-950">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <Brand />
        {close}
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {NAV.map(({ label, to, icon: Icon, end, unread: showsUnread }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${FOCUS} ${isActive ? "bg-white/10 text-white shadow-[inset_3px_0_0_0] shadow-blue-500" : "text-slate-400 hover:bg-white/5 hover:text-white"}`
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {showsUnread && unread > 0 && (
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">
                    {countText(unread)}
                    <span className="sr-only"> unread</span>
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-white" aria-hidden="true">
            {name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{name}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            logout();
          }}
          className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-50 ${FOCUS}`}
        >
          <LogOut className="h-5 w-5" aria-hidden="true" />
          {leaving ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </div>
  );
};

// A native modal dialog traps focus, closes on Escape and returns focus.
const Drawer = ({ unread, onClose }) => {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();

    // The permanent sidebar takes over on wide screens.
    const wide = window.matchMedia("(min-width: 64rem)");
    const leave = () => wide.matches && onClose();
    wide.addEventListener("change", leave);

    return () => {
      wide.removeEventListener("change", leave);
      dialog.close();
    };
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-label="Navigation menu"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => event.target === ref.current && onClose()}
      className="m-0 h-dvh max-h-none w-[min(18rem,85vw)] max-w-none bg-slate-950 p-0 backdrop:bg-slate-950/60"
    >
      <SidebarContent
        unread={unread}
        onNavigate={onClose}
        close={
          <button type="button" onClick={onClose} aria-label="Close menu" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 ${FOCUS}`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        }
      />
    </dialog>
  );
};

const closeNothing = () => {};

const AppLayout = () => {
  const { unreadCount = 0 } = useNotifications();
  const [open, setOpen] = useState(false);
  // Stable, so the drawer effect does not reopen it on every render.
  const close = useCallback(() => setOpen(false), []);

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:shadow-lg">
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 lg:block">
        <SidebarContent unread={unreadCount} onNavigate={closeNothing} />
      </aside>

      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 bg-slate-950 px-4 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-haspopup="dialog" className={`flex h-10 w-10 items-center justify-center rounded-xl text-white hover:bg-white/10 ${FOCUS}`}>
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>
        <Brand />
        <Link to="/app/notifications" aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"} className={`relative flex h-10 w-10 items-center justify-center rounded-xl text-white hover:bg-white/10 ${FOCUS}`}>
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-blue-600 px-1 text-center text-xs font-bold leading-5" aria-hidden="true">
              {countText(unreadCount)}
            </span>
          )}
        </Link>
      </header>

      {open && <Drawer unread={unreadCount} onClose={close} />}

      <main id="content" className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
