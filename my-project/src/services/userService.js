import api from "./api";

export const updateUserProfile = async (profileData) => (await api.put("/users/profile", profileData)).data;
