// Carries "your session ended" across the redirect to the sign-in page, for this tab only.
const KEY = "auth:session-ended";

const attempt = (action) => {
  try {
    return action();
  } catch {
    // Storage can be blocked. The notice is a courtesy, so losing it is harmless.
    return false;
  }
};

export const markSessionEnded = () => attempt(() => sessionStorage.setItem(KEY, "1"));
export const wasSessionEnded = () => attempt(() => sessionStorage.getItem(KEY) === "1");
export const clearSessionEnded = () => {
  attempt(() => sessionStorage.removeItem(KEY));
};
