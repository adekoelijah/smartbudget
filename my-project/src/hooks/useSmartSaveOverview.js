import { useCallback, useEffect, useState } from "react";

import { mergeSections } from "../pages/SmartSave/components/Overview/overviewView";
import { getEmergencyFund } from "../services/emergencyFundService";
import { getSavingsActivity } from "../services/savingsActivityService";
import { listGoals } from "../services/savingsGoalService";
import { getSavingsInsights } from "../services/savingsInsightService";
import { listPlans } from "../services/savingsPlanService";

const SOURCES = Object.freeze({
  goals: listGoals,
  plans: listPlans,
  insights: getSavingsInsights,
  activity: () => getSavingsActivity({ view: "all", page: 1, limit: 4 }),
  fund: getEmergencyFund,
});
const KEYS = Object.keys(SOURCES);

// Each section loads on its own, so one failure does not blank the page.
const useSmartSaveOverview = () => {
  const [sections, setSections] = useState(null);
  const [loading, setLoading] = useState(true);

  // State is only set once the requests settle, so this is safe to call from an effect.
  const request = useCallback(
    () =>
      Promise.allSettled(KEYS.map((key) => SOURCES[key]()))
        .then((settled) => setSections((previous) => mergeSections(previous, KEYS, settled)))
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

  return { sections, loading, reload };
};

export default useSmartSaveOverview;
