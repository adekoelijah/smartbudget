import { formatSavingsCurrency } from "./smartSave/savingsFormatters";

// Amounts are recorded in naira; changing a symbol would not convert them.
export const naira = (value) => formatSavingsCurrency(value, "NGN");

export const compactNaira = (value) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", notation: "compact", maximumFractionDigits: 1 }).format(value);
