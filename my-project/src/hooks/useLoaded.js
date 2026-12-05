import { useCallback, useEffect, useState } from "react";

// Loads one thing, keeps the last good copy when a reload fails, and reports
// failures as readable messages. `load` must be stable between renders.
const useLoaded = (load, fallback) => {
  const [state, setState] = useState({ data: null, loading: true, error: "" });

  // State is only set once the request settles, so this is safe to call from an effect.
  const request = useCallback(
    () =>
      load()
        .then((data) => setState({ data, loading: false, error: "" }))
        .catch((error) =>
          setState((previous) => ({ data: previous.data, loading: false, error: error?.response?.data?.message || fallback }))
        ),
    [load, fallback]
  );

  useEffect(() => {
    request();
  }, [request]);

  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, loading: true, error: "" }));
    return request();
  }, [request]);

  const setData = useCallback((data) => setState({ data, loading: false, error: "" }), []);

  return { ...state, reload, setData };
};

export default useLoaded;
