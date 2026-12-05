// A copy of the address-bar parameters with one changed. Empty values and defaults are left out.
export const withParam = (params, key, value, defaults = {}) => {
  const next = new URLSearchParams(params);
  // Defaults are per key: "all" is a default filter, but also something to search for.
  if (!value || defaults[key] === String(value)) next.delete(key);
  else next.set(key, String(value));
  return next;
};
