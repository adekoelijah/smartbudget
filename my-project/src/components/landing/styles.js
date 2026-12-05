// Class names shared by the landing page.

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500";
const ACTION = `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold transition ${FOCUS}`;

export const LINK = `rounded-lg ${FOCUS}`;

export const CTA_STYLE = Object.freeze({
  primary: `${ACTION} bg-blue-600 text-white hover:bg-blue-700`,
  onDark: `${ACTION} border border-white/20 text-white hover:bg-white/10`,
});
