import { AlertCircle, ArrowRight } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router-dom";

import { BUTTON } from "./buttonStyles";

const LINK = "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export const Panel = ({ title, description, link, children }) => {
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id={id} className="text-lg font-bold text-slate-950">{title}</h2>
        {link && (
          <Link to={link.to} className={`${LINK} inline-flex min-h-10 items-center gap-1 text-sm font-bold text-blue-700 hover:text-blue-800`}>
            {link.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
      {description && <p className="text-sm text-slate-500">{description}</p>}
      {children}
    </section>
  );
};

// `section` is a useLoaded result: with older data it warns, without it it blocks.
export const SectionError = ({ section, onRetry }) =>
  section.error ? (
    <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-red-50 p-3.5">
      <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm text-red-800">
        {section.data === undefined ? section.error : `This may be out of date. ${section.error}`}
      </p>
      <button type="button" onClick={onRetry} className={BUTTON.secondary}>Try again</button>
    </div>
  ) : null;
