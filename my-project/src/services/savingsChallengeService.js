import api from "./api";

const PATH = "/savings/challenges";
const MAX_PAGES = 10;

// The page filters and totals on the client, so it needs every challenge.
export const listChallenges = async () => {
  const all = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await api.get(PATH, { params: { page, limit: 100 } });
    all.push(...data.data);
    if (!data.meta?.pagination?.hasNextPage) break;
  }

  return all;
};

export const createChallenge = async (payload) => (await api.post(PATH, payload)).data.data;

// action: activate | pause | resume | complete | cancel
export const changeChallenge = async (id, action) => (await api.post(`${PATH}/${id}/${action}`)).data.data;

export const deleteChallenge = async (id) => {
  await api.delete(`${PATH}/${id}`);
};
