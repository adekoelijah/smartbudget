// Calendar-day helpers based on the user's local time. Values saved from a date
// input arrive as midnight UTC and keep the day the user picked.

const pad = (number) => String(number).padStart(2, "0");

export const localDateString = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const dateKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const iso = date.toISOString();
  return iso.endsWith("T00:00:00.000Z") ? iso.slice(0, 10) : localDateString(date);
};

export const monthKey = (value) => dateKey(value).slice(0, 7);

export const previousMonthKey = (now = new Date()) =>
  localDateString(new Date(now.getFullYear(), now.getMonth() - 1, 1)).slice(0, 7);
