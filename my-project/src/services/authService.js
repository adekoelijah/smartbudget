import api from "./api";

const data = (response) => response.data;

export const loginUser = (credentials) => api.post("/auth/login", credentials).then(data);

export const signupUser = (details) => api.post("/auth/signup", details).then(data);

// A page navigation, not a request: Google has to show its own screen.
export const googleLogin = () => {
  window.location.href = `${api.defaults.baseURL}/auth/google`;
};

export const getCurrentUser = () => api.get("/auth/me").then(data);

export const logoutUser = () => api.post("/auth/logout").then(data);

export const resendVerificationEmail = (email) => api.post("/auth/resend-verification", { email }).then(data);

export const forgotPassword = (email) => api.post("/auth/forgot-password", { email }).then(data);

export const resetPassword = (token, password) => api.post(`/auth/reset-password/${token}`, { password }).then(data);

export const changePassword = ({ currentPassword, newPassword }) =>
  api.put("/auth/change-password", { currentPassword, newPassword }).then(data);
