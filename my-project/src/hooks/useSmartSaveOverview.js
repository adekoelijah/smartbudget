import { useCallback, useEffect, useRef, useState } from "react";

import { pendingSections, settleSection } from "../pages/SmartSave/components/Overview/overviewView";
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

// Each section loads on its own and shows as soon as it arrives, so the slowest
// request never holds the page back and one failure does not blank it.
const useSmartSaveOverview = () => {
  const [sections, setSections] = useState(() => pendingSections(KEYS));
  const [loading, setLoading] = useState(true);
  // Answers from an older load, or after leaving the page, are ignored.
  const run = useRef(0);

  const request = useCallback(() => {
    const current = ++run.current;
    const settle = (key, result) => {
      if (run.current === current) setSections((previous) => ({ ...previous, [key]: settleSection(previous[key], result) }));
    };

    return Promise.all(
      KEYS.map((key) =>
        SOURCES[key]().then(
          (value) => settle(key, { status: "fulfilled", value }),
          (reason) => settle(key, { status: "rejected", reason })
        )
      )
    ).finally(() => {
      if (run.current === current) setLoading(false);
    });
  }, []);

  useEffect(() => {
    request();
    return () => {
      run.current += 1;
    };
  }, [request]);

  const reload = useCallback(() => {
    setLoading(true);
    return request();
  }, [request]);

  return { sections, loading, reload };
};

export default useSmartSaveOverview;
