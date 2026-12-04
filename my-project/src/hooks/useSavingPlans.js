import { useCallback, useEffect, useMemo, useState } from "react";

import { toPlans } from "../pages/SmartSave/components/SavingsPlan/planView";
import { listGoals } from "../services/savingsGoalService";
import { changePlanStatus, createPlan, listPlans, updatePlan } from "../services/savingsPlanService";

const toError = (error, fallback) => new Error(error?.response?.data?.message || fallback, { cause: error });

const useSavingPlans = () => {
  const [records, setRecords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState(null);

  // A plan's progress is its goal's progress, so the two are loaded together.
  // State is only set once the requests settle, so this is safe to call from an effect.
  const request = useCallback(
    () =>
      Promise.all([listPlans(), listGoals()])
        .then(([plans, goals]) => {
          setRecords({ plans, goals });
          setLoadError("");
        })
        .catch((error) => setLoadError(toError(error, "Unable to load your saving plans.").message))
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

  // Rejects with a readable message. The list is reloaded either way, because
  // a rejected change often means our copy is out of date.
  const mutate = useCallback(
    async (change, fallback) => {
      try {
        await change();
      } catch (error) {
        throw toError(error, fallback);
      } finally {
        await request();
      }
    },
    [request]
  );

  const create = useCallback((payload) => mutate(() => createPlan(payload), "Unable to create the plan."), [mutate]);

  const update = useCallback(
    (id, changes) => mutate(() => updatePlan(id, changes), "Unable to save your changes."),
    [mutate]
  );

  // action: activate | pause | resume | cancel
  const setStatus = useCallback(
    async (id, action) => {
      setBusyId(id);

      try {
        await mutate(() => changePlanStatus(id, action), `Unable to ${action} the plan.`);
      } finally {
        setBusyId(null);
      }
    },
    [mutate]
  );

  const data = useMemo(
    () => records && { plans: toPlans(records.plans, records.goals), goals: records.goals },
    [records]
  );

  return { data, loading, loadError, busyId, reload, create, update, setStatus };
};

export default useSavingPlans;
