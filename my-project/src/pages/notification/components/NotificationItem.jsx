import { ArrowRight, ArrowLeftRight, Bell, Check, FileText, PieChart, PiggyBank, ShieldAlert, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";

import { destination, timeAgo } from "../notificationView";

const KINDS = {
  transaction: { icon: ArrowLeftRight, label: "Transaction", badge: "bg-blue-50 text-blue-700" },
  budget: { icon: PieChart, label: "Budget", badge: "bg-amber-50 text-amber-800" },
  goal: { icon: PiggyBank, label: "Savings goal", badge: "bg-emerald-50 text-emerald-700" },
  security: { icon: ShieldAlert, label: "Security", badge: "bg-red-50 text-red-700" },
  report: { icon: FileText, label: "Report", badge: "bg-slate-100 text-slate-700" },
};
const OTHER = { icon: Bell, label: "Account", badge: "bg-slate-100 text-slate-700" };

const ACTION = "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50";

const NotificationItem = ({ item, busy, onOpen, onRead, onDelete }) => {
  const { icon: Icon, label, badge } = KINDS[item.type] ?? OTHER;
  const target = destination(item);
  const sent = new Date(item.createdAt);

  return (
    <li className={`flex gap-3 px-4 py-4 sm:px-5 ${item.unread ? "border-l-4 border-l-blue-600 bg-blue-50/40" : "border-l-4 border-l-transparent"}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${badge}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
          <span className="font-semibold">{label}</span>
          {!Number.isNaN(sent.getTime()) && <time dateTime={item.createdAt} title={sent.toLocaleString("en-NG")}>{timeAgo(item.createdAt)}</time>}
          {item.unread && <span className="rounded-full bg-blue-600 px-2 py-0.5 font-bold text-white">New</span>}
        </p>
        <h3 className={`mt-1 break-words text-sm text-slate-950 ${item.unread ? "font-bold" : "font-semibold"}`}>{item.title}</h3>
        <p className="mt-0.5 break-words text-sm leading-6 text-slate-600">{item.message}</p>
        <div className="-ml-2 mt-1 flex flex-wrap gap-x-2">
          {target && (
            <Link to={target.to} onClick={() => item.unread && onOpen(item)} className={`${ACTION} text-blue-700 hover:bg-blue-50`}>
              {target.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
          {item.unread && (
            <button type="button" onClick={() => onRead(item)} disabled={busy} className={`${ACTION} text-slate-600 hover:bg-slate-100`}>
              <Check className="h-4 w-4" aria-hidden="true" />
              Mark as read<span className="sr-only">: {item.message}</span>
            </button>
          )}
          <button type="button" onClick={() => onDelete(item)} disabled={busy} aria-label={`Delete: ${item.message}`} className={`${ACTION} text-red-700 hover:bg-red-50`}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
    </li>
  );
};

export default NotificationItem;
