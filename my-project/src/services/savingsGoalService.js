import api from "./api";

const PATH = "/savings/goals";
const MAX_PAGES = 10;

// The page searches, sorts and totals on the client, so it needs every goal.
export const listGoals = async () => {
  const all = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await api.get(PATH, { params: { page, limit: 100 } });
    all.push(...data.data);
    if (!data.meta?.pagination?.hasNextPage) break;
  }

  return all;
};

export const createGoal = async (payload) => (await api.post(PATH, payload)).data.data;

export const updateGoal = async (id, changes) => (await api.patch(`${PATH}/${id}`, changes)).data.data;

// action: pause | resume
export const changeGoalStatus = async (id, action) => (await api.post(`${PATH}/${id}/${action}`)).data.data;

export const listEntries = async (goalId, limit) => (await api.get(`${PATH}/${goalId}/entries`, { params: { limit } })).data;

// The key lets a retried request be recorded only once. It goes in the body
// because the API's CORS rules do not allow it as a header.
export const addEntry = async (goalId, entry, key) =>
  (await api.post(`${PATH}/${goalId}/entries`, { ...entry, idempotencyKey: key })).data.data;

export const reverseEntry = async (goalId, entryId) => (await api.post(`${PATH}/${goalId}/entries/${entryId}/reverse`)).data.data;

export const deleteGoal = async (id) => {
  await api.delete(`${PATH}/${id}`);
};

// Average monthly income minus spending from imported statements.
export const getSurplus = async () => (await api.get(`${PATH}/surplus`)).data.data;

// Net saved per goal over the last three months: [{ goalId, saved }].
export const getRecentSaved = async () => (await api.get(`${PATH}/pace`)).data.data;

// Every entry for a goal, newest first, so charts and pace see the whole history.
export const listAllEntries = async (goalId) => {
  const all = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await api.get(`${PATH}/${goalId}/entries`, { params: { page, limit: 100 } });
    all.push(...data.data);
    if (page >= (data.meta?.pagination?.totalPages ?? 1)) break;
  }

  return all;
};
