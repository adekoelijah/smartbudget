// Reads the text of a PDF statement. The file, and any password, are only held
// in memory.
import { getDocumentProxy } from "unpdf";

import { tableFromPages } from "./pdfLayout.js";
import statementError from "./statementError.js";

const MAX_PAGES = 150;
const MAX_WORDS = 150_000;
const MAX_MILLISECONDS = 25_000;

const tooLong = () => statementError("FILE_TOO_LARGE", "This statement is too long. Export a shorter period, up to 12 months.", 413);
const unreadable = () => statementError("UNREADABLE_FILE", "We could not read this PDF. Download the statement from your bank again.");

const open = async (buffer, password) => {
  try {
    // A copy, because the reader takes ownership of the bytes it is given.
    return await getDocumentProxy(new Uint8Array(buffer), {
      password: password || undefined,
      // Nothing inside an uploaded document may run as code.
      isEvalSupported: false,
      disableFontFace: true,
      verbosity: 0,
    });
  } catch (error) {
    if (error?.name !== "PasswordException") throw unreadable();
    throw password
      ? statementError("PASSWORD_INCORRECT", "That password did not open the PDF. Check it and try again.", 422)
      : statementError("PASSWORD_REQUIRED", "This PDF is protected. Enter its password to open it.", 422);
  }
};

const wordsOf = async (page) => {
  const { items } = await page.getTextContent();
  const view = page.getViewport({ scale: 1 });

  return items
    .filter((item) => typeof item.str === "string")
    .map((item) => {
      // Page coordinates, so that rotated pages read the right way up.
      const [x, y] = view.convertToViewportPoint(item.transform[4], item.transform[5]);
      return { text: item.str, x, y, w: item.width, h: item.height };
    });
};

const readPdf = async (buffer, { password } = {}) => {
  const started = Date.now();
  const pdf = await open(buffer, password);

  try {
    if (pdf.numPages > MAX_PAGES) throw tooLong();

    const pages = [];
    let words = 0;
    for (let number = 1; number <= pdf.numPages; number += 1) {
      pages.push(await wordsOf(await pdf.getPage(number)));
      words += pages.at(-1).length;
      if (words > MAX_WORDS || Date.now() - started > MAX_MILLISECONDS) throw tooLong();
    }

    if (!pages.some((page) => page.some(({ text }) => text.trim()))) {
      throw statementError(
        "SCANNED_PDF",
        "This PDF is a picture of a statement, so its text cannot be read. Download the statement from your banking app instead of scanning it.",
        415
      );
    }

    const table = tableFromPages(pages);
    if (!table) {
      throw statementError(
        "COLUMNS_NOT_FOUND",
        "We could not find the transaction table in this PDF. If your bank offers CSV or Excel, use that instead."
      );
    }
    return [table];
  } catch (error) {
    throw error?.statusCode ? error : unreadable();
  } finally {
    await pdf.loadingTask.destroy();
  }
};

export default readPdf;
