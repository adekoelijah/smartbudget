


import { TrendingUp, TrendingDown, Wallet } from "lucide-react";

import { subtractMoney, sumMoney } from "../../../utils/money";

const ReportsChart = ({ transactions = [] }) => {
  const total = (type) =>
    sumMoney(
      transactions.filter((t) => t.type === type),
      (t) => t.amount
    );
  const income = total("income");
  const expense = total("expense");
  const net = subtractMoney(income, expense);

  return (
    <div className="w-full max-w-full overflow-hidden rounded-3xl border border-white/10 bg-[#0f172a] p-4 sm:p-6 shadow-xl">

      {/* HEADER */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h3 className="text-sm font-semibold text-white">
          Spending Overview
        </h3>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Wallet size={14} />
          Live Report
        </div>
      </div>

      {/* SUMMARY CARDS (FIXED RESPONSIVE GRID) */}
      <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-3 mb-6">

        <div className="min-w-0 rounded-2xl bg-white/5 p-4">
          <p className="text-xs text-slate-400">Income</p>
          <h4 className="mt-1 text-green-400 font-bold text-sm sm:text-base break-words">
            ₦{income.toLocaleString()}
          </h4>
        </div>

        <div className="min-w-0 rounded-2xl bg-white/5 p-4">
          <p className="text-xs text-slate-400">Expenses</p>
          <h4 className="mt-1 text-red-400 font-bold text-sm sm:text-base break-words">
            ₦{expense.toLocaleString()}
          </h4>
        </div>

        <div className="min-w-0 rounded-2xl bg-white/5 p-4">
          <p className="text-xs text-slate-400">Net</p>
          <h4
            className={`mt-1 font-bold text-sm sm:text-base break-words ${
              net >= 0 ? "text-emerald-400" : "text-red-400"
            }`}
          >
            ₦{net.toLocaleString()}
          </h4>
        </div>

      </div>

      {/* TRANSACTIONS LIST (FIXED MOBILE FLEX WRAP) */}
      <div className="space-y-3">

        {transactions.slice(0, 6).map((t) => (
          <div
            key={t._id}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl bg-white/5 px-3 sm:px-4 py-3 min-w-0"
          >

            {/* LEFT */}
            <div className="min-w-0">
              <p className="text-sm text-white truncate">
                {t.title}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {t.category}
              </p>
            </div>

            {/* RIGHT */}
            <div className="flex items-center justify-between sm:justify-end gap-2">

              {t.type === "income" ? (
                <TrendingUp size={14} className="text-green-400 shrink-0" />
              ) : (
                <TrendingDown size={14} className="text-red-400 shrink-0" />
              )}

              <span
                className={`text-sm font-semibold whitespace-nowrap ${
                  t.type === "income"
                    ? "text-green-400"
                    : "text-red-400"
                }`}
              >
                ₦{Number(t.amount).toLocaleString()}
              </span>

            </div>

          </div>
        ))}

      </div>

    </div>
  );
};

export default ReportsChart;