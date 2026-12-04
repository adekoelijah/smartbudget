import { useCallback, useEffect, useState } from "react";

import { getSavingsInsights } from "../services/savingsInsightService";

const useSavingsInsights = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // State is only set once the request settles, so this is safe to call from an effect.
  const request = useCallback(
    () =>
      getSavingsInsights()
        .then((result) => {
          setData(result);
          setError("");
        })
        .catch((failure) => setError(failure?.response?.data?.message || "Unable to load your savings insights."))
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

  return { data, loading, error, reload };
};

export default useSavingsInsights;
