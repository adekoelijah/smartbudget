// Shared button classes.

const BASE =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50";

export const BUTTON = Object.freeze({
  primary: `${BASE} bg-blue-600 text-white hover:bg-blue-700`,
  secondary: `${BASE} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`,
  danger: `${BASE} border border-red-200 bg-white text-red-700 hover:bg-red-50`,
});
