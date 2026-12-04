import { useCallback, useEffect, useMemo, useState } from "react";

import { toPlans } from "../pages/SmartSave/components/SavingsPlan/planView";
import api from "../services/api";
import { listGoals } from "../services/savingsGoalService";
import { listPlans } from "../services/savingsPlanService";

const listTransactions = async () => (await api.get("/transactions")).data;

const useSavingsStrategies = () => {
  const [records, setRecords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // State is only set once the requests settle, so this is safe to call from an effect.
  const request = useCallback(
    () =>
      Promise.all([listPlans(), listGoals(), listTransactions()])
        .then(([plans, goals, transactions]) => {
          setRecords({ plans, goals, transactions });
          setLoadError("");
        })
        .catch((error) => setLoadError(error?.response?.data?.message || "Unable to load your savings strategies."))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    request();
  }, [request]);

  const reload = useCallback(() => {
    setLoading(true);
    return request();
  }, [request]);

  const data = useMemo(() => records && { ...records, plans: toPlans(records.plans, records.goals) }, [records]);

  return { data, loading, loadError, reload };
};

export default useSavingsStrategies;
