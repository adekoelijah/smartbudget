// A PDF holds words at positions, not a table. This rebuilds the transaction
// table from where the words sit under the column headings.
import { columnsOf } from "./statementColumns.js";
import { parseDay } from "./statementValues.js";

// The order of the cells handed on, whatever order the bank prints them in.
const ROLES = ["date", "title", "debit", "credit", "amount", "direction", "currency", "balance"];
const HEADINGS = { date: "Date", title: "Description", debit: "Debit", credit: "Credit", amount: "Amount", direction: "Dr/Cr", currency: "Currency", balance: "Balance" };
const MONEY_ROLES = ["debit", "credit", "amount", "balance"];

const MONEY = /^[(+-]*\s*(₦|NGN|N)?\s*-?(\d{1,3}(,\d{3})+|\d+)\.\d{2}\)?-?(\s*(DR|CR)\.?)?$/i;
const LEADING_DATE = /^(\d{1,2}[/\-. ](\d{1,2}|[a-z]{3,9})[/\-. ,]+\d{2,4}|\d{4}-\d{2}-\d{2}|[a-z]{3,9} \d{1,2},? \d{4})(\s+\d{1,2}:\d{2}(:\d{2})?(\s*[ap]m)?)?(?=\s|$)/i;
// Text under a table that is not part of the last transaction.
const FOOTER = /\bpage \d+( of \d+)?$|^(opening|closing) balance|^totals?\b(?! ?energ)|computer.generated|end of statement/i;

// Words on one baseline, joined where only a space separates them.
const linesOf = (items) => {
  const lines = [];
  for (const item of items.filter(({ text }) => text.trim()).sort((a, b) => a.y - b.y || a.x - b.x)) {
    const line = lines.at(-1);
    if (line && Math.abs(item.y - line.y) <= Math.max(item.h, line.h) * 0.4) line.items.push(item);
    else lines.push({ y: item.y, h: item.h || 9, items: [item] });
  }

  return lines.map(({ y, h, items: words }) => {
    const phrases = [];
    for (const word of words.sort((a, b) => a.x - b.x)) {
      const last = phrases.at(-1);
      const gap = last ? word.x - last.end : Infinity;
      if (gap <= h * 0.45) {
        last.text += `${gap > h * 0.1 ? " " : ""}${word.text.trim()}`;
        last.end = Math.max(last.end, word.x + word.w);
      } else {
        phrases.push({ text: word.text.trim(), x: word.x, end: word.x + word.w });
      }
    }
    return { y, h, phrases };
  });
};

const headingOf = (phrases) => {
  if (phrases.length < 3) return null;
  const columns = columnsOf(phrases.map(({ text }) => text));
  if (!columns) return null;
  const roles = new Map(Object.entries(columns).map(([role, index]) => [index, role]));
  return phrases.map((phrase, index) => ({ ...phrase, role: roles.get(index) ?? null }));
};

// "Value" over "Date": a heading printed on two lines.
const stack = (upper, lower) => {
  const merged = upper.map((phrase) => ({ ...phrase }));
  for (const phrase of lower) {
    const above = merged.find((item) => phrase.x < item.end && phrase.end > item.x);
    if (above) Object.assign(above, { text: `${above.text} ${phrase.text}`, x: Math.min(above.x, phrase.x), end: Math.max(above.end, phrase.end) });
    else merged.push({ ...phrase });
  }
  return merged.sort((a, b) => a.x - b.x);
};

// { heading, size } when a heading starts at this line.
const headingAt = (lines, index) => {
  const single = headingOf(lines[index].phrases);
  const next = lines[index + 1];
  if (next && next.y - lines[index].y <= lines[index].h * 1.8) {
    const double = headingOf(stack(lines[index].phrases, next.phrases));
    // Two lines only when that explains more columns than one.
    const known = (heading) => heading?.filter(({ role }) => role).length ?? 0;
    if (known(double) > known(single)) return { heading: double, size: 2 };
  }
  return single ? { heading: single, size: 1 } : null;
};

const gapTo = (phrase, column) => Math.max(0, column.x - phrase.end, phrase.x - column.end);
const nearest = (phrase, columns) =>
  columns.reduce((best, column) => {
    const score = (item) => gapTo(phrase, item) * 1000 + Math.abs(phrase.x - item.x);
    return score(column) < score(best) ? column : best;
  });

// Figures may be aligned left, centred or right under their heading.
const offset = (phrase, column) =>
  Math.min(Math.abs(phrase.x - column.x), Math.abs(phrase.end - column.end), Math.abs(phrase.x + phrase.end - column.x - column.end) / 2);

const place = (cells, role, text) => {
  cells[role] = cells[role] ? `${cells[role]} ${text}` : text;
};

const cellsOf = (line, heading) => {
  const cells = {};
  const money = heading.filter(({ role }) => MONEY_ROLES.includes(role));

  for (const phrase of line.phrases) {
    const { text } = phrase;
    if (/^-+$/.test(text)) continue;

    if (MONEY.test(text) && phrase.end > money[0].x - line.h * 3) {
      place(cells, money.reduce((best, column) => (offset(phrase, column) < offset(phrase, best) ? column : best)).role, text);
      continue;
    }

    const column = nearest(phrase, heading);
    const date = LEADING_DATE.exec(text);
    if (date && column.role !== "title" && parseDay(date[0])) {
      // A second date (the value date) is left out.
      if (column.role === "date") place(cells, "date", date[0]);
      const rest = text.slice(date[0].length).trim();
      if (rest) place(cells, "title", rest);
    } else if (column.role === "direction" || column.role === "currency") {
      place(cells, column.role, text);
    } else if (column.role) {
      // Words that stray under the date or a figure belong to the narration.
      place(cells, "title", text);
    }
    // Anything under an unused heading, such as a reference or branch, is dropped.
  }
  return cells;
};

const hasMoney = (cells) => Boolean(cells.debit || cells.credit || cells.amount);
const onlyTitle = (cells) => Object.keys(cells).join() === "title";

// `pages` are arrays of { text, x, y, w, h }, with y growing down the page.
// Returns table rows like a spreadsheet's, or null when no heading is found.
export const tableFromPages = (pages) => {
  const preamble = [];
  const rows = [];
  let heading = null;
  let first = null;

  for (const items of pages) {
    const lines = linesOf(items);
    let last = null;
    // Narration printed just above the line that carries the date.
    let pending = null;

    for (let index = 0; index < lines.length; index += 1) {
      const found = headingAt(lines, index);
      if (found) {
        heading = found.heading;
        first ??= ROLES.filter((role) => heading.some((column) => column.role === role));
        index += found.size - 1;
        last = null;
        pending = null;
        continue;
      }

      const line = lines[index];
      if (!heading) {
        preamble.push(line.phrases.map(({ text }) => text));
        continue;
      }

      const cells = cellsOf(line, heading);
      const near = (other) => other && line.y - other.y <= line.h * 1.9;

      if (cells.date) {
        if (pending && !cells.title && line.y - pending.y <= line.h * 1.9) cells.title = pending.text;
        pending = null;
        rows.push(cells);
        last = { cells, y: line.y };
      } else if (hasMoney(cells)) {
        if (near(last) && !hasMoney(last.cells)) Object.assign(last.cells, { ...cells, title: [last.cells.title, cells.title].filter(Boolean).join(" ") });
        // Without a date this is a totals line, which the statement rules ignore.
        else rows.push(cells);
        last = near(last) ? { ...last, y: line.y } : null;
        pending = null;
      } else if (onlyTitle(cells) && !FOOTER.test(cells.title)) {
        if (near(last)) {
          place(last.cells, "title", cells.title);
          last.y = line.y;
        } else {
          pending = { text: cells.title, y: line.y };
        }
      } else {
        last = null;
        pending = null;
      }
    }
  }

  if (!first) return null;

  const mention = preamble.filter((line) => /currency/i.test(line.join(" ")));
  return [...mention.slice(0, 3), ...preamble.slice(-30), first.map((role) => HEADINGS[role]), ...rows.map((cells) => first.map((role) => cells[role] ?? ""))];
};
