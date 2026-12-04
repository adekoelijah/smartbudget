import { useCallback, useEffect, useState } from "react";

import { getEmergencyFund, saveEmergencyFund } from "../services/emergencyFundService";

const toMessage = (error, fallback) => error?.response?.data?.message || fallback;

const useEmergencyFund = () => {
  const [fund, setFund] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // State is only set once the request settles, so this is safe to call from an effect.
  const request = useCallback(
    () =>
      getEmergencyFund()
        .then((data) => {
          setFund(data);
          setLoadError("");
        })
        .catch((error) => setLoadError(toMessage(error, "Unable to load your emergency fund.")))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    request();
  }, [request]);

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError("");
    return request();
  }, [request]);

  // Rejects with a readable message so the form can show it beside the fields.
  const save = useCallback(async (plan) => {
    try {
      setFund(await saveEmergencyFund(plan));
    } catch (error) {
      throw new Error(toMessage(error, "Unable to save your emergency fund."), { cause: error });
    }
  }, []);

  return { fund, loading, loadError, reload, save };
};

export default useEmergencyFund;
