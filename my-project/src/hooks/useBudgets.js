// import { useEffect, useState, useCallback } from "react";
// import { getBudgets } from "../services/budgetService";

// /**
//  * 🧠 SAAS BUDGET HOOK
//  * Centralized budget state management layer
//  * Designed for scalability, caching, and real-time upgrade
//  */

// export const useBudgets = (filters = {}) => {
//   const [budgets, setBudgets] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState(null);

//   /**
//    * 📡 FETCH BUDGETS (stable reference for reuse)
//    */
//   const fetchBudgets = useCallback(async () => {
//     try {
//       setLoading(true);
//       setError(null);

//       const data = await getBudgets(filters);

//       // 🧹 ensure safe fallback structure
//       setBudgets(Array.isArray(data) ? data : []);
//     } catch (err) {
//       setError(err?.message || "Failed to load budgets");
//     } finally {
//       setLoading(false);
//     }
//   }, [filters]);

//   /**
//    * ⚡ INITIAL LOAD
//    * Safe effect: no cascading setState loops
//    */
//   useEffect(() => {
//     fetchBudgets();
//   }, [fetchBudgets]);

//   /**
//    * 🔄 MANUAL REFRESH (SaaS UX pattern)
//    */
//   const refetch = useCallback(() => {
//     fetchBudgets();
//   }, [fetchBudgets]);

//   /**
//    * ➕ COMPUTED VALUES (safe derived state)
//    */
//   const totalBudget = budgets.reduce(
//     (sum, b) => sum + (b.amount || 0),
//     0
//   );

//   const totalSpent = budgets.reduce(
//     (sum, b) => sum + (b.spent || 0),
//     0
//   );

//   const remaining = totalBudget - totalSpent;

//   return {
//     budgets,
//     loading,
//     error,
//     refetch,

//     // 📊 derived SaaS metrics
//     totalBudget,
//     totalSpent,
//     remaining,
//   };
// };


import { useEffect, useState, useCallback } from "react";
import { getBudgets } from "../services/budgetService";
import { subtractMoney, sumMoney } from "../utils/money";

const DEFAULT_FILTERS = {};

export const useBudgets = (filters = DEFAULT_FILTERS) => {

  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);


  // State is only set once the request settles, so this is safe to call from an effect.
  const requestBudgets = useCallback(
    () =>
      getBudgets(filters)
        .then((data) => {
          setBudgets(Array.isArray(data) ? data : data?.budgets || []);
          setError(null);
        })
        .catch((err) => {
          setError(err?.message || "Failed to load budgets");
          setBudgets([]);
        })
        .finally(() => setLoading(false)),
    [filters]
  );

  useEffect(() => {
    requestBudgets();
  }, [requestBudgets]);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    return requestBudgets();
  }, [requestBudgets]);


  const totalBudget = sumMoney(budgets, (b) => b.limit);
  const totalSpent = sumMoney(budgets, (b) => b.spent);

  return {
    budgets,
    loading,
    error,
    refetch,
    totalBudget,
    totalSpent,
    remaining: subtractMoney(totalBudget, totalSpent),
  };
};