
import { useEffect, useState, useMemo, useCallback } from "react";

import BudgetCard from "./components/BudgetCard";
import BudgetModal from "./components/BudgetModal";
import BudgetHeader from "./components/BudgetHeader";
import BudgetEmptyState from "./components/BudgetEmptyState";

import { getBudgets, createBudget, updateBudget, deleteBudget } from "../../services/budgetService";
import { subtractMoney, sumMoney } from "../../utils/money";
import { enrichBudget } from "./budgetMath";

const Budgets = () => {
  const [budgets, setBudgets] = useState([]);
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");

  const [form, setForm] = useState({ name: "", limit: "" });
//Handle delete
  const handleDelete = async (id) => {
  try {
    await deleteBudget(id);
    setBudgets((prev) => prev.filter((b) => b._id !== id));
  } catch (err) {
    console.error("Delete failed:", err);
  }
};
  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setForm({ name: "", limit: "" });
    setFormError("");
  };

  const openCreate = () => {
    closeModal();
    setModalOpen(true);
  };

  const handleEdit = (budget) => {
    setEditing(budget);
    setForm({ name: budget.name, limit: budget.limit });
    setFormError("");
    setModalOpen(true);
  };

  /* ================= STABLE FETCH ================= */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      const budgetData = await getBudgets();

      setBudgets(budgetData);
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  /* ================= INITIAL LOAD ================= */
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ================= REAL-TIME SYNC ================= */
  useEffect(() => {
    const handleSync = () => {
      fetchData();
    };

    window.addEventListener("budget-sync", handleSync);

    return () => {
      window.removeEventListener("budget-sync", handleSync);
    };
  }, [fetchData]);

  const handleSubmitBudget = async () => {
    try {
      if (!form.name || !form.limit) return;
      setFormError("");

      const payload = { name: form.name.trim(), limit: Number(form.limit) };

      if (editing) {
        const saved = await updateBudget(editing._id, payload);
        setBudgets((prev) => prev.map((b) => (b._id === saved._id ? saved : b)));
      } else {
        const created = await createBudget(payload);
        setBudgets((prev) => [created, ...prev]);
      }

      closeModal();
    } catch (err) {
      console.error("Save budget error:", err);
      setFormError(err?.response?.data?.message || "Could not save the budget. Please try again.");
    }
  };

  /* ================= SPENDING (calculated by the server) ================= */
  const enrichedBudgets = useMemo(
    () => (Array.isArray(budgets) ? budgets : []).map(enrichBudget),
    [budgets]
  );

  /* ================= FILTER ================= */
  const filteredBudgets = useMemo(() => {
    return enrichedBudgets.filter((b) =>
      b.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, enrichedBudgets]);

  /* ================= TOTALS ================= */
  const totals = useMemo(() => {
    const totalSpent = sumMoney(enrichedBudgets, (b) => b.spent);
    const totalLimit = sumMoney(enrichedBudgets, (b) => b.limit);
    const remaining = subtractMoney(totalLimit, totalSpent);
    const usage = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;

    return { totalSpent, totalLimit, remaining, usage };
  }, [enrichedBudgets]);

  return (
    <div className="space-y-8">

      {/* HEADER */}
      <BudgetHeader
        search={search}
        setSearch={setSearch}
        onCreateClick={openCreate}
        totalBudgets={budgets.length}
        totalSpent={totals.totalSpent}
      />

      {/* SUMMARY */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">

        <div className="rounded-2xl bg-[#0f172a] p-5 border border-white/10">
          <p className="text-slate-400 text-sm">Total Spent</p>
          <h2 className="text-white text-2xl font-bold mt-2">
            ₦{totals.totalSpent.toLocaleString()}
          </h2>
        </div>

        <div className="rounded-2xl bg-[#0f172a] p-5 border border-white/10">
          <p className="text-slate-400 text-sm">Total Budget</p>
          <h2 className="text-white text-2xl font-bold mt-2">
            ₦{totals.totalLimit.toLocaleString()}
          </h2>
        </div>

        <div className="rounded-2xl bg-[#0f172a] p-5 border border-white/10">
          <p className="text-slate-400 text-sm">Remaining</p>
          <h2 className="text-emerald-400 text-2xl font-bold mt-2">
            ₦{totals.remaining.toLocaleString()}
          </h2>
        </div>

        <div className="rounded-2xl bg-[#0f172a] p-5 border border-white/10">
          <p className="text-slate-400 text-sm">Usage</p>
          <h2 className="text-white text-2xl font-bold mt-2">
            {totals.usage.toFixed(1)}%
          </h2>
        </div>

      </div>

      {/* LIST */}
      {loading ? (
        <div className="text-center text-slate-400 py-20">
          Loading budgets...
        </div>
      ) : filteredBudgets.length === 0 ? (
        <BudgetEmptyState onCreateClick={openCreate} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBudgets.map((budget) => (
            <BudgetCard
            key={budget._id}
            budget={budget}
            onEdit={handleEdit}
            onDelete={handleDelete}
              />
          ))}
        </div>
      )}

      {/* MODAL */}
      {modalOpen && (
        <BudgetModal
          form={form}
          setForm={setForm}
          onSubmit={handleSubmitBudget}
          onClose={closeModal}
          error={formError}
          editing={editing}
        />
      )}

    </div>
  );
};

export default Budgets;