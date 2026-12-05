import { AlertTriangle, CheckCircle2, Info, MessageCircle, OctagonAlert } from "lucide-react";

import { BUTTON } from "../../../components/ui/buttonStyles";
import { Panel } from "../../../components/ui/Panel";

const EXPERT_WHATSAPP = "2347088294012";

const TONES = {
  good: { icon: CheckCircle2, badge: "bg-emerald-50 text-emerald-700", label: "Good" },
  info: { icon: Info, badge: "bg-blue-50 text-blue-700", label: "Note" },
  warn: { icon: AlertTriangle, badge: "bg-amber-50 text-amber-700", label: "Watch" },
  bad: { icon: OctagonAlert, badge: "bg-red-50 text-red-700", label: "Act" },
};

const Highlights = ({ items, message }) => (
  <Panel title="What stands out" description="Simple checks on the figures you recorded. Not financial advice.">
    {items.length === 0 ? (
      <p className="mt-4 text-sm text-slate-500">Record a transaction in this period to see observations.</p>
    ) : (
      <ul className="mt-2 divide-y divide-slate-100">
        {items.map((item) => {
          const { icon: Icon, badge, label } = TONES[item.tone];

          return (
            <li key={item.title} className="flex gap-3 py-3.5">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${badge}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="sr-only">{label}:</span>
              </span>
              <div className="min-w-0">
                <h3 className="break-words text-sm font-bold text-slate-950">{item.title}</h3>
                <p className="mt-0.5 break-words text-sm leading-6 text-slate-600">{item.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>
    )}
    {items.length > 0 && message && (
      <div className="mt-auto border-t border-slate-100 pt-4">
        <a href={`https://wa.me/${EXPERT_WHATSAPP}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={BUTTON.secondary}>
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Ask an expert on WhatsApp
        </a>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Opens WhatsApp with this period&apos;s income, expenses and net filled in. You choose whether to send it.
        </p>
      </div>
    )}
  </Panel>
);

export default Highlights;
