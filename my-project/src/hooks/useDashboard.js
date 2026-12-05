import { useCallback, useSyncExternalStore } from "react";

import { getBudgets } from "../services/budgetService";
import { listTransactions } from "../services/transactionService";
import useDashboardSocket from "./useDashboardSocket";
import useLoaded from "./useLoaded";
import { useUser } from "./useUser";

const loadTransactions = () => listTransactions().then((items) => ({ items, loadedAt: new Date() }));
const loadBudgets = () => getBudgets().then((items) => ({ items }));

const subscribeOnline = (notify) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};

const toSection = ({ data, loading, error }) => ({ data: data ?? undefined, loading, error });

// Transactions and budgets load separately, so one failure does not blank the page.
const useDashboard = () => {
  const { user } = useUser();
  const transactions = useLoaded(loadTransactions, "Your transactions could not be loaded.");
  const budgets = useLoaded(loadBudgets, "Your budgets could not be loaded.");
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);

  const reloadTransactions = transactions.reload;
  const reloadBudgets = budgets.reload;
  const reload = useCallback(() => {
    reloadTransactions();
    reloadBudgets();
  }, [reloadTransactions, reloadBudgets]);

  useDashboardSocket(user?._id ?? user?.id, reload);

  return {
    user,
    online,
    transactions: toSection(transactions),
    budgets: toSection(budgets),
    loading: transactions.loading || budgets.loading,
    reload,
  };
};

export default useDashboard;
