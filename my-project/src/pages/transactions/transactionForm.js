import { MAX_AMOUNT, parseAmount } from "../../utils/amountInput.js";

// Rules for adding and editing a transaction. The limits mirror the server's.

export const CATEGORIES = Object.freeze({
  expense: ["Food", "Transport", "Rent", "Utilities", "Bills", "Shopping", "Health", "Education", "Entertainment", "Savings", "Other"],
  income: ["Salary", "Freelance", "Business", "Investment", "Gift", "Refund", "Savings", "Other"],
});

export const TITLE_LIMIT = 120;
export const NOTE_LIMIT = 500;

export const initialForm = (type, today) => ({
  type: type === "income" ? "income" : "expense",
  title: "",
  amount: "",
  category: "",
  date: today,
  note: "",
});

// `transaction` is a normalized record.
export const editForm = (transaction) => ({
  type: transaction.type,
  title: transaction.title,
  amount: String(transaction.amount),
  category: transaction.category,
  date: transaction.day,
  note: transaction.note,
});

// A saved category stays selectable even when the list no longer offers it.
export const categoryChoices = (type, current) =>
  current && !CATEGORIES[type].includes(current) ? [current, ...CATEGORIES[type]] : CATEGORIES[type];

export const changeType = (form, type) => ({
  ...form,
  type,
  category: CATEGORIES[type].includes(form.category) ? form.category : "",
});

export const validateTransaction = (form) => {
  const errors = {};
  const amount = parseAmount(form.amount);

  if (!form.title.trim()) errors.title = "Enter a title.";
  else if (form.title.trim().length > TITLE_LIMIT) errors.title = `Keep the title under ${TITLE_LIMIT} characters.`;
  if (!(amount > 0)) errors.amount = "Enter an amount above zero, with at most 2 decimal places.";
  else if (amount > MAX_AMOUNT) errors.amount = "That amount is too large.";
  if (!form.category) errors.category = "Choose a category.";
  if (!form.date) errors.date = "Choose a date.";
  if (form.note.length > NOTE_LIMIT) errors.note = `Keep the note under ${NOTE_LIMIT} characters.`;

  return errors;
};

export const toPayload = (form, original) => {
  const payload = {
    type: form.type,
    title: form.title.trim(),
    amount: parseAmount(form.amount),
    category: form.category,
    date: form.date,
    note: form.note.trim(),
  };
  // Sending an unchanged day back would overwrite the saved time of day.
  if (original && form.date === original.day) delete payload.date;
  return payload;
};
