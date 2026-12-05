import { Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import { LINK } from "./styles";

export const Logo = ({ dark = false }) => (
  <Link to="/" className={`flex min-h-10 items-center gap-2.5 ${LINK}`}>
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
      <Wallet className="h-5 w-5" aria-hidden="true" />
    </span>
    <span className={`text-lg font-extrabold tracking-tight ${dark ? "text-white" : "text-slate-950"}`}>SmartBudget</span>
  </Link>
);

// `split` puts the heading beside the content on wide screens.
export const Section = ({ id, eyebrow, title, intro, className = "bg-white", split = false, children }) => (
  <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-16 px-5 py-20 sm:px-8 sm:py-24 ${className}`}>
    <div className={`mx-auto max-w-6xl ${split ? "grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : ""}`}>
      <div className="max-w-2xl">
        <p className="text-sm font-bold text-blue-700">{eyebrow}</p>
        <h2 id={`${id}-title`} className="mt-2 text-balance text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">{title}</h2>
        {intro && <p className="mt-4 text-pretty text-base leading-7 text-slate-600">{intro}</p>}
      </div>
      <div className={split ? "min-w-0" : "mt-12"}>{children}</div>
    </div>
  </section>
);

// A plain window around a screenshot, so it reads as the product and not as art.
// phoneSrc swaps in a narrow capture, because a desktop screen is unreadable on a phone.
export const Screen = ({ src, alt, phoneSrc, eager = false }) => (
  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20">
    <div aria-hidden="true" className="flex gap-1.5 border-b border-slate-200 bg-slate-100 px-4 py-2.5">
      {[0, 1, 2].map((key) => <span key={key} className="h-2.5 w-2.5 rounded-full bg-slate-300" />)}
    </div>
    <picture>
      {phoneSrc && <source media="(max-width: 639px)" srcSet={phoneSrc} width="780" height="1560" />}
      <img src={src} alt={alt} width="1920" height="1200" loading={eager ? "eager" : "lazy"} className="block h-auto w-full" />
    </picture>
  </div>
);
