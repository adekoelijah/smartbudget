import { ArrowRight, Play, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

import { FACTS } from "./content";
import { ICONS } from "./icons";
import { Screen } from "./parts";
import { CTA_STYLE } from "./styles";

// A faint ledger grid and a single glow: depth without decoration competing with the product.
const Backdrop = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0">
    <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)]" />
    <div className="absolute inset-x-0 -top-40 mx-auto h-96 max-w-4xl rounded-full bg-blue-600/25 blur-3xl" />
  </div>
);

const Hero = () => (
  <section aria-labelledby="hero-title" className="relative overflow-hidden bg-slate-950 px-5 pt-16 sm:px-8 sm:pt-24">
    <Backdrop />
    <div className="relative mx-auto max-w-6xl">
      <div className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-slate-200 sm:text-sm">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          Naira budgeting records. Not a bank.
        </p>
        <h1 id="hero-title" className="mt-6 text-balance text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          Know where your money goes, and what you keep.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
          Record income and spending, set budgets and follow your savings goals. SmartBudget keeps the records.
          Your money stays where it already is.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/signup" className={CTA_STYLE.primary}>
            Create free account
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a href="#tour" className={CTA_STYLE.onDark}>
            <Play className="h-4 w-4" aria-hidden="true" />
            Watch the short tour
          </a>
        </div>
        <p className="mt-4 text-sm text-slate-400">Free. No card and no bank login.</p>
      </div>

      <figure className="relative mx-auto mt-14 max-w-xs sm:max-w-5xl">
        <Screen src="/landing/dashboard.jpg" phoneSrc="/landing/dashboard-phone.jpg" alt="SmartBudget dashboard showing the recorded balance, income, expenses and cash flow" eager />
        <img
          src="/landing/goals-phone.jpg"
          alt="Savings goals on a phone"
          width="780"
          height="1560"
          className="absolute -bottom-6 -right-4 hidden w-36 rounded-[1.75rem] border-4 border-slate-900 shadow-2xl md:block lg:-right-10 lg:w-48"
        />
        <figcaption className="mt-10 text-center text-xs text-slate-400">Real screens from the app, filled with sample data.</figcaption>
      </figure>

      <ul aria-label="At a glance" className="mt-12 grid gap-px overflow-hidden border-t border-white/10 sm:grid-cols-2 lg:grid-cols-4">
        {FACTS.map(({ icon, title, text }) => {
          const Icon = ICONS[icon];

          return (
            <li key={title} className="flex gap-3 py-6 sm:pr-6">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-white">{title}</p>
                <p className="mt-1 text-sm leading-6 text-slate-400">{text}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);

export default Hero;
