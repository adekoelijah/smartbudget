// Rules for recording money on a goal. The API checks the same things.

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { readAmount, toDateInput } from "./goalForm";

export const ENTRY_COPY = Object.freeze({
  deposit: { title: "Add money", submit: "Add money", date: "When you set it aside" },
  withdrawal: { title: "Withdraw money", submit: "Record withdrawal", date: "When you took it out" },
});

export const getMoneyActions = ({ status, currency, currentAmount }) => ({
  canDeposit: currency === "NGN" && (status === "active" || status === "paused"),
  canWithdraw: currency === "NGN" && currentAmount > 0,
});

export const newEntryValues = (now = new Date()) => ({ amount: "", date: toDateInput(now), note: "" });

export const parseEntryForm = (values, { type, goal }, now = new Date()) => {
  const errors = {};
  const amount = readAmount(values.amount);
  const today = toDateInput(now);

  if (!amount) errors.amount = "Enter an amount above zero, with at most 2 decimal places.";
  else if (type === "withdrawal" && amount > goal.currentAmount) {
    errors.amount = `This goal only holds ${formatSavingsCurrency(goal.currentAmount, goal.currency)}.`;
  }

  if (!values.date) errors.date = "Choose a date.";
  else if (values.date > today) errors.date = "The date cannot be in the future.";

  const payload = { type, amount, note: values.note.trim() };
  // Today is left out, so the server records the moment it happened.
  if (values.date !== today) payload.date = values.date;

  return { errors, isValid: Object.keys(errors).length === 0, payload };
};
