import { NavLink, Outlet } from "react-router-dom";

const TABS = Object.freeze([
  { to: "/app/settings/profile", label: "Profile" },
  { to: "/app/settings/security", label: "Security" },
  { to: "/app/settings/preferences", label: "Preferences" },
]);

const Settings = () => (
  <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-3xl">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Your details, sign-in and how the app works for you.</p>
      </header>

      <nav aria-label="Settings sections" className="my-6 flex flex-wrap gap-2">
        {TABS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isActive ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  </div>
);

export default Settings;
