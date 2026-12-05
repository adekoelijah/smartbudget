import { useCallback } from "react";

import { createBudget, deleteBudget, getBudgets, updateBudget } from "../services/budgetService";
import { listTransactions } from "../services/transactionService";
import { normalizeTransactions } from "../utils/transactions";
import useDashboardSocket from "./useDashboardSocket";
import useLoaded from "./useLoaded";
import { useUser } from "./useUser";

const loadBudgets = () => getBudgets().then((items) => ({ items }));
const loadTransactions = () => listTransactions().then((list) => ({ items: normalizeTransactions(list) }));

const toSection = ({ data, loading, error }) => ({ data: data ?? undefined, loading, error });

const useBudgetBoard = () => {
  const { user } = useUser();
  const budgets = useLoaded(loadBudgets, "Your budgets could not be loaded.");
  const transactions = useLoaded(loadTransactions, "Expense details could not be loaded.");

  const reloadBudgets = budgets.reload;
  const reloadTransactions = transactions.reload;
  const reload = useCallback(() => {
    reloadBudgets();
    reloadTransactions();
  }, [reloadBudgets, reloadTransactions]);

  useDashboardSocket(user?._id ?? user?.id, reload);

  // Spending is worked out by the server, so every change is followed by a reload.
  const save = async (id, payload) => {
    await (id ? updateBudget(id, payload) : createBudget(payload));
    reload();
  };

  const remove = async (id) => {
    await deleteBudget(id);
    reload();
  };

  return {
    budgets: toSection(budgets),
    transactions: toSection(transactions),
    loading: budgets.loading || transactions.loading,
    reload,
    save,
    remove,
  };
};

export default useBudgetBoard;
