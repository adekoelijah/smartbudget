// Suspended and deactivated accounts may not sign in or keep using a session.
const isEnabled = (user) => !user.status || user.status === "active";

export default isEnabled;
