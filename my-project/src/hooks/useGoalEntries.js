import { useCallback, useEffect, useMemo, useState } from "react";

import { toEntry } from "../pages/SmartSave/components/SavingsGoals/goalProgress";
import { listAllEntries } from "../services/savingsGoalService";

// The money entries of one goal. `version` changes after a deposit or undo, so
// the list reloads without the page managing it.
const useGoalEntries = (goalId, version = 0) => {
  const [records, setRecords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const request = useCallback(
    () =>
      listAllEntries(goalId)
        .then((items) => {
          setRecords(items);
          setError("");
        })
        .catch((failure) => setError(failure?.response?.data?.message || "Unable to load your entries."))
        .finally(() => setLoading(false)),
    [goalId]
  );

  useEffect(() => {
    request();
  }, [request, version]);

  const reload = useCallback(() => {
    setLoading(true);
    return request();
  }, [request]);

  const entries = useMemo(() => records?.map(toEntry) ?? null, [records]);

  return { entries, loading, error, reload };
};

export default useGoalEntries;
