// Rules for the page Google sign-in returns to.

// What to do with the visitor: "verify", "already", "missing" or "unstarted".
export const arrivalState = ({ token, started, signedIn }) => {
  if (!token) return signedIn ? "already" : "missing";
  return started ? "verify" : "unstarted";
};

export const ARRIVAL_PROBLEMS = Object.freeze({
  missing: { text: "There is no sign-in to finish here. Start again with Google.", retry: false },
  unstarted: { text: "This sign-in was not started in this browser tab, or it took too long. Start again with Google.", retry: false },
});

// `retry` is true when the same sign-in may still succeed.
export const describeCompletionFailure = ({ status } = {}) => {
  if (!status) return { text: "We could not reach SmartBudget. Check your connection and try again.", retry: true };
  if (status === 429 || status >= 500) return { text: "SmartBudget is busy right now. Try again in a moment.", retry: true };
  return { text: "We could not confirm this sign-in. Start again with Google.", retry: false };
};
