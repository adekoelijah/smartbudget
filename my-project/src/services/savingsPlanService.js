import api from "./api";

const PATH = "/savings/plans";
const MAX_PAGES = 10;

// The page filters and totals on the client, so it needs every plan.
export const listPlans = async () => {
  const all = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await api.get(PATH, { params: { page, limit: 100 } });
    all.push(...data.data);
    if (!data.meta?.pagination?.hasNextPage) break;
  }

  return all;
};

export const createPlan = async (payload) => (await api.post(PATH, payload)).data.data;

export const updatePlan = async (id, changes) => (await api.put(`${PATH}/${id}`, changes)).data.data;

// action: activate | pause | resume | cancel
export const changePlanStatus = async (id, action) => (await api.post(`${PATH}/${id}/${action}`)).data.data;
