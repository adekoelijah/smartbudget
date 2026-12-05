import { AlertTriangle } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";

import { Logo } from "../../components/landing/parts";
import { LINK } from "../../components/landing/styles";
import { isDraft, LAST_UPDATED } from "./legalContent";

const NAV = `inline-flex min-h-10 items-center px-2 text-sm font-semibold text-slate-600 hover:text-slate-950 ${LINK}`;

const Links = () => (
  <nav aria-label="Legal and account" className="flex flex-wrap items-center gap-x-2">
    <Link to="/privacy" className={NAV}>Privacy</Link>
    <Link to="/terms" className={NAV}>Terms</Link>
    <Link to="/login" className={NAV}>Sign in</Link>
  </nav>
);

const LegalPage = ({ document: { title, summary, sections } }) => {
  // Arriving from a footer link would otherwise keep the old scroll position. A link to a section goes there.
  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-3 sm:px-8">
          <Logo />
          <Links />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">{summary}</p>
        <p className="mt-2 text-sm text-slate-500">Last updated {LAST_UPDATED}</p>

        {isDraft() && (
          <p className="mt-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span><strong>Draft.</strong> This text has not been reviewed by a lawyer, and the operator and contact details are not yet published.</span>
          </p>
        )}

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="On this page" className="rounded-3xl border border-slate-200 bg-white p-4 lg:sticky lg:top-6">
            <ol className="list-decimal pl-5 text-sm text-slate-500">
              {sections.map(({ id, title: heading }) => (
                <li key={id}>
                  <a href={`#${id}`} className={`flex min-h-10 items-center font-semibold text-slate-700 hover:text-blue-700 ${LINK}`}>{heading}</a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="space-y-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
            {sections.map(({ id, title: heading, paragraphs = [], list }, index) => (
              <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6">
                <h2 id={`${id}-title`} className="text-lg font-extrabold text-slate-950">{index + 1}. {heading}</h2>
                {list && (
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-700">
                    {list.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                )}
                {paragraphs.map((text) => <p key={text} className="mt-3 text-sm leading-7 text-slate-700">{text}</p>)}
              </section>
            ))}
          </article>
        </div>
      </main>

      <footer className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-6 text-xs text-slate-500 sm:px-8">
        <p>© {new Date().getFullYear()} SmartBudget</p>
        <Link to="/" className={NAV}>Back to home</Link>
      </footer>
    </div>
  );
};

export default LegalPage;
