import api from "./api";

const PATH = "/savings/statements";
// Reading a spreadsheet and writing thousands of rows take longer than usual.
const TIMEOUT = 60000;

// Reads the file without saving anything.
export const previewStatement = async (file, password) => {
  const body = new FormData();
  body.append("statement", file);
  if (password) body.append("password", password);
  const { data } = await api.post(`${PATH}/preview`, body, { headers: { "Content-Type": "multipart/form-data" }, timeout: TIMEOUT });

  return { rows: data.data.rows, skipped: data.data.skipped, skippedCount: data.meta.skippedCount, balanceCheck: data.meta.balanceCheck };
};

// Resolves to { imported, alreadyRecorded }.
export const importStatement = async (rows) => (await api.post(`${PATH}/import`, { rows }, { timeout: TIMEOUT })).data.data;
