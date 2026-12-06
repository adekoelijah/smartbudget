import { useCallback, useEffect, useState } from "react";

import { getRecentSaved } from "../services/savingsGoalService";

// What was saved on each goal over the last three months, as a Map of goal id
// to naira. It stays null until loaded or if the request fails, and the page
// then judges goals by their balance alone instead of guessing a pace.
const useGoalPace = () => {
  const [recent, setRecent] = useState(null);

  const load = useCallback(
    () =>
      getRecentSaved()
        .then((rows) => setRecent(new Map(rows.map(({ goalId, saved }) => [goalId, saved]))))
        .catch(() => setRecent(null)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  return { recent, reload: load };
};

export default useGoalPace;
