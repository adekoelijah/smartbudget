import { AlertTriangle, CheckCircle2, Clock3, PauseCircle, TrendingUp } from "lucide-react";

export const STATUS_META = Object.freeze({
  complete: { label: "Reached", icon: CheckCircle2, badge: "bg-emerald-50 text-emerald-700" },
  on_track: { label: "On track", icon: TrendingUp, badge: "bg-emerald-50 text-emerald-700" },
  behind: { label: "Behind", icon: Clock3, badge: "bg-amber-50 text-amber-800" },
  overdue: { label: "Date passed", icon: AlertTriangle, badge: "bg-red-50 text-red-700" },
  no_pace: { label: "No amount", icon: PauseCircle, badge: "bg-slate-100 text-slate-600" },
});
