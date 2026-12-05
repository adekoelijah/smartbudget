import api from "./api";

const PATH = "/auth/sessions";

export const listSessions = async () => (await api.get(PATH)).data.data;

export const revokeSession = async (id) => {
  await api.delete(`${PATH}/${id}`);
};

export const revokeOtherSessions = async () => {
  await api.post(`${PATH}/revoke-others`);
};
