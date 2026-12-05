import { createTransaction, deleteTransaction, listTransactions, updateTransaction } from "../services/transactionService";
import { normalizeTransactions } from "../utils/transactions";
import useDashboardSocket from "./useDashboardSocket";
import useLoaded from "./useLoaded";
import { useUser } from "./useUser";

const load = () => listTransactions().then((list) => ({ items: normalizeTransactions(list) }));

const useTransactionLedger = () => {
  const { user } = useUser();
  const { data, loading, error, reload } = useLoaded(load, "Your transactions could not be loaded.");

  useDashboardSocket(user?._id ?? user?.id, reload);

  // Every change is followed by a reload, so totals always match the server.
  const save = async (id, payload) => {
    await (id ? updateTransaction(id, payload) : createTransaction(payload));
    reload();
  };

  const remove = async (id) => {
    try {
      await deleteTransaction(id);
    } catch (failure) {
      // Already deleted elsewhere: the outcome the user asked for.
      if (failure?.response?.status !== 404) throw failure;
    }
    reload();
  };

  return { section: { data: data ?? undefined, loading, error }, reload, save, remove };
};

export default useTransactionLedger;
