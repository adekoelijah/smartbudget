import { loadPdf, numberPages, pdfMoney } from "../../utils/pdf";
import { formatDay, formatSpan, recentTransactions } from "../dashboard/dashboardView";

const percent = (value) => (value === null ? "-" : `${Math.floor(value)}%`);

const categoryRows = (categories) =>
  categories.map((item) => [
    item.name,
    item.count,
    pdfMoney(item.amount),
    `${Math.round(item.share)}%`,
    item.previous === null ? "-" : pdfMoney(item.previous),
  ]);

// `budgets` is a budgetOverview, passed only for the current month.
export const downloadReport = async (filename, report, scope, budgets) => {
  const { pdf, table } = await loadPdf();
  const { summary, previous } = report;

  pdf.setFontSize(18);
  pdf.text("SmartBudget report", 14, 18);
  pdf.setFontSize(9);
  pdf.text(`${scope}. Generated ${new Date().toLocaleString("en-NG")}.`, 14, 25);

  if (previous) pdf.text(`Earlier period: ${formatSpan(report.range.previous)}.`, 14, 30);

  let y = previous ? 35 : 30;
  const section = (title, head, body, right) => {
    if (body.length === 0) return;
    if (y > 250) {
      pdf.addPage();
      y = 14;
    }
    pdf.setFontSize(12);
    pdf.text(title, 14, y + 6);
    y = table({ startY: y + 9, head: [head], body }, right) + 4;
  };

  const figures = [
    ["Income", (item) => pdfMoney(item.income)],
    ["Expenses", (item) => pdfMoney(item.expense)],
    ["Net", (item) => pdfMoney(item.net)],
    ["Share of income kept", (item) => percent(item.savingsRate)],
    ["Transactions", (item) => item.count],
  ];
  section(
    "Summary",
    ["Figure", "This period", "Earlier period"],
    figures.map(([label, read]) => [label, read(summary), previous ? read(previous) : "-"]),
    [1, 2]
  );

  const columns = ["Category", "Entries", "Amount", "Share", "Earlier period"];
  section("Expenses by category", columns, categoryRows(report.expenses), [1, 2, 3, 4]);
  section("Income by category", columns, categoryRows(report.income), [1, 2, 3, 4]);

  if (budgets) {
    section(
      "Budgets this month",
      ["Budget", "Limit", "Spent", "Left", "Status"],
      budgets.items.map((item) => [item.name, pdfMoney(item.limit), pdfMoney(item.spent), pdfMoney(item.remaining), item.label]),
      [1, 2, 3]
    );
  }

  section(
    "Transactions",
    ["Date", "Title", "Category", "Type", "Amount"],
    recentTransactions(report.list, report.list.length).map((item) => [
      formatDay(item.day),
      item.title,
      item.category,
      item.type,
      pdfMoney(item.amount),
    ]),
    [4]
  );

  numberPages(pdf);
  pdf.save(filename);
};
