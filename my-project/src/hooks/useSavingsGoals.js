import { useCallback, useEffect, useMemo, useState } from "react";

import { toGoal } from "../pages/SmartSave/components/SavingsGoals/goalView";
import { addEntry, changeGoalStatus, createGoal, deleteGoal, listGoals, reverseEntry, updateGoal } from "../services/savingsGoalService";

const toError = (error, fallback) =>
  new Error(error?.response?.data?.message || fallback, { cause: error });

const useSavingsGoals = () => {
  const [records, setRecords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState(null);

  // State is only set once the request settles, so this is safe to call from an effect.
  const request = useCallback(
    () =>
      listGoals()
        .then((items) => {
          setRecords(items);
          setLoadError("");
        })
        .catch((error) => setLoadError(toError(error, "Unable to load your savings goals.").message))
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
        return await change();
      } catch (error) {
        throw toError(error, fallback);
      } finally {
        await request();
      }
    },
    [request]
  );

  const create = useCallback(
    (payload) => mutate(() => createGoal(payload), "Unable to create the goal."),
    [mutate]
  );

  const update = useCallback(
    (id, changes) => mutate(() => updateGoal(id, changes), "Unable to save your changes."),
    [mutate]
  );

  const remove = useCallback(
    (id) => mutate(() => deleteGoal(id), "Unable to delete the goal."),
    [mutate]
  );

  const record = useCallback(
    (id, entry, key) => mutate(() => addEntry(id, entry, key), "Unable to record that. Try again."),
    [mutate]
  );

  const undo = useCallback(
    (id, entryId) => mutate(() => reverseEntry(id, entryId), "Unable to undo that entry."),
    [mutate]
  );

  // action: pause | resume
  const setStatus = useCallback(
    async (id, action) => {
      setBusyId(id);

      try {
        await mutate(() => changeGoalStatus(id, action), `Unable to ${action} the goal.`);
      } finally {
        setBusyId(null);
      }
    },
    [mutate]
  );

  const goals = useMemo(() => records?.map(toGoal) ?? null, [records]);

  return { goals, loading, loadError, busyId, reload, create, update, remove, setStatus, record, undo };
};

export default useSavingsGoals;
