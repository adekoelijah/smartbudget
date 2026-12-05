import { listEntries, presentEntry, recordEntry, reverseEntry } from "../../services/goalLedgerService.js";

const toInteger = (value, fallback, max) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? Math.min(number, max) : fallback;
};

export const getGoalEntries = async (req, res) => {
  const { entries, pagination } = await listEntries({
    userId: req.user._id,
    goalId: req.params.goalId,
    page: toInteger(req.query.page, 1, 100000),
    limit: toInteger(req.query.limit, 20, 100),
  });

  res.json({ success: true, data: entries.map(presentEntry), meta: { pagination } });
};

export const createGoalEntry = async (req, res) => {
  const { type, amount, date, note } = req.body ?? {};
  const idempotencyKey = req.get("Idempotency-Key") ?? req.body?.idempotencyKey;
  const { entry, created } = await recordEntry({
    userId: req.user._id,
    goalId: req.params.goalId,
    input: { type, amount, date, note, idempotencyKey },
  });

  res.status(created ? 201 : 200).json({ success: true, data: presentEntry(entry) });
};

export const reverseGoalEntry = async (req, res) => {
  const entry = await reverseEntry({ userId: req.user._id, goalId: req.params.goalId, entryId: req.params.entryId });

  res.json({ success: true, data: presentEntry(entry) });
};
