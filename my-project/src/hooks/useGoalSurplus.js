import { useCallback, useEffect, useState } from "react";

import { getSurplus } from "../services/savingsGoalService";

// Spare money a month, from statements. A failed request is reported, never
// turned into "no data", so a goal is not judged against a made-up zero.
const useGoalSurplus = () => {
  const [surplus, setSurplus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const request = useCallback(
    () =>
      getSurplus()
        .then((data) => {
          setSurplus(data);
          setError("");
        })
        .catch((failure) => setError(failure?.response?.data?.message || "Unable to read your spending."))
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

  return { surplus, loading, error, reload };
};

export default useGoalSurplus;
