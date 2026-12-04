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

export const deleteGoal = async (id) => {
  await api.delete(`${PATH}/${id}`);
};
