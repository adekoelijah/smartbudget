// backend/config/controllers/exportController.js


import Transaction from "../../models/Transaction.js";
import { csvRow } from "../../utils/csv.js";
import { fromMinor, subtractMoney } from "../../utils/money.js";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

/* =========================================
   HELPERS
========================================= */

const getUserRole = (req) => req.user?.role || "user";

const getExportLimit = (role) => {
  if (role === "admin") return 100000;
  return 5000; // normal user limit
};

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const parseDate = (value, name) => {
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    const error = new Error(`${name} must be a valid date`);
    error.statusCode = 400;
    throw error;
  }
  return date;
};

const buildQuery = (req) => {
  const query = { user: req.user._id };
  const { type, category, startDate, endDate } = req.query;

  // optional filters
  if (type) query.type = String(type);
  if (category) query.category = String(category);

  if (startDate || endDate) {
    query.date = {};

    if (startDate) query.date.$gte = parseDate(startDate, "startDate");

    if (endDate) {
      const end = parseDate(endDate, "endDate");
      // A date without a time includes the whole day.
      if (DATE_ONLY.test(String(endDate))) query.date.$lt = new Date(end.getTime() + DAY_MS);
      else query.date.$lte = end;
    }
  }

  return query;
};

// Totals cover every matching transaction, not only the exported rows.
const calculateSummary = async (query) => {
  const groups = await Transaction.aggregate([
    { $match: query },
    {
      $group: {
        _id: "$type",
        minor: { $sum: { $round: [{ $multiply: ["$amount", 100] }, 0] } },
        count: { $sum: 1 },
      },
    },
  ]);

  const totalFor = (type) => fromMinor(groups.find((g) => g._id === type)?.minor || 0);
  const income = totalFor("income");
  const expenses = totalFor("expense");

  return {
    income,
    expenses,
    balance: subtractMoney(income, expenses),
    total: groups.reduce((count, g) => count + g.count, 0),
  };
};

const formatNaira = (amount) =>
  // The built-in PDF fonts have no naira sign.
  `NGN ${Number(amount).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDay = (value) => new Date(value).toISOString().split("T")[0];

const sendExportError = (res, error, label) => {
  console.error(`${label} Export Error:`, error);
  if (res.headersSent) return res.destroy(error);
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : `${label} export failed`,
  });
};

/* =========================================
   CSV STREAM EXPORT
   GET /api/export/csv-stream
========================================= */

export const exportCSVStream = async (req, res) => {
  try {
    const role = getUserRole(req);
    const limit = getExportLimit(role);

    const query = buildQuery(req);

    // Count before writing: headers cannot change once the stream starts.
    const matching = await Transaction.countDocuments(query);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=transactions-${Date.now()}.csv`
    );

    if (matching > limit) res.setHeader("X-Export-Truncated", "true");

    res.write("Title,Type,Category,Amount,Date,Note\n");

    const cursor = Transaction.find(query)
      .sort({ date: -1 })
      .limit(limit)
      .cursor();

    for await (const tx of cursor) {
      const row = csvRow([
        tx.title,
        tx.type,
        tx.category,
        tx.amount,
        formatDay(tx.date),
        tx.note,
      ]);

      res.write(row + "\n");
    }

    res.end();
  } catch (error) {
    sendExportError(res, error, "CSV");
  }
};

/* =========================================
   XLSX EXPORT
   GET /api/export/xlsx
========================================= */

export const exportXLSX = async (req, res) => {
  try {
    const role = getUserRole(req);
    const limit = getExportLimit(role);

    const query = buildQuery(req);

    const rows = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const workbook = new ExcelJS.Workbook();

    /* ======================
       SHEET 1 - SUMMARY
    ====================== */
    const summarySheet = workbook.addWorksheet("Summary");

    const summary = await calculateSummary(query);

    summarySheet.columns = [
      { header: "Metric", key: "metric", width: 25 },
      { header: "Value", key: "value", width: 20 },
    ];

    if (summary.total > rows.length) {
      res.setHeader("X-Export-Truncated", "true");
    }

    summarySheet.addRows([
      { metric: "Total Transactions", value: summary.total },
      { metric: "Total Income", value: summary.income },
      { metric: "Total Expenses", value: summary.expenses },
      { metric: "Net Balance", value: summary.balance },
    ]);

    /* ======================
       SHEET 2 - Income
    ====================== */
    const incomeSheet = workbook.addWorksheet("Income");

    incomeSheet.columns = [
      { header: "Title", key: "title", width: 25 },
      { header: "Category", key: "category", width: 20 },
      { header: "Amount", key: "amount", width: 15 },
      { header: "Date", key: "date", width: 18 },
    ];

    rows
      .filter((item) => item.type === "income")
      .forEach((item) => {
        incomeSheet.addRow({
          title: item.title,
          category: item.category,
          amount: item.amount,
          date: formatDay(item.date),
        });
      });

    /* ======================
       SHEET 3 - Expenses
    ====================== */
    const expenseSheet = workbook.addWorksheet("Expenses");

    expenseSheet.columns = [
      { header: "Title", key: "title", width: 25 },
      { header: "Category", key: "category", width: 20 },
      { header: "Amount", key: "amount", width: 15 },
      { header: "Date", key: "date", width: 18 },
    ];

    rows
      .filter((item) => item.type === "expense")
      .forEach((item) => {
        expenseSheet.addRow({
          title: item.title,
          category: item.category,
          amount: item.amount,
          date: formatDay(item.date),
        });
      });

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=smartbudget-${Date.now()}.xlsx`
    );

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    sendExportError(res, error, "XLSX");
  }
};

/* =========================================
   PDF EXPORT
   GET /api/export/pdf
========================================= */

export const exportPDF = async (req, res) => {
  try {
    const role = getUserRole(req);
    const limit = getExportLimit(role);

    const query = buildQuery(req);

    const rows = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const summary = await calculateSummary(query);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=financial-report-${Date.now()}.pdf`
    );

    const doc = new PDFDocument({
      margin: 40,
      size: "A4",
    });

    doc.pipe(res);

    /* HEADER */
    doc.fontSize(22).text("SmartBudget Financial Report", {
      align: "center",
    });

    doc.moveDown();

    doc.fontSize(11).text(`Generated: ${new Date().toLocaleString()}`);

    doc.moveDown();

    /* SUMMARY */
    doc.fontSize(16).text("Summary");

    doc.moveDown(0.5);

    doc.fontSize(11).text(`Total Transactions: ${summary.total}`);
    doc.text(`Total Income: ${formatNaira(summary.income)}`);
    doc.text(`Total Expenses: ${formatNaira(summary.expenses)}`);
    doc.text(`Net Balance: ${formatNaira(summary.balance)}`);

    if (summary.total > rows.length) {
      doc.text(`Listing the latest ${rows.length} transactions; totals include all ${summary.total}.`);
    }

    doc.moveDown();

    /* INSIGHTS */
    doc.fontSize(16).text("AI Insights");

    doc.moveDown(0.5);

    if (summary.balance > 0) {
      doc.fontSize(11).text(
        "Excellent cash flow trend. You are operating with positive balance."
      );
    } else {
      doc.fontSize(11).text(
        "Warning: Expenses currently exceed income. Reduce spend or increase income."
      );
    }

    if (summary.expenses > summary.income * 0.7) {
      doc.text(
        "High expense ratio detected. Consider reviewing subscriptions and recurring spend."
      );
    }

    doc.moveDown();

    /* RECENT TRANSACTIONS */
    doc.fontSize(16).text("Recent Transactions");
    doc.moveDown(0.5);

    rows.slice(0, 15).forEach((tx) => {
      doc
        .fontSize(10)
        .text(
          `${tx.title} | ${tx.type} | ${formatNaira(tx.amount)} | ${formatDay(tx.date)}`
        );
    });

    doc.end();
  } catch (error) {
    sendExportError(res, error, "PDF");
  }
};