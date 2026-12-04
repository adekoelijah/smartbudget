


import { useEffect, useMemo, useState, useCallback } from "react";

import ReportsHeader from "./components/ReportsHeader";
import ReportsFilters from "./components/ReportsFilters";
import ReportsSummary from "./components/ReportsSummary";
import ReportsChart from "./components/ReportsChart";
import ReportsEmptyState from "./components/ReportsEmptyState";

import { getTransactions } from "../../services/transactionService";
import { getBudgets } from "../../services/budgetService";
import { computeFinancialInsights } from "../../utils/financeAI";

import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toCsv } from "../../utils/csv";
import { isInReportRange } from "../../utils/dates";
import { subtractMoney, sumMoney } from "../../utils/money";

const Reports = () => {
  /* ================= STATE ================= */
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(true);
  const [lastSync, setLastSync] = useState(null);
  const [range, setRange] = useState("month");

  /* ================= DATA FETCH ================= */
  const requestReportsData = useCallback(
    () =>
      Promise.all([getTransactions(), getBudgets()])
        .then(([tx, bd]) => {
          setTransactions(tx || []);
          setBudgets(bd || []);
          setLastSync(new Date());
        })
        .catch((err) => console.error("Reports fetch error:", err))
        .finally(() => {
          setLoading(false);
          setSyncing(false);
        }),
    []
  );

  const fetchReportsData = () => {
    setSyncing(true);
    return requestReportsData();
  };

  useEffect(() => {
    requestReportsData();
  }, [requestReportsData]);

  /* ================= FILTER ENGINE ================= */
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter((t) => isInReportRange(t.date, range, now));
  }, [transactions, range]);

  const aiInsights = useMemo(() => {
    return computeFinancialInsights(
      filteredTransactions,
      budgets
    );
  }, [filteredTransactions, budgets]);

  /* ================= METRICS ================= */
  const reportMetrics = useMemo(() => {
    const total = (type) =>
      sumMoney(
        filteredTransactions.filter((t) => t.type?.toLowerCase() === type),
        (t) => t.amount
      );
    const income = total("income");
    const expense = total("expense");
    const savings = subtractMoney(income, expense);
    const savingsRate = income ? (savings / income) * 100 : 0;

    return { income, expense, savings, savingsRate };
  }, [filteredTransactions]);

  /* ================= EXPORT HELPERS ================= */
  const handleExportCSV = () => {
    try {
      const headers = ["Title", "Amount", "Type", "Category", "Date"];

      const rows = filteredTransactions.map((t) => [
        t.title,
        t.amount,
        t.type,
        t.category,
        new Date(t.date).toLocaleDateString(),
      ]);

      const csv = toCsv([headers, ...rows]);

      const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;",
      });

      saveAs(blob, "smartbudget-report.csv");
    } catch (err) {
      console.error("CSV export error:", err);
    }
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();

      doc.setFontSize(16);
      doc.text("SmartBudget Report", 14, 20);

      const rows = filteredTransactions.map((t) => [
        t.title,
        `NGN ${t.amount}`,
        t.type,
        t.category,
        new Date(t.date).toLocaleDateString(),
      ]);

      autoTable(doc, {
        startY: 30,
        head: [["Title", "Amount", "Type", "Category", "Date"]],
        body: rows,
      });

      doc.save("smartbudget-report.pdf");
    } catch (err) {
      console.error("PDF export error:", err);
    }
  };

  /* ================= UI ================= */
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gray-50 px-4 py-6 sm:px-6 lg:px-8 space-y-6">

      {/* HEADER */}
      <ReportsHeader
        transactions={filteredTransactions}
        syncing={syncing}
        loading={loading}
        lastSync={lastSync}
        onRefresh={fetchReportsData}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {/* FILTERS */}
      <ReportsFilters range={range} setRange={setRange} />

      {/* SUMMARY */}
      <ReportsSummary
        metrics={reportMetrics}
        aiInsights={aiInsights}
      />

      {/* CONTENT */}
      <div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-gray-500">
            Loading financial reports...
          </div>
        ) : filteredTransactions.length === 0 ? (
          <ReportsEmptyState />
        ) : (
          <div className="space-y-6">

            <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
              <ReportsChart
                transactions={filteredTransactions}
                budgets={budgets}
                range={range}
              />
            </div>

          </div>
        )}

      </div>
    </div>
  );
};

export default Reports;