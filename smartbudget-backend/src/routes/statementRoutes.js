import express from "express";
import multer from "multer";

import { importRows, preview } from "../config/controllers/statementController.js";
import rateLimit from "../middleware/rateLimitMiddleware.js";
import { MAX_FILE_BYTES } from "../services/statement/readTable.js";
import statementError from "../services/statement/statementError.js";

// Mounted under /api/savings, which already requires a signed-in user.
const router = express.Router();

// Memory only: a bank statement is never written to disk.
const receive = multer({
  storage: multer.memoryStorage(),
  // The only field is the password of a protected PDF.
  limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 1, parts: 2, fieldSize: 200 },
}).single("statement");

const upload = (req, res, next) =>
  receive(req, res, (error) => {
    if (!error) return next();
    return next(
      error.code === "LIMIT_FILE_SIZE"
        ? statementError("FILE_TOO_LARGE", "Choose a file smaller than 4 MB. Export a shorter period if yours is larger.", 413)
        : statementError("INVALID_UPLOAD", "Send one statement file.")
    );
  });

router.post("/preview", rateLimit("statement"), upload, preview);
router.post("/import", rateLimit("statement"), importRows);

export default router;
