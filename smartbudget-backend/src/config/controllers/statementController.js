import { importStatement, previewStatement } from "../../services/statement/statementService.js";
import statementError from "../../services/statement/statementError.js";

export const preview = async (req, res, next) => {
  try {
    if (!req.file) throw statementError("EMPTY_FILE", "Choose a statement file to upload.");
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const { rows, skipped, skippedCount, balanceCheck } = await previewStatement(req.user._id, req.file.buffer, { password });
    return res.json({ success: true, data: { rows, skipped }, meta: { count: rows.length, skippedCount, balanceCheck } });
  } catch (error) {
    return next(error);
  }
};

export const importRows = async (req, res, next) => {
  try {
    const result = await importStatement(req.user, req.body?.rows);
    return res.status(result.imported ? 201 : 200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};
