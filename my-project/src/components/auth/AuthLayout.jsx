import { BellRing, KeyRound, Landmark, MonitorSmartphone } from "lucide-react";
import { Link } from "react-router-dom";

import { Logo } from "../landing/parts";
import { LINK } from "../landing/styles";

const FOOT = `inline-flex min-h-10 items-center font-semibold text-slate-600 hover:text-slate-950 ${LINK}`;

// Only protections the app really has.
const ASSURANCES = [
  { icon: KeyRound, title: "Passwords are never stored as text", text: "They are hashed before they are saved." },
  { icon: BellRing, title: "New devices raise an alert", text: "A sign-in from an unfamiliar device is added to your notifications." },
  { icon: MonitorSmartphone, title: "You control your sessions", text: "See where you are signed in and sign devices out." },
  { icon: Landmark, title: "Not connected to your bank", text: "SmartBudget keeps records. It cannot move your money." },
];

// Two columns on wide screens: what protects the account, and the form.
const AuthLayout = ({ title, description, footer, children }) => (
  <div className="grid min-h-dvh bg-slate-50 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
    <aside aria-label="How your account is protected" className="hidden flex-col justify-between gap-10 bg-slate-950 p-10 lg:flex xl:p-14">
      <Logo dark />
      <div className="max-w-md">
        <p className="text-balance text-3xl font-extrabold tracking-tight text-white xl:text-4xl">Your financial records, kept private.</p>
        <ul className="mt-10 space-y-6">
          {ASSURANCES.map(({ icon: Icon, title: name, text }) => (
            <li key={name} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-blue-400">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">{name}</p>
                <p className="mt-1 text-sm leading-6 text-slate-400">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-slate-400">SmartBudget is not a bank and never asks for your bank PIN or password.</p>
    </aside>

    <div className="flex flex-col px-5 py-6 sm:px-8">
      <header className="lg:hidden">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
          {children}
        </div>
        {footer}
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <p>© {new Date().getFullYear()} SmartBudget</p>
        <nav aria-label="Legal and home" className="flex flex-wrap gap-x-4">
          <Link to="/privacy" className={FOOT}>Privacy</Link>
          <Link to="/terms" className={FOOT}>Terms</Link>
          <Link to="/" className={FOOT}>Back to home</Link>
        </nav>
      </footer>
    </div>
  </div>
);

export default AuthLayout;
