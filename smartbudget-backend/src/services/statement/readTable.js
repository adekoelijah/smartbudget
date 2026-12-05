// Turns an uploaded CSV or Excel file into rows of cells. The file is only ever
// held in memory.
import zlib from "node:zlib";
import ExcelJS from "exceljs";
import { parseString } from "fast-csv";

import statementError from "./statementError.js";

export const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_UNPACKED_BYTES = 20 * 1024 * 1024;
const MAX_TABLE_ROWS = 10_000;
const MAX_SHEETS = 10;

const unreadable = () => statementError("UNREADABLE_FILE", "We could not read this file. Download the statement from your bank again as CSV or Excel.");
const tooLarge = () => statementError("FILE_TOO_LARGE", "This statement is too large. Export a shorter period, up to 12 months.", 413);

const startsWith = (buffer, ...bytes) => bytes.every((byte, index) => buffer[index] === byte);

// An .xlsx file is a zip, and a few kilobytes can unpack to gigabytes. Every
// entry is unpacked here against a shared limit before the real reader sees it.
const assertSafeZip = (buffer) => {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw unreadable();

  const count = buffer.readUInt16LE(end + 10);
  let entry = buffer.readUInt32LE(end + 16);
  let left = MAX_UNPACKED_BYTES;

  for (let index = 0; index < count; index += 1) {
    if (buffer.readUInt32LE(entry) !== 0x02014b50) throw unreadable();
    const method = buffer.readUInt16LE(entry + 10);
    const packed = buffer.readUInt32LE(entry + 20);
    const local = buffer.readUInt32LE(entry + 42);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const data = buffer.subarray(start, start + packed);

    if (method === 0) left -= data.length;
    else if (method === 8) left -= zlib.inflateRawSync(data, { maxOutputLength: Math.max(1, left) }).length;
    else throw unreadable();
    if (left < 0) throw tooLarge();

    entry += 46 + buffer.readUInt16LE(entry + 28) + buffer.readUInt16LE(entry + 30) + buffer.readUInt16LE(entry + 32);
  }
};

const cellValue = (value) => {
  if (value === null || value === undefined) return "";
  if (value instanceof Date || typeof value === "number") return value;
  if (typeof value !== "object") return String(value);
  if (value.richText) return value.richText.map((part) => part.text).join("");
  if ("result" in value) return cellValue(value.result);
  if ("text" in value) return cellValue(value.text);
  return "";
};

const readWorkbook = async (buffer) => {
  try {
    assertSafeZip(buffer);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);

    return workbook.worksheets.slice(0, MAX_SHEETS).map((sheet) => {
      if (sheet.rowCount > MAX_TABLE_ROWS) throw tooLarge();
      const rows = [];
      sheet.eachRow({ includeEmpty: true }, (row, number) => {
        rows[number - 1] = Array.from(row.values.slice(1), cellValue);
      });
      return Array.from(rows, (row) => row ?? []);
    });
  } catch (error) {
    if (error.statusCode) throw error;
    if (error.code === "ERR_BUFFER_TOO_LARGE") throw tooLarge();
    throw unreadable();
  }
};

const decodeText = (buffer) => {
  if (startsWith(buffer, 0xff, 0xfe)) return buffer.subarray(2).toString("utf16le");
  const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
  if (text.includes("\u0000")) throw unreadable();
  return text;
};

// The separator that appears most in the first lines.
const delimiterOf = (text) => {
  const sample = text.split("\n", 40).join("\n");
  const count = (mark) => sample.split(mark).length;
  return [",", ";", "\t"].reduce((best, mark) => (count(mark) > count(best) ? mark : best));
};

const readCsv = (text) =>
  new Promise((resolve, reject) => {
    const rows = [];
    const stream = parseString(text, { headers: false, delimiter: delimiterOf(text), maxRows: MAX_TABLE_ROWS + 1 });
    stream
      .on("data", (row) => rows.push(row))
      .on("error", () => reject(unreadable()))
      .on("end", () => (rows.length > MAX_TABLE_ROWS ? reject(tooLarge()) : resolve([rows])));
  });

// The content decides the format; file names and MIME types are not trusted.
const readTables = async (buffer) => {
  if (!buffer?.length) throw statementError("EMPTY_FILE", "This file is empty.");
  if (buffer.length > MAX_FILE_BYTES) throw tooLarge();

  if (startsWith(buffer, 0x25, 0x50, 0x44, 0x46)) {
    throw statementError("UNSUPPORTED_FILE", "PDF statements are not supported yet. In your banking app, export the statement as CSV or Excel.", 415);
  }
  if (startsWith(buffer, 0xd0, 0xcf, 0x11, 0xe0)) {
    throw statementError("UNSUPPORTED_FILE", "This is an old or password-protected Excel file. Save it as .xlsx or CSV without a password.", 415);
  }

  return startsWith(buffer, 0x50, 0x4b) ? readWorkbook(buffer) : readCsv(decodeText(buffer));
};

export default readTables;
