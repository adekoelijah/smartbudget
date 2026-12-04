import { STATUS_META } from "./status";

const StatusBadge = ({ status }) => {
  const { label, icon: Icon, badge } = STATUS_META[status];

  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${badge}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  );
};

export default StatusBadge;
