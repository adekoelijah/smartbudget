import { useCallback, useState } from "react";

import { checkFile, rowsToImport, toImportPayload, toRows } from "../pages/SmartSave/components/Statement/statementView";
import { importStatement, previewStatement } from "../services/statementService";

const messageOf = (error, fallback) => error?.response?.data?.message || fallback;

const EMPTY = Object.freeze({ statement: null, busy: "", error: "", notice: "" });

// The uploaded statement lives only in memory, for as long as Smart Save is open.
const useStatement = () => {
  const [state, setState] = useState(EMPTY);

  const upload = useCallback(async (file) => {
    const problem = checkFile(file);
    if (problem) return setState((previous) => ({ ...previous, error: problem, notice: "" }));

    setState({ ...EMPTY, busy: "reading" });
    try {
      const { rows, skipped, skippedCount } = await previewStatement(file);
      setState({ ...EMPTY, statement: { name: file.name, rows: toRows(rows), skipped, skippedCount } });
    } catch (error) {
      setState({ ...EMPTY, error: messageOf(error, "We could not read your statement. Check your connection and try again.") });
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
