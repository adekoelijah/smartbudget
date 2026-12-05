// Remembers, for this tab only, that its user started a Google sign-in. Without
// it, a link carrying someone else's token could sign a visitor into that account.
const KEY = "auth:google-started";
// Matches the lifetime of the server's state cookie.
const LIFETIME = 10 * 60 * 1000;
const APP_PATH = /^\/app([/?#]|$)/;

const attempt = (action) => {
  try {
    return action();
  } catch {
    return null;
  }
};

export const markGoogleStart = (returnTo, now = Date.now()) => attempt(() => sessionStorage.setItem(KEY, JSON.stringify({ returnTo, at: now })));

// { returnTo } while the sign-in is still fresh, else null.
export const readGoogleStart = (now = Date.now()) =>
  attempt(() => {
    const start = JSON.parse(sessionStorage.getItem(KEY));
    if (!start || now - start.at > LIFETIME) return null;
    return { returnTo: APP_PATH.test(start.returnTo) ? start.returnTo : "/app" };
  });

export const clearGoogleStart = () => attempt(() => sessionStorage.removeItem(KEY));
