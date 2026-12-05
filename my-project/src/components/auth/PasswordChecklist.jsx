import { Check, Circle } from "lucide-react";

import { PASSWORD_RULES } from "../../utils/passwordRules";

// Shows each requirement as it is met, with an icon and spoken text as well as colour.
const PasswordChecklist = ({ value }) => (
  <ul aria-label="Password requirements" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-1.5">
    {PASSWORD_RULES.map((rule) => {
      const met = rule.test(value);
      const Icon = met ? Check : Circle;

      return (
        <li key={rule.label} className={`flex items-center gap-2 text-xs ${met ? "text-emerald-700" : "text-slate-500"}`}>
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {rule.label}
          <span className="sr-only">{met ? " (met)" : " (not yet met)"}</span>
        </li>
      );
    })}
  </ul>
);

export default PasswordChecklist;
