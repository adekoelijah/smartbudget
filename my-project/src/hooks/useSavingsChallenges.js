import { useCallback, useEffect, useState } from "react";

import {
  changeChallenge,
  createChallenge,
  deleteChallenge,
  listChallenges,
} from "../services/savingsChallengeService";

const toError = (error, fallback) =>
  new Error(error?.response?.data?.message || fallback, { cause: error });

const useSavingsChallenges = () => {
  const [challenges, setChallenges] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState(null);

  // State is only set once the request settles, so this is safe to call from an effect.
  const request = useCallback(
    () =>
      listChallenges()
        .then((items) => {
          setChallenges(items);
          setLoadError("");
        })
        .catch((error) => setLoadError(toError(error, "Unable to load your challenges.").message))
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

  // If the challenge is created but cannot be started, it stays as a draft
  // and `startError` says why.
  const create = useCallback(
    async (payload, { startNow }) => {
      let created;

      try {
        created = await createChallenge(payload);
      } catch (error) {
        throw toError(error, "Unable to create the challenge.");
      }

      let startError = "";

      if (startNow) {
        try {
          await changeChallenge(created._id, "activate");
        } catch (error) {
          startError = `Saved as a draft. ${toError(error, "It could not be started.").message}`;
        }
      }

      await request();
      return { created, startError };
    },
    [request]
  );

  // action: activate | pause | resume | complete | cancel | delete
  const act = useCallback(
    async (id, action) => {
      setBusyId(id);

      try {
        await (action === "delete" ? deleteChallenge(id) : changeChallenge(id, action));
      } catch (error) {
        throw toError(error, "Unable to update the challenge.");
      } finally {
        // Reload either way: a rejected change often means our copy is stale.
        await request();
        setBusyId(null);
      }
    },
    [request]
  );

  return { challenges, loading, loadError, busyId, reload, create, act };
};

export default useSavingsChallenges;
