// One-time links carry their secret in the path, which must not end up in logs.
const SECRET_PATH = /(\/(?:reset-password|verify-email)\/)[^/?#]+/g;

const redactUrl = (url = "") => url.replace(SECRET_PATH, "$1[hidden]");

export default redactUrl;
