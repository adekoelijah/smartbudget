# SmartBudget

Personal budgeting and savings app. Two independent npm projects in one repository:

| Folder | Stack |
|---|---|
| `my-project/` | React 19, Vite 8, Tailwind CSS v4, React Router 7, lucide-react. JavaScript, no TypeScript |
| `smartbudget-backend/` | Express, Mongoose 8, JWT sessions, socket.io. ES modules |

Both deploy to Vercel. See also `AUTHENTICATION.md` and `CODE_REVIEW.md`.

## Commands

Run inside the project folder.

| Task | Frontend | Backend |
|---|---|---|
| Develop | `npm run dev` (port 5173) | `npm run dev` (port 5000) |
| Test | `npm test` (vitest) | `npm test` (node:test, takes several minutes) |
| One test file | `npx vitest run <path>` | `node --test test/<name>.test.js` |
| Lint | `npm run lint` | `npm run lint` |
| Build | `npm run build` | none |

Before calling a change done, tests, lint and (frontend) build must pass. For UI changes, also check the page in a browser at phone, tablet and desktop widths.

## Setup and pitfalls

- Copy each `.env.example`. Never commit or print real `.env` values.
- Without `VITE_API_URL`, the frontend calls the **production** API. Set it for local work.
- MongoDB must be a replica set because the backend uses transactions. Tests start their own in memory (`test/support/server.js`), and must never touch a real database or send email.
- Browser origins must be listed in `CORS_ORIGINS`.
- On Windows, run vitest from a path with an upper-case drive letter (`C:\…`), or it fails with "failed to find the current suite".
- Vite will not start a second dev server for this project while one is running.

## Backend

- Layout under `src/`: `routes/` → `config/controllers/` (yes, controllers live under `config`) → `services/` → `models/`.
- Every query is scoped to `req.user._id`. Another user's record behaves as not found. `test/isolation.test.js` covers this.
- Update only an explicit list of allowed fields. Never copy `req.body` onto a document. Status changes go through their own endpoints.
- Errors carry `statusCode` and `code`, with a message a user can read. Invalid input is a 4xx, never a 500.
- Savings endpoints (`/api/savings/…`) answer `{ success, data, meta }`. Some older ones, such as `/api/transactions`, return the bare array or document.
- Savings money fields are Decimal128 and serialise as `{ "$numberDecimal": "…" }`. Transaction amounts are plain numbers.

### Money recorded on goals

Users record deposits and withdrawals through `/api/savings/goals/:goalId/entries` (`services/goalLedgerService.js`). Entries are never edited or deleted, only reversed. `currentAmount` changes only there and in the execution service. Totals over `SavingContribution` must use `SIGNED_AMOUNT`, or withdrawals count as savings.

### What the app does not do

Nothing in the repository runs saving plans, schedules or auto-saves on a timer, and no money is moved. UI text must not suggest otherwise.

## Frontend

- Page → hook (`src/hooks/`) → service (`src/services/`, using `api.js`). Components do not call axios.
- Keep rules and arithmetic in pure modules next to the page (`*View.js`, `*Form.js`) with tests beside them.
- Do money arithmetic in integer kobo with `src/utils/money.js`. Read Decimal128 values with `toAmount` from `SavingsForecast/forecast.js`.
- Do not add together amounts in different currencies.
- Reuse existing calculations (`forecastGoal`, `assessPlan`) so two pages cannot disagree.
- Never turn a failed request into an empty list. Show the error with a retry. (`transactionService.getTransactions` still does this; do not use it where it matters.)

## UI

The redesigned SmartSave pages (overview, goals, plans, forecast, insights, strategies) are the reference.

- Page on `bg-slate-50`, centred `max-w-*` container, one `h1` with a short description.
- Summary band on `bg-slate-950`; content in `rounded-3xl` bordered white cards.
- Buttons use `BUTTON` from `components/ui/buttonStyles.js`. Dialogs use `components/ui/Dialog.jsx`, mounted only while open.
- Size card grids by available space, `grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))]`, because the sidebar narrows tablets.
- Every page handles loading, error, out-of-date, empty and filtered-empty states.
- Filters and selections that should survive reload or Back live in URL search params.
- Controls are at least 40px tall, have visible focus and accessible names. Colour is never the only signal.
- Write plain labels that say what happens.

## Working style

- Read the related routes, services and models before changing a page. Several older screens call fields or endpoints that do not exist.
- Prefer deleting dead or duplicated code over wrapping it. Say what behaviour was removed.
- Keep files small and comments short, explaining why.
- Add a test for each bug fixed.
- Commit or push only when asked.
