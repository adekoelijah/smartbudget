import { ArrowRight, Check, Plus, X } from "lucide-react";
import { Link } from "react-router-dom";

import { FREE_PLAN, NAV_LINKS, QUESTIONS } from "./content";
import { Logo, Section } from "./parts";
import { CTA_STYLE, LINK } from "./styles";

const NOT_NEEDED = ["A bank login or account number", "A debit or credit card", "A subscription"];

export const Pricing = () => (
  <Section id="pricing" eyebrow="Pricing" title="Free to use" intro="There is no paid plan, and nothing on this site takes a payment." className="bg-slate-50">
    <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="p-6 sm:p-10">
        <p className="text-sm font-bold text-slate-500">Every account</p>
        <p className="mt-2 text-5xl font-extrabold tracking-tight text-slate-950">₦0</p>
        <ul className="mt-6 space-y-3">
          {FREE_PLAN.map((item) => (
            <li key={item} className="flex gap-3 text-sm leading-6 text-slate-600">
              <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
        <Link to="/signup" className={`${CTA_STYLE.primary} mt-8 w-full sm:w-auto`}>Create free account</Link>
      </div>
      <div className="border-t border-slate-200 bg-slate-950 p-6 sm:p-10 lg:border-l lg:border-t-0">
        <h3 className="text-base font-bold text-white">What we do not ask for</h3>
        <ul className="mt-4 space-y-3">
          {NOT_NEEDED.map((item) => (
            <li key={item} className="flex gap-3 text-sm leading-6 text-slate-300">
              <X className="mt-1 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-6 border-t border-white/10 pt-6 text-sm leading-6 text-slate-400">
          An email address you can confirm, or a Google account, is enough to start.
        </p>
      </div>
    </div>
  </Section>
);

export const Questions = () => (
  <Section id="faq" eyebrow="Questions" title="Before you trust us with your numbers" split>
    <div className="divide-y divide-slate-200 border-y border-slate-200">
      {QUESTIONS.map(({ question, answer }) => (
        <details key={question} className="group">
          <summary className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-bold text-slate-950 ${LINK}`}>
            {question}
            <Plus className="h-5 w-5 shrink-0 text-slate-500 transition group-open:rotate-45" aria-hidden="true" />
          </summary>
          <p className="pb-5 text-sm leading-7 text-slate-600">{answer}</p>
        </details>
      ))}
    </div>
  </Section>
);

export const CallToAction = () => (
  <section aria-labelledby="start-title" className="bg-slate-950 px-5 py-20 text-center sm:px-8">
    <h2 id="start-title" className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
      Start with this month&apos;s income and one expense.
    </h2>
    <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-300">That is enough to see what is left, and to set your first goal.</p>
    <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
      <Link to="/signup" className={CTA_STYLE.primary}>
        Create free account
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <Link to="/login" className={CTA_STYLE.onDark}>Log in</Link>
    </div>
  </section>
);

const FOOT = `flex min-h-10 items-center text-sm text-slate-400 hover:text-white ${LINK}`;

export const LandingFooter = () => (
  <footer className="border-t border-white/10 bg-slate-950 px-5 py-12 sm:px-8">
    <div className="mx-auto flex max-w-6xl flex-col gap-10 lg:flex-row lg:justify-between">
      <div className="max-w-sm">
        <Logo dark />
        <p className="mt-4 text-sm leading-6 text-slate-400">
          A budgeting and savings record keeper. SmartBudget is not a bank, and does not hold, invest or move money.
        </p>
      </div>
      <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12">
        <div>
          {NAV_LINKS.map(({ id, label }) => <a key={id} href={`#${id}`} className={FOOT}>{label}</a>)}
        </div>
        <div>
          <Link to="/signup" className={FOOT}>Create account</Link>
          <Link to="/login" className={FOOT}>Log in</Link>
          <Link to="/forgot-password" className={FOOT}>Reset password</Link>
          <Link to="/privacy" className={FOOT}>Privacy policy</Link>
          <Link to="/terms" className={FOOT}>Terms of use</Link>
        </div>
      </nav>
    </div>
    <p className="mx-auto mt-10 max-w-6xl border-t border-white/10 pt-6 text-xs text-slate-500">© {new Date().getFullYear()} SmartBudget</p>
  </footer>
);
