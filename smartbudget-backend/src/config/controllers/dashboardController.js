//import Transaction from "../models/transaction.js";
import Transaction from "../../models/Transaction.js";
import { getUserTimezone } from "../../services/budgetSpendingService.js";
import { subtractMoney, sumMoney } from "../../utils/money.js";
import { monthKey, previousMonthKey } from "../../utils/period.js";
import mongoose from "mongoose";




//import Transaction from "../models/Transaction.js";

/**
 * 📊 FINTECH METRICS ENGINE
 */
export const getDashboardMetrics = async (req, res) => {
  try {
    const userId = req.user._id;

    const transactions = await Transaction.find({ user: userId });

    const incomeTx = transactions.filter(t => t.type === "income");
    const expenseTx = transactions.filter(t => t.type === "expense");

    const income = sumMoney(incomeTx, (t) => t.amount);
    const expenses = sumMoney(expenseTx, (t) => t.amount);
    const balance = subtractMoney(income, expenses);

    const transactionCount = transactions.length;

    // month-over-month income growth, in the user's calendar
    const timezone = await getUserTimezone(userId);
    const currentMonth = monthKey(new Date(), timezone);
    const lastMonth = previousMonthKey(currentMonth);

    const incomeIn = (key) =>
      sumMoney(
        incomeTx.filter((t) => monthKey(t.date, timezone) === key),
        (t) => t.amount
      );

    const thisMonthIncome = incomeIn(currentMonth);
    const lastMonthIncome = incomeIn(lastMonth);

    const growth =
      lastMonthIncome === 0
        ? (thisMonthIncome > 0 ? 100 : 0)
        : ((thisMonthIncome - lastMonthIncome) / lastMonthIncome) * 100;

    const spendingRate =
      income === 0 ? 0 : (expenses / income) * 100;

    // ⚠ Risk engine
    const riskScore =
      spendingRate > 100
        ? 85
        : spendingRate > 70
        ? 55
        : 20;

    res.json({
      success: true,

      stats: {
        balance,
        income,
        expenses,
        transactions: transactionCount,
        growth: Number(growth.toFixed(2)),
        spendingRate: Number(spendingRate.toFixed(2)),
        riskScore,
      },
    });
  } catch (err) {
    console.error("DASHBOARD_METRICS_ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Failed to load dashboard metrics",
    });
  }
};


/**
 
 * =========================
 * 📊 GET DASHBOARD DATA
 * =========================
 * Supports:
 * - date range filtering
 * - income/expense aggregation
 * - summary stats
 */
export const getDashboardData = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // =========================
    // QUERY PARAMS
    // =========================
    const { range = "30d" } = req.query;

    let startDate = new Date();

    switch (range) {
      case "7d":
        startDate.setDate(startDate.getDate() - 7);
        break;
      case "14d":
        startDate.setDate(startDate.getDate() - 14);
        break;
      case "30d":
      default:
        startDate.setDate(startDate.getDate() - 30);
        break;
    }

    // =========================
    // FETCH TRANSACTIONS
    // =========================
    const transactions = await Transaction.find({
      user: new mongoose.Types.ObjectId(userId),
      createdAt: { $gte: startDate },
    }).sort({ createdAt: -1 });

    // =========================
    // COMPUTE FINANCIAL STATS
    // =========================
    let income = 0;
    let expenses = 0;

    transactions.forEach((tx) => {
      if (tx.type === "income") {
        income += tx.amount;
      } else {
        expenses += tx.amount;
      }
    });

    const balance = income - expenses;

    const stats = {
      balance,
      income,
      expenses,
      transactions: transactions.length,
    };

    // =========================
    // RESPONSE PAYLOAD
    // =========================
    res.status(200).json({
      success: true,
      data: {
        stats,
        transactions,
      },
    });
  } catch (error) {
    console.error("Dashboard Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load dashboard data",
    });
  }
};