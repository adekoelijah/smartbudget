import { useCallback, useState } from "react";

import { checkFile, passwordPrompt, rowsToImport, toImportPayload, toRows } from "../pages/SmartSave/components/Statement/statementView";
import { importStatement, previewStatement } from "../services/statementService";

const messageOf = (error, fallback) => error?.response?.data?.message || fallback;

const EMPTY = Object.freeze({ statement: null, locked: null, busy: "", error: "", notice: "" });

// The uploaded statement lives only in memory, for as long as Smart Save is open.
const useStatement = () => {
  const [state, setState] = useState(EMPTY);

  // `password` is passed straight through and never kept.
  const upload = useCallback(async (file, password) => {
    const problem = checkFile(file);
    if (problem) return setState((previous) => ({ ...previous, error: problem, notice: "" }));

    // The password dialog stays open while its attempt is being read.
    setState((previous) => ({ ...EMPTY, busy: "reading", locked: password ? previous.locked : null }));
    try {
      const { rows, ...found } = await previewStatement(file, password);
      setState({ ...EMPTY, statement: { ...found, name: file.name, rows: toRows(rows) } });
    } catch (error) {
      const locked = passwordPrompt(file, error?.response?.data);
      setState({ ...EMPTY, locked, error: locked ? "" : messageOf(error, "We could not read your statement. Check your connection and try again.") });
    }
  }, []);

  const editRow = useCallback((id, changes) => {
    setState((previous) => ({
      ...previous,
      notice: "",
      statement: previous.statement && { ...previous.statement, rows: previous.statement.rows.map((row) => (row.id === id ? { ...row, ...changes } : row)) },
    }));
  }, []);

  const save = useCallback(async () => {
    const sent = new Set(rowsToImport(state.statement.rows).map(({ id }) => id));
    setState((previous) => ({ ...previous, busy: "importing", error: "", notice: "" }));

    try {
      const { imported, alreadyRecorded } = await importStatement(toImportPayload(state.statement.rows));
      setState((previous) => ({
        ...previous,
        busy: "",
        notice: `${imported} added to your transactions.${alreadyRecorded ? ` ${alreadyRecorded} were already there.` : ""}`,
        statement: previous.statement && {
          ...previous.statement,
          rows: previous.statement.rows.map((row) => (sent.has(row.id) ? { ...row, alreadyRecorded: true } : row)),
        },
      }));
    } catch (error) {
      // Importing again is safe: rows already saved are recognised.
      setState((previous) => ({ ...previous, busy: "", error: messageOf(error, "The import did not finish. Try again; nothing is added twice.") }));
    }
  }, [state.statement]);

  const clear = useCallback(() => setState(EMPTY), []);

  return { ...state, upload, editRow, save, clear };
};

export default useStatement;
