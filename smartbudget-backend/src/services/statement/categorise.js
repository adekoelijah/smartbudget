// Suggests a category from words in the narration. Plain, ordered rules so that
// a suggestion can always be explained, and the user can change any of them.
// The names match the transaction form in the frontend.

const rules = (list) => list.map(([category, words]) => [category, new RegExp(`\\b(${words})`, "i")]);

const EXPENSE = rules([
  ["Savings", "piggyvest|piggy ?vest|cowrywise|savings\\b|target ?save|safe ?lock|fixed deposit|ajo\\b|esusu"],
  ["Bills", "bank charge|sms (alert|charge)|stamp duty|maintenance fee|vat\\b|commission|levy|airtime|data\\b|mtn\\b|glo\\b|airtel|9mobile|dstv|gotv|startimes|internet|spectranet|insurance"],
  ["Utilities", "electric|ikedc|ekedc|aedc|phed|ibedc|kedco|eedc|bedc|prepaid meter|power\\b|water (bill|rate)|waste|lawma|cooking gas"],
  ["Rent", "rent\\b|landlord|house lease|service charge"],
  ["Transport", "uber|bolt\\b|indrive|fuel|petrol|diesel|filling station|nnpc|oando|transport|toll\\b|airline|air peace|ibom air|flight"],
  ["Health", "pharm|hospital|clinic|medic|diagnos|laboratory|hmo\\b|dental|optical"],
  ["Education", "school|tuition|universit|college|polytechnic|waec|jamb|udemy|coursera"],
  ["Entertainment", "netflix|spotify|showmax|cinema|youtube|bet9ja|sportybet|1xbet|betking|betway|lottery|playstation"],
  ["Food", "restaurant|food|eatery|chicken republic|kfc\\b|domino|pizza|supermarket|shoprite|spar\\b|grocer|market\\b|chowdeck|glovo|kitchen|bakery"],
  ["Shopping", "jumia|konga|temu\\b|aliexpress|amazon|boutique|fashion|cloth|shoe|electronics"],
]);

const INCOME = rules([
  // Money coming back is not earnings.
  ["Refund", "reversal|reversed|refund|rvsl"],
  ["Savings", "piggyvest|piggy ?vest|cowrywise|savings withdrawal|safe ?lock"],
  ["Salary", "salary|salaries|payroll|wages?\\b|sal\\b|stipend"],
  ["Investment", "interest|dividend|investment|treasury"],
  ["Freelance", "freelance|upwork|fiverr|payoneer|contract fee"],
  ["Business", "sales\\b|invoice|settlement|merchant"],
  ["Gift", "gift"],
]);

const categorise = (title, type) => (type === "income" ? INCOME : EXPENSE).find(([, pattern]) => pattern.test(title))?.[0] ?? "Other";

export default categorise;
