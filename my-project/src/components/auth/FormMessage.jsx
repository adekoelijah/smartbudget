import { AlertCircle, CheckCircle2, Info } from "lucide-react";

const TONES = {
  error: { icon: AlertCircle, box: "border-red-200 bg-red-50 text-red-800" },
  info: { icon: Info, box: "border-blue-200 bg-blue-50 text-blue-900" },
  success: { icon: CheckCircle2, box: "border-emerald-200 bg-emerald-50 text-emerald-900" },
};

// Errors interrupt a screen reader; everything else waits its turn.
const FormMessage = ({ tone, children }) => {
  const { icon: Icon, box } = TONES[tone];

  return (
    <div role={tone === "error" ? "alert" : "status"} className={`mt-5 flex gap-3 rounded-xl border p-3.5 text-sm leading-6 ${box}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
};

export default FormMessage;
