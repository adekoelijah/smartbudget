import { Sparkles } from "lucide-react";

import { DISCLAIMER } from "./goalCoach";

// Rule-based advice from the goal engine's numbers. `advice` is { headline, tips }.
const CoachPanel = ({ title = "Savings coach", advice, label, children }) => (
  <aside aria-label={label ?? title} className="rounded-3xl bg-slate-950 p-6 text-slate-200">
    <h2 className="flex items-center gap-2 text-base font-bold text-white">
      <Sparkles className="h-4 w-4 text-blue-400" aria-hidden="true" />
      {title}
    </h2>

    <p className="mt-4 text-sm leading-6">{advice.headline}</p>

    {advice.tips.length > 0 && (
      <>
        <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-blue-300">Ways to improve it</h3>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-6 marker:text-slate-400">
          {advice.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ol>
      </>
    )}

    {children}
    <p className="mt-5 text-xs leading-5 text-slate-400">{DISCLAIMER}</p>
  </aside>
);

export default CoachPanel;
