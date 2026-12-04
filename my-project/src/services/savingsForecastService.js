import api from "./api";

const MAX_PAGES = 10;

const listActive = async (path) => {
  const all = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await api.get(path, { params: { status: "active", page, limit: 100 } });
    all.push(...data.data);
    if (!data.meta?.pagination?.hasNextPage) break;
  }

  return all;
};

// Plans only suggest a monthly amount, so the forecast still works without them.
export const getForecastData = async () => {
  const [goals, plans] = await Promise.all([
    listActive("/savings/goals"),
    listActive("/savings/plans").then(
      (items) => ({ items, failed: false }),
      () => ({ items: [], failed: true })
    ),
  ]);

  return { goals, plans: plans.items, plansFailed: plans.failed };
};
