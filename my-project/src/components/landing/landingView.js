// Pure rules for the landing page.

import { subtractMoney } from "../../utils/money.js";

// The worked example, calculated so the figures can never disagree.
export const exampleLedger = ({ income, expenses, setAside }) => {
  const leftOver = subtractMoney(income, expenses);

  return [
    { label: "Income you recorded", amount: income },
    { label: "Expenses you recorded", amount: -expenses },
    { label: "Left over", amount: leftOver, total: true },
    { label: "Set aside for goals", amount: -setAside },
    { label: "Not yet assigned", amount: subtractMoney(leftOver, setAside), total: true },
  ];
};

// The open product screen comes from the address bar, so reload and Back keep it.
export const readTour = (params, screens) => screens.find(({ id }) => id === params.get("screen")) ?? screens[0];
