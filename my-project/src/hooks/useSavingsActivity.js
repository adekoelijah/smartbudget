import { useCallback, useEffect, useState } from "react";

import { getSavingsActivity } from "../services/savingsActivityService";

const PAGE_SIZE = 20;

const useSavingsActivity = ({ view, page }) => {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ key: null, view: null, data: null, error: "" });
  const key = `${view}:${page}:${version}`;

  useEffect(() => {
    // Aborting stops a slow, older response from replacing a newer one.
    const controller = new AbortController();

    getSavingsActivity({ view, page, limit: PAGE_SIZE }, { signal: controller.signal })
      .then((data) => setResult({ key, view, data, error: "" }))
      .catch((error) => {
        if (controller.signal.aborted) return;

        const message = error?.response?.data?.message || "Unable to load your savings activity.";
        // Earlier results stay visible only if they belong to the same view.
        setResult((previous) => ({
          key,
          view,
          data: previous.view === view ? previous.data : null,
          error: message,
        }));
      });

    return () => controller.abort();
  }, [key, view, page]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  const loading = result.key !== key;

  return {
    data: result.view === view ? result.data : null,
    totals: result.data?.totals ?? null,
    error: loading ? "" : result.error,
    loading,
    reload,
  };
};

export default useSavingsActivity;
