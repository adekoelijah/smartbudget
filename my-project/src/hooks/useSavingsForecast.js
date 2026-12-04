import { useCallback, useEffect, useState } from "react";

import { getForecastData } from "../services/savingsForecastService";

const useSavingsForecast = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // State is only set once the request settles, so this is safe to call from an effect.
  const request = useCallback(
    () =>
      getForecastData()
        .then((result) => {
          setData(result);
          setError("");
        })
        .catch((failure) => setError(failure?.response?.data?.message || "Unable to load your forecast."))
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

export default useSavingsForecast;
