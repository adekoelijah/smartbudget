// The names banks give the columns of a statement.
// In order of preference.
const COLUMNS = {
  date: ["transaction date", "trans date", "txn date", "tran date", "date", "date time", "posting date", "posted date", "entry date", "value date"],
  title: ["description", "narration", "transaction details", "transaction description", "details", "particulars", "remarks", "narrative", "memo", "to from"],
  debit: ["debit", "debits", "debit amount", "withdrawal", "withdrawals", "money out", "paid out", "dr"],
  credit: ["credit", "credits", "credit amount", "deposit", "deposits", "money in", "paid in", "lodgement", "lodgements", "cr"],
  amount: ["amount", "transaction amount"],
  direction: ["dr cr", "cr dr", "type", "transaction type", "indicator"],
  currency: ["currency", "ccy"],
  balance: ["balance", "balance after", "running balance", "current balance", "available balance", "closing balance"],
};

const headerText = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/\(.*?\)|ngn|₦/g, " ")
    .replace(/[^a-z]+/g, " ")
    .trim();

export const columnsOf = (row) => {
  const names = row.map(headerText);
  const found = {};
  for (const [key, aliases] of Object.entries(COLUMNS)) {
    const alias = aliases.find((name) => names.includes(name));
    if (alias) found[key] = names.indexOf(alias);
  }
  const money = ["debit", "credit", "amount"].some((key) => key in found);
  return "date" in found && money ? found : null;
};
