// Compares each row with the bank's running balance. A row that does not add up
// was probably misread, or a row next to it is missing.
import { toMinor } from "../../utils/money.js";

const signed = ({ type, amount }) => (type === "income" ? toMinor(amount) : -toMinor(amount));

// `balances[i]` is the balance printed after `rows[i]`, in kobo, or null.
// Marks the rows that disagree and returns { checked, mismatched }, or null.
const checkBalances = (rows, balances) => {
  const pairs = [];
  for (let index = 1; index < rows.length; index += 1) {
    if (balances[index] !== null && balances[index - 1] !== null) pairs.push(index);
  }
  if (pairs.length === 0) return null;

  // Statements run oldest first or newest first; the order that fits better is used.
  const oldestFirst = pairs.filter((i) => balances[i - 1] + signed(rows[i]) !== balances[i]);
  const newestFirst = pairs.filter((i) => balances[i] + signed(rows[i - 1]) !== balances[i - 1]).map((i) => i - 1);
  const wrong = newestFirst.length < oldestFirst.length ? newestFirst : oldestFirst;

  for (const index of wrong) rows[index].balanceMismatch = true;
  return { checked: pairs.length, mismatched: wrong.length };
};

export default checkBalances;
