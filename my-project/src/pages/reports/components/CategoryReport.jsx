import { Panel } from "../../../components/ui/Panel";
import { naira } from "../../../utils/naira";

const comparison = ({ previous, difference, change }) => {
  if (previous === null) return "";
  if (previous === 0) return "None in the earlier period";
  if (difference === 0) return "Same as the earlier period";
  const size = change === 0 || change === null ? naira(Math.abs(difference)) : `${Math.abs(change)}%`;
  return `${difference > 0 ? "Up" : "Down"} ${size} from ${naira(previous)}`;
};

const CategoryReport = ({ title, categories, empty, bar, linkFor }) => (
  <Panel title={title} description="By category, largest first.">
    {categories.length === 0 ? (
      <p className="mt-4 text-sm text-slate-500">{empty}</p>
    ) : (
      <ul className="mt-2 divide-y divide-slate-100">
        {categories.map((category) => (
          <li key={category.name} className="py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 className="min-w-0 break-words text-sm font-bold text-slate-950">{category.name}</h3>
              <p className="text-sm font-bold tabular-nums text-slate-950">{naira(category.amount)}</p>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                <div className={`h-full rounded-full ${bar}`} style={{ width: `${category.share}%` }} />
              </div>
              <span className="w-10 text-right text-xs tabular-nums text-slate-500">{Math.round(category.share)}%</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <p className="text-xs text-slate-500">{comparison(category)}</p>
              {linkFor(category)}
            </div>
          </li>
        ))}
      </ul>
    )}
  </Panel>
);

export default CategoryReport;
