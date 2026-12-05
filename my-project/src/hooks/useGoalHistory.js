import { useCallback } from "react";

import { listEntries } from "../services/savingsGoalService";
import useLoaded from "./useLoaded";

// The newest `limit` entries of one goal, with the total count.
const useGoalHistory = (goalId, limit) => {
  const load = useCallback(() => listEntries(goalId, limit), [goalId, limit]);

  return useLoaded(load, "Unable to load the history.");
};

export default useGoalHistory;
