# SmartBudget code review

Date: 2026-12-03. Branch reviewed: `main`, including the two uncommitted files in `SavingsGoals/`.
Status: **Phase 5. Fixes are on `code-review-fixes`; nothing has been pushed.** Sections 1-6 describe the code as first reviewed; section 7 onwards gives the outcome.

> This report describes unfixed security holes. Do not push it to a public repository before the Critical items are fixed.

## 1. Architecture

- `my-project/`: React 19 + Vite 8 single-page app, Tailwind 4, react-router 7, axios, recharts, jsPDF. Entry: `src/main.jsx` → `App.jsx`.
- `smartbudget-backend/`: Node (ESM) + Express 4 + Mongoose 8 (MongoDB), JWT access token plus refresh cookie, Google OAuth, Resend email, socket.io. Entry: `server.js` → `src/app.js`. Controllers live in `src/config/controllers/`.
- The access token is kept in `localStorage`; sessions are stored in a `Session` collection.
- Both are configured for Vercel. Money is stored as a JavaScript `Number` in naira. Plain JavaScript, no type checking.

## 2. Baseline results

Run on a copy of the project with Node 24.14.1 and npm 11.11.0. The server was not started and no database was contacted.

| Check | Frontend | Backend |
|---|---|---|
| Clean install (`npm ci`) | Pass | Pass (deprecation warnings) |
| Build, working tree | **Fail**: unterminated string, `SavingsGoalsPage.jsx:1717` | No build script |
| Build, last commit | Pass | n/a |
| Build, working tree with the duplicated tail removed | Pass | n/a |
| Lint | **Fail**: 99 errors, 4 warnings (69 unused variables, 15 set-state-in-effect, 9 impure render, 2 undefined names, 1 parse error, others) | No lint setup. Ad hoc ESLint: 5 undefined names, 2 unreachable blocks, 1 duplicate key, 23 unused variables |
| Type check | None (no TypeScript) | None |
| Tests | None exist | None exist |
| Module import | n/a | 8 files fail to import (all unused by the running app) |
| `npm audit` | 23: 1 critical, 16 high, 5 moderate, 1 low | 16: 2 critical, 7 high, 7 moderate |
| Frontend API calls against backend routes | 23 of 138 detected calls have no matching route (some are in unused files) | |

### How much was reviewed

- Read closely: authentication, sessions, transactions, budgets, dashboard, export, users, preferences, sockets, savings execution and goal logic, the frontend API and auth layer, and the budget, dashboard and report calculations.
- Read in part: savings schedules, challenges, plans and accounts; transaction and settings pages.
- Checked only by automated scans (lint, imports, route matching, query ownership search): auto-save, insight, milestone and calculation services, and most SmartSave UI components and utilities. Expect more findings there.

### How findings were confirmed

"Verified" means reproduced with an offline script or tool run. Everything else comes from reading the code.

## 3. Findings

Backend paths are relative to `smartbudget-backend/`, frontend paths to `my-project/`.

### Critical

| ID | Severity | File and line | Problem | Why it matters | Proposed fix |
|---|---|---|---|---|---|
| CR-01 | Critical | git history of `smartbudget-backend/.env` and `.env.development` (from commit `fb417ea2`) | The **current** `MONGO_URI` and `JWT_SECRET` were committed. A weak database password also appears in history and in comments in `.env`. A GitHub remote is configured. Verified. | Anyone with repository access can read or alter the database and forge tokens. | **You:** rotate the database password, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and as a precaution the Google and Resend keys. Purging history is a separate, destructive step (see decisions). |
| CR-02 | Critical | `src/routes/dashboardRoutes.js:100-105` | `GET /api/dashboard` filters on `userId`, which is not a schema field. Mongoose strips it, leaving an empty user filter. Verified. | Any logged-in user receives **every user's transactions and budgets** (within the date range for transactions). | Filter on `user: req.user._id`. Add a two-user isolation test. |
| CR-03 | Critical | `src/socket/socket.js:7-19` | No socket authentication, CORS `*`, and any client may `join` any user ID room. | An anonymous client can receive another user's transactions and analytics live. | Verify the JWT and session in the handshake, join the room on the server, restrict origins. |
| CR-04 | Critical | `src/config/controllers/authController.js:584, 664, 1009, 1080` | Code writes and queries `revoked`; the schema field is `isRevoked` / `isActive`. The password change and reset updates become empty. Verified. | Changing or resetting a password logs nobody out. A stolen session keeps working. | Use `isRevoked: true, isActive: false` and check both on refresh. |
| CR-05 | Critical | `src/services/emailService.js:40-60`; callers `authController.js:355, 811, 910` | No `from` address is ever passed (`EMAIL_FROM` is unused). Resend reports errors in the return value, which is ignored. | Verification and reset emails fail while the API reports success. New local users cannot sign in, since login requires verification. | Default `from` to `EMAIL_FROM`; throw when the response has `error`. |
| CR-06 | Critical | `src/services/refreshTokenInterceptor.js:58-230`, `src/services/api.js:612-722`, `src/main.jsx:27` | Two 401 interceptors both refresh. The second queues its own refresh request behind itself. Verified: a wrong-password login never settles. | Wrong password gives an endless spinner. An expired session takes the same path and hangs instead of redirecting. | Keep one interceptor and skip refresh for the auth endpoints. |
| CR-07 | Critical (uncommitted work) | `src/pages/SmartSave/components/SavingsGoals/SavingsGoalsPage.jsx:1717-2063` | A leftover fragment follows the final `export default`. Verified. | The frontend does not build, so it cannot be deployed. | Remove the lines after 1716. The result builds, with one unused-variable lint error at line 397. This is your edit, so I need your approval. |

### High

| ID | Severity | File and line | Problem | Why it matters | Proposed fix |
|---|---|---|---|---|---|
| H-01 | High | `src/config/controllers/transactionController.js:258` | `Object.assign(transaction, req.body)`. A user can change `user` and other fields. Verified. | Records can be pushed into another user's account. | Allow-list editable fields. |
| H-02 | High | `src/models/Transaction.js:5`, `src/models/Budget.js:5`, `transactionController.js:124-145` | No minimum, finiteness or precision rule on amounts. Negative transactions are accepted. Verified. | Totals and budgets can be corrupted. | Validate on server and schema: finite, above zero (budget limit zero or more), at most 2 decimals. |
| H-03 | High | `src/config/controllers/preferenceController.js:128-138` | `PATCH /api/preferences` with a key such as `__proto__.save` writes to the shared model prototype. Verified. | One user can break preference saving for everyone until restart. | Allow-list `section.field` keys. |
| H-04 | High | `src/config/controllers/savingExecutionController.js:402-436`, `savingExecutionService.js:1350` | Retry never checks ownership (`void userId`). | Any user can retry another user's failed savings execution. | Query by execution ID and user. |
| H-05 | High | `src/config/db.js:28` | Logs the full `MONGO_URI` when connection fails. | Database credentials end up in hosting logs. | Remove the log. |
| H-06 | High | `authController.js:376-383`; `transactionController.js:107`; `dashboardRoutes.js:192`; `budgetRoutes.js:49, 65` | Raw error messages, and on signup the whole error object, are returned to clients. | Leaks internals and gives unhelpful messages. | Pass errors to the central handler with safe messages. |
| H-07 | High | `src/pages/auth/AuthSuccess.jsx:63-123` | Google sign-in writes the token to `localStorage` but not to auth state, then navigates in-app. | The protected route still sees a logged-out user and sends them to login. | Set the token through the auth context. |
| H-08 | High | `src/services/authService.js:490` vs `smartbudget-backend/src/routes/authRoutes.js:81` | Frontend sends `PATCH` for password reset; backend accepts `POST`. Verified by route matching. | Password reset always returns 404. | Send `POST`. |
| H-09 | High | `src/App.jsx:479`, `SecuritySettings.jsx:227` | The page is rendered with no props, so `onChangePassword` is missing. | Changing password always says "currently unavailable". | Wire it to `PUT /auth/change-password` (CR-04 first). |
| H-10 | High | `src/pages/budgets/Budgets.jsx:90, 145`; `budgetController.js:10-22`; `transactionController.js:14-50` | Three different budget-to-transaction links. The UI sends `categoryKey`, which the server drops, so `category` stays `"expense"`. The page matches transaction category to budget **name**; the server matches to budget category and totals all time. | Server `spent` is normally 0, so dashboard and reports disagree with the Budgets page. | Pick one rule and period, store the category, compute in one place. **Needs decision.** |
| H-11 | High | `src/pages/budgets/Budgets.jsx:85-107, 264` | Submitting the edit form calls create. | Editing a budget makes a duplicate and inflates totals. | Call `updateBudget` when editing. |
| H-12 | High | `src/config/controllers/budgetController.js:61` | Deleting a budget also deletes all transactions with that category. | Silent, permanent loss of financial history. | Delete only the budget. **Needs decision.** |
| H-13 | High | `savingExecutionController.js:95-436` vs `src/utils/response.js:149, 259` | Response helpers are called with positional arguments but expect an object. | Execution endpoints return `data: null`, and 400/401 cases become 500. | Call the helpers correctly. |
| H-14 | High | `src/routes/savingsRoutes.js`; `savingExecutionService.js:1273` | No contribution route is mounted, and nothing calls the due-execution processor. | Goal progress and account balances have no way to increase, manually or automatically. | This is unfinished feature work, not a small fix. **Needs decision.** |
| H-15 | High | `savingsChallengeController.js:998-1028`, `savingsChallengeService.js:1756-2025` | Challenge contributions trust any `contributionId` and `amount`; only an immediate repeat is detected. | Progress and completion can be faked or double counted. | Require an owned, completed contribution and take the amount from it, with a unique record per application. |
| H-16 | High | All money models; for example `savingAccountService.js:1198`, `savingExecutionService.js:162, 1103, 1170`, `analyticsService.js:6-39` | Money is stored and summed as floating point naira with inconsistent rounding. Verified: `0.1 + 0.2` gives `0.30000000000000004`. | Totals drift, and equality or "target reached" checks can fail by a fraction. | A shared money module using integer kobo for all arithmetic, with the API unchanged. Converting stored data needs a migration. **Needs decision.** |
| H-17 | High | `src/config/controllers/userController.js:140-175` | Email can be changed with no password check or re-verification. | A stolen token becomes a permanent account takeover. | Require the password and verify the new address. Changes behaviour, so **needs decision.** |
| H-18 | High | both `package.json` files | Known vulnerabilities, including `mongoose`, `multer`, `proxy-addr`, `ws`, `axios`, `react-router`. `xlsx` has no fix and nothing imports it. | Several are reachable denial of service or injection issues. | Apply non-breaking updates, then retest. Remove `xlsx`. |

### Medium

| ID | Severity | File and line | Problem | Why it matters | Proposed fix |
|---|---|---|---|---|---|
| M-01 | Medium | `rateLimitMiddleware.js:3, 22`, `authRoutes.js:59, 75, 81` | Key `forgot-password` does not match `forgotPassword`, so it gets 100/min. Reset and refresh are unlimited. The in-memory store is per instance. | Email flooding and brute force. | Fix the key, add limits; a shared store for serverless. |
| M-02 | Medium | `authController.js:128-272`, `authRoutes.js:50-51` | OAuth has no `state`; access token is put in the URL; `redirect_uri` is hardcoded at line 184; auth codes are logged; `email_verified` is not checked; an existing password account is switched to Google. | Login CSRF, token leakage, broken local sign-in, users losing password login. | Add `state`, use the env value, stop logging, link accounts safely. Token-in-URL change needs both apps. |
| M-03 | Medium | `authController.js:422-453, 881-887` | Responses before the password check reveal whether an account exists, is unverified or uses Google. | Account enumeration. | Check the password first; use generic replies. |
| M-04 | Medium | `authController.js:714-726, 367` | The resend cooldown sits in the verify handler; the verify link returns raw JSON and the redirect below is unreachable. | A fresh link clicked within a minute fails; users land on JSON. | Move the cooldown to resend; redirect to `/email-verified`. |
| M-05 | Medium | `src/models/User.js:19, 31`, `authController.js:376` | Names allow only A–Z. | "Mary-Jane", "O'Brien" or "Adé" get a 500 on signup. | Allow letters, marks, spaces, hyphens and apostrophes; return 400. |
| M-06 | Medium | `notificationController.js:533-714`, `src/models/User.js` | `notificationSettings` is not in the schema. | Notification settings look saved and are discarded. | Add the schema field. |
| M-07 | Medium | `services/userService.js` (avatar, notifications, password, delete), `emergencyFundService.js:5-11`, `smartSaveService.js:782-962`, `pages/dashboard/services/transactionService.js:170`, `Dashboard.jsx:479` | Calls to routes that do not exist, and a button to a page that does not exist. | Features fail with 404. | Fix the paths where a route exists; hide or build the rest. **Needs decision.** |
| M-08 | Medium | `userController.js:215-230`, `uploadMiddleware.js:3` | Memory storage has no filename, and nothing stores the file. | Avatar upload "succeeds" with `/uploads/undefined`. | Needs a storage service. **Needs decision.** |
| M-09 | Medium | `src/routes/budgetRoutes.js:19-67` | `/sync` and `/recalculate` use names that are never imported. Verified by lint. | Both always fail. | Import and share one recalculation, or remove. |
| M-10 | Medium | `transactionController.js:134-222`, `savingGoalService.js:966-1046` | Multi-step writes have no database transaction. A budget update failure after a saved transaction returns 500. | Users retry and create duplicates; totals go stale. | Use a transaction, or make follow-up work non-fatal. |
| M-11 | Medium | `FinancialEngine.js:133-137`, `dashboardController.js:30-44`, `analyticsService.js:20` | Previous month breaks in January; the backend ignores year; monthly chart merges the same month from different years. | Wrong trends and totals. | Use year-month keys with correct rollover, and add boundary tests. |
| M-12 | Medium | `Transactions.jsx:64, 121`, `TransactionModal.jsx:78`, `FinancialEngine.js:160`, `Reports.jsx:65-67` | "Today" comes from UTC; periods use mixed local and server time; "month" is a rolling 30 days that includes future dates. The saved timezone preference is not used. | In Lagos, entries made just after midnight default to yesterday. Periods disagree between pages. | One date helper using the user's timezone. Whether "month" means calendar month **needs decision.** |
| M-13 | Medium | `TransactionModal.jsx:217`, `src/models/Transaction.js`, `AddTransaction.jsx:89-97` | `note` and `categoryKey` are sent but not stored. | User notes are silently lost. | Add the `note` field. |
| M-14 | Medium | `useDashboardSocket.js:145-245` vs `socket.js:17`, `transactionController.js:66-78` | Event names do not match in either direction. | Live updates never arrive. | Align names (with CR-03). |
| M-15 | Medium | `exportController.js:76-93`, `pages/dashboard/services/transactionService.js:38-53`, `Reports.jsx:107-116`, `Transactions.jsx:835-845` | CSV is unescaped in three places and none guard against spreadsheet formulas. | Broken columns; formula injection when opened in Excel. | One safe CSV helper per app. |
| M-16 | Medium | `exportController.js:12-39, 261-295`, `Reports.jsx:136` | Exports silently stop at 5,000 rows and total only those; bad dates cause 500; the end date excludes most of that day. The standard PDF font has no naira sign (not visually checked). | Reports can understate totals. | Aggregate totals in the database, flag truncation, validate dates, embed a font or write "NGN". |
| M-17 | Medium | `src/hooks/useBudgets.js:124-141` | Totals read `b.amount`; the field is `limit`. | Total budget shows 0 and remaining goes negative wherever this hook feeds the UI. | Use `limit`. |
| M-18 | Medium | `SavingAccount`, `SavingContribution`, `SavingExecution`, `AutoSave`, `SavingSchedule` models (for example `SavingSchedule.js:65`) | References name `SavingGoal` (and `SavingChallenge`, `BankAccount`); the registered model is `SavingsGoal`. Verified. | Populating these paths throws, breaking schedule and execution detail views. | Correct the `ref` names; remove or define `BankAccount`. |
| M-19 | Medium | `savingScheduleService.js:153-260`, `savingPlanService.js:629-646` | The request body is spread into new records. | Users can set status, progress and run dates directly. | Allow-list fields, as goal creation does. |
| M-20 | Medium | `savingExecutionService.js:961-1119` | With goal action `continue`, the update still requires current below target. | Contributions beyond the target always fail. | Apply that filter only when not continuing. |
| M-21 | Medium | `BillingSettings.jsx:24-80` | Hardcoded "Active" subscription and "Paid" invoices. | Users see billing records that do not exist. | Show an honest empty or "coming soon" state. **Needs decision.** |
| M-22 | Medium | `Transaction.js`, `Budget.js`, `transactionController.js:14-95`, `dashboardController.js:17` | No indexes; every list and total loads all of a user's rows; every write recalculates all budgets. | Slows steadily as data grows. | Add `{user, date}` and `{user, category}` indexes, aggregate in the database, then paginate. |
| M-23 | Medium | repository | No tests, no CI, no backend lint; frontend lint fails; `setup.sh` copies a backend `.env.example` that does not exist. | Regressions go unnoticed and a fresh setup fails. | Add test runners, backend lint, CI and env examples. |

### Low

| ID | Severity | File and line | Problem | Why it matters | Proposed fix |
|---|---|---|---|---|---|
| L-01 | Low | 21 backend files (about 8,200 lines) and 93 frontend files (about 35,000 lines) not imported from either entry point | Dead and half-built code, some of it broken (`BudgetVsActual.jsx` uses undefined names). | Misleads readers and hides real bugs. | Delete after you approve a list. |
| L-02 | Low | Many files, several over 2,000 lines; large commented-out blocks | Hard to review and change safely. | Higher defect rate. | Split gradually when files are touched. |
| L-03 | Low | Two transaction services, two `useUser` hooks, `AuthSucces.jsx` and `AuthSuccess.jsx`, per-controller response helpers | Duplication. | Fixes land in one copy only. | Consolidate. |
| L-04 | Low | 99 lint errors, including `HeroBackground.jsx:221-253`, `Testimonials.jsx:107-125` | Random values during render, state set in effects, unused names. | Flicker and extra renders. | Clean up in a separate batch. |
| L-05 | Low | `Dashboard` chunk 489 kB, `jspdf` 430 kB | Large downloads. | Slow first load on mobile. | Load PDF and chart code on demand. |
| L-06 | Low | `src/app.js` (`/api/db-test`), `server.js:10-11`, `authController.js:144-145`, `authRoutes.js:50` | Public diagnostic route and debug logging. | Noise and information exposure. | Remove. |
| L-07 | Low | `localStorage` token (`api.js`, `AuthProvider.jsx`) | Readable by any injected script. No `dangerouslySetInnerHTML` was found. | Raises the cost of any future XSS. | Consider an in-memory token with cookie refresh later. |
| L-08 | Low | `User.js:258-268`, `SavingExecution.js:547`, `transactionService.js:106-115` | Unreachable `passwordChangedAt`, duplicate `timestamps` key, unused helper that calls a missing route. | Latent bugs. | Fix or remove. |
| L-09 | Low | root docs, `README.md` files, `.gitignore` files | Boilerplate or empty READMEs; repeated ignore rules. | Poor onboarding. | Rewrite briefly. |

## 4. Summary

The committed frontend builds, but the app has serious problems: live secrets in git history, two ways to read other users' data (CR-02, CR-03), sessions that survive password changes, broken sign-up email, password reset and Google sign-in, a login screen that hangs on a wrong password, and budget figures that disagree between screens. There are no tests. Much of SmartSave is not finished: money cannot currently be added to a goal.

## 5. Planned fix order

Work happens on `code-review-fixes`, in small commits that name the issue ID, with tests and a build after each batch.

| Step | Items | Notes |
|---|---|---|
| 0 | CR-01 | Your action: rotate secrets. Do this now, before any code work. |
| 1 | CR-07, test setup | Unblock the build; add Vitest and a backend test setup with an in-memory MongoDB (new dev dependencies). |
| 2 | CR-02, CR-03, CR-04, H-01 to H-06 | Security and data isolation. |
| 3 | CR-05, CR-06, H-07, H-08, H-09 | Account flows. |
| 4 | H-10 to H-13, H-15, H-16 | Budgets and money, as decided below. |
| 5 | H-17, H-18 | Account hardening and dependency updates. |
| 6 | M-01 to M-23 | Medium items. |
| 7 | L-01 to L-09 | Cleanup, with approval before any deletion. |

## 6. Decisions needed from you

| # | Question | Recommendation |
|---|---|---|
| D1 | CR-07: may I remove the leftover fragment in `SavingsGoalsPage.jsx`, and commit your two uncommitted files as the first commit on the new branch? | Yes to both. |
| D2 | H-10: how do transactions belong to a budget, and over what period? | Match on a stored category key, per calendar month in the user's timezone. |
| D3 | H-12: should deleting a budget keep its transactions? | Keep them. |
| D4 | H-16: convert stored money to integer kobo now (needs a migration and a backup), or only make arithmetic exact in code? | Exact arithmetic in code first; migrate separately. |
| D5 | H-14: build contributions and scheduled execution? | Defer; it is a feature. |
| D6 | H-17: require password and re-verification to change email? | Yes. |
| D7 | M-07, M-08, M-21: build, hide or leave the unsupported features? | Fix simple path mismatches; leave the rest and show a clear message. |
| D8 | M-12: should "month" mean calendar month or last 30 days? | Calendar month. |
| D9 | CR-01: rewrite git history after rotation? It requires a force push and fresh clones. | Rotate first; rewrite only if the repository is or was shared. |
| D10 | L-01: delete unused files? | Later, from a list you approve. |

## 7. Status of each item

"Fixed" means changed and committed with the test suites passing. Not every fix has its own test; the notes say where it matters.

| ID | Status | Notes |
|---|---|---|
| CR-01 | **Needs your action** | Rotate the MongoDB password, `JWT_SECRET` and any other secret that was committed. Code cannot fix this. |
| CR-02 to CR-06 | Fixed | |
| CR-07 | Fixed | |
| H-01 to H-08 | Fixed | |
| H-09 | Fixed | New `SecuritySettingsContainer.jsx` connects the page. |
| H-10 to H-13 | Fixed | |
| H-14 | Deferred (D5) | Contributions and scheduled execution are unbuilt. See N-01. |
| H-15 | Fixed | A contribution must be yours, completed, and used once. Nothing in the running app can create one yet (H-14). |
| H-16 | Fixed in code | Arithmetic uses integer kobo. Stored values are still floating-point naira, and database `$inc`/`$sum` still work on them. Migration deferred (D4). |
| H-17 | Fixed | |
| H-18 | Mostly fixed | Remaining: backend production, 3 moderate (`qs` inside Express 4, `uuid` inside `exceljs`; the `uuid` fix is a breaking change). Frontend and backend dev tools: `ws` inside `socket.io-client` (the browser build uses the native WebSocket) and `minimatch`. |
| M-01 | Mostly fixed | Limits corrected and added. The store is still in memory, so each server instance counts separately. |
| M-02 | Fixed | Tested with Google stubbed. |
| M-03 | Mostly fixed | Login and forgot-password no longer reveal accounts. Resend-verification still answers differently for verified accounts. A locked account still says it is locked. |
| M-04 to M-06 | Fixed | |
| M-07 | Partly fixed | Fixed the analytics button and avatar request method; emergency fund calls now say the feature is unavailable. Still missing on the server: emergency fund, goal summary/contributions/history/eligibility, account deletion, transaction import. Some unused service files still call missing routes. |
| M-08 | Labelled (D7) | Avatar upload now answers "not available yet". It needs a storage service. |
| M-09 | Fixed | |
| M-10 | Fixed | |
| M-11 to M-13 | Fixed | The app uses the browser's local date; server-side budget months use the saved timezone. |
| M-14 | Fixed | Not tried end to end in a browser. |
| M-15 to M-19 | Fixed | |
| M-20 | Changed, not testable | Execution creation fails before reaching this code (N-01). |
| M-21 | Labelled (D7) | A banner says billing is unavailable and the data is sample data. |
| M-22 | Partly fixed | Indexes added. Transaction lists are still unpaginated and each write still recalculates all of a user's budgets. |
| M-23 | Fixed | Tests, backend lint, CI workflow, backend env example. The workflow has not run on GitHub yet. `my-project/.env.example` is still ignored by git, so a fresh clone has none. |
| L-01 | **Needs your approval** (D10) | Nothing deleted. List in section 11. |
| L-02, L-03 | Deferred | Refactoring, best done as files are touched. |
| L-04 | Mostly fixed | Lint: 0 errors, 21 warnings (state set in effects, fast-refresh, hook dependencies). |
| L-05 | Deferred | Large PDF and chart bundles. |
| L-06 | Partly fixed | Debug logging removed. `/api/db-test` kept in case monitoring uses it: **needs decision**. |
| L-07 | Deferred | Token storage redesign. |
| L-08 | Fixed | |
| L-09 | Deferred | Documentation. |

### Found during the fixes

| ID | Severity | Problem | Status |
|---|---|---|---|
| N-01 | High | `savingExecutionService` and the `SavingExecution` model disagree: the model requires `idempotencyKey`, `scheduledFor`, `sourceType` and `executionType` and uses different status names, so creating an execution always fails. | Deferred with H-14 (D5). |
| N-02 | Low | Unused modules that cannot load: `savingOrchestratorService.js` (missing export), `services/transactionService.js` (`axios` not installed), `export/csvStreamer.js` (`csv-stringify` not installed), `routes/securityRoutes.js` (missing imports). | Part of L-01. |

## 8. Changes in behaviour

Check these before deploying.

- **Deploy the backend and frontend together.** Google sign-in now returns the token after `#`, and live updates use the corrected socket handshake and events.
- `GOOGLE_REDIRECT_URI` must be the exact callback address in each environment. The token exchange no longer uses a hardcoded one, and sign-in must start and finish on the same API host.
- `EMAIL_FROM` must be a sender your email provider has verified.
- Changing or resetting a password signs out every session.
- Budget "spent" counts the current calendar month. Deleting a budget keeps its transactions. The reports "month" filter is also the calendar month.
- Amounts that are zero, negative or have more than two decimals are rejected.
- Changing email needs the password, and takes effect after the new address is confirmed. Google accounts cannot change it.
- Linking Google to a verified password account keeps the password. Linking to an unverified one removes it.
- Failed sign-ins give one generic message. Password, reset, refresh and profile requests are rate limited.
- Dashboard totals go by transaction date. Analytics month labels include the year. PDF exports write "NGN".
- Signup succeeds with a warning if the verification email cannot be sent.

## 9. Verification

| Check | Result |
|---|---|
| Backend tests (in-memory MongoDB; email and Google stubbed) | 50 of 50 pass |
| Frontend tests | 11 of 11 pass |
| Frontend build | Pass |
| Lint | Backend clean; frontend 0 errors, 21 warnings |

Not done: the app was not run in a browser, so the changed screens (budget editing, email change, billing banner, live updates) need a manual pass. No real database, email or Google account was used. There is no type checking.

Another working session was editing the savings goals page on this branch at the same time. Its changes are uncommitted and are not covered by this report. One commit (`2a8f74b8`) picked up three of its files by mistake; the next commit (`b05dbfb4`) takes them out again. Squash the two if you tidy history before pushing.

## 10. Recommended next steps

1. Rotate the committed secrets (CR-01). Consider rewriting history only if the repository is or was shared (D9).
2. Click through sign-up, sign-in with Google, password reset, budgets, email change and exports on a staging copy.
3. Check the production environment variables against `smartbudget-backend/.env.example`, then deploy both apps together.
4. Review and commit the savings goals work separately.
5. Build contributions and scheduled execution, starting with N-01 (H-14).
6. Back up the database, then migrate money to integer kobo (D4).
7. Approve the deletion list below.
8. Paginate transactions, use a shared rate-limit store, add avatar storage, and clear the remaining lint warnings.

## 11. Files not imported by either app (for L-01 approval)

Produced by following imports from `server.js` and `src/main.jsx`. Test files and the savings goals folder are left out. Check anything loaded by a path built at run time before deleting.

### Backend (21)

- src/config/controllers/savingContributionController.js
- src/config/controllers/savingsController.js
- src/config/controllers/securityController.js
- src/constants/emergencyFundConstants.js
- src/middleware/roleMiddleware.js
- src/models/SavingMilestone.js
- src/routes/savingContributionRoutes.js
- src/routes/securityRoutes.js
- src/services/ai/financialAnalyzer.js
- src/services/dashboardService.js
- src/services/emergencyFundService.js
- src/services/export/csvStreamer.js
- src/services/export/excelExporter.js
- src/services/export/pdfReport.js
- src/services/savingMilestoneService.js
- src/services/savingOrchestratorService.js
- src/services/savingService.js
- src/services/transactionService.js
- src/utils/savingsCalculator.js
- src/utils/savingsHelpers.js
- src/utils/savingsValidators.js

### Frontend (90)

- src/components/dashboard/BudgetProgress.jsx
- src/components/dashboard/GoalCard.jsx
- src/components/dashboard/InsightsPanel.jsx
- src/components/finance/BudgetCard.jsx
- src/components/finance/InsightCard.jsx
- src/components/finance/TransactionTable.jsx
- src/components/landing/CompanyLogos.jsx
- src/components/landing/FeatureCard.jsx
- src/components/landing/StatCounter.jsx
- src/components/layout/MainLayout.jsx
- src/components/layout/Navbar.jsx
- src/components/layout/Sidebar.jsx
- src/components/ui/BudgetCard.jsx
- src/components/ui/ChartCard.jsx
- src/components/ui/CommandPalette.jsx
- src/components/ui/StatCard.jsx
- src/components/ui/ToastContainer.jsx
- src/context/SmartSaveContext.jsx
- src/data/navItems.js
- src/hooks/useFinanceAI.js
- src/hooks/useGoals.js
- src/hooks/useNotifications.js
- src/hooks/useRealtimeDashboard.js
- src/hooks/useSavingPlan.js
- src/hooks/useSavingsForecast.js
- src/hooks/useSavingStats.js
- src/hooks/useScrollSpy.js
- src/hooks/useTheme.js
- src/pages/auth/AuthSucces.jsx
- src/pages/dashboard/AnalyticsGrid/BudgetVsActual.jsx
- src/pages/dashboard/AnalyticsGrid/CategoryChart.jsx
- src/pages/dashboard/AnalyticsGrid/PieChart.jsx
- src/pages/dashboard/AnalyticsGrid/TrendChart.jsx
- src/pages/dashboard/components/BalanceCard.jsx
- src/pages/dashboard/engine/InsightEngine.js
- src/pages/dashboard/hooks/useTransactions.js
- src/pages/dashboard/section/MoneyMovementPanel.jsx
- src/pages/dashboard/section/NotificationCenter.jsx
- src/pages/dashboard/section/Transaction.jsx
- src/pages/dashboard/section/TransactionHistory.jsx
- src/pages/dashboard/services/dashboardService.js
- src/pages/Insights.jsx
- src/pages/settings/components/sections/components/DeviceSessionCard.jsx
- src/pages/settings/components/sections/components/LoginActivity.jsx
- src/pages/settings/components/sections/components/NotificationBanner.jsx
- src/pages/settings/components/sections/components/NotificationBell.jsx
- src/pages/settings/components/sections/components/NotificationEmptyState.jsx
- src/pages/settings/components/sections/components/NotificationItem.jsx
- src/pages/settings/components/sections/components/NotificationSkeleton.jsx
- src/pages/settings/components/sections/components/notificationTypes.js
- src/pages/settings/components/sections/components/ProfileHero.jsx
- src/pages/settings/components/sections/components/SecurityOverview.jsx
- src/pages/settings/hooks/useNotificationSettings.js
- src/pages/settings/hooks/useSecuritySettings.js
- src/pages/SmartSave/components/SavingsChallenges/ChallengeProgress.jsx
- src/pages/SmartSave/components/SavingsForecast/SavingForecastPage.jsx
- src/pages/SmartSave/components/SavingsForecast/SavingsForecastEmptyState.jsx
- src/pages/SmartSave/components/SavingsForecast/SavingsForecastErrorState.jsx
- src/pages/SmartSave/components/SavingsForecast/SavingsForecastSkeleton.jsx
- src/pages/SmartSave/components/SavingsForecast/SavingsForecastSummary.jsx
- src/pages/SmartSave/components/SavingsForecast/SavingsGoalForecast.jsx
- src/pages/SmartSave/components/SavingsForecast/SavingsProjectionChart.jsx
- src/pages/SmartSave/components/SavingsOverview.jsx
- src/pages/SmartSave/components/SavingsPlan/SavingPlanStats.jsx
- src/pages/SmartSave/components/SavingsPlan/SavingPlanTimeline.jsx
- src/pages/SmartSave/components/shared/SavingsAmount.jsx
- src/pages/SmartSave/components/shared/SavingsBadge.jsx
- src/pages/SmartSave/components/shared/SavingsProgressBar.jsx
- src/pages/SmartSave/components/shared/SavingsStat.jsx
- src/pages/transactions/components/TransactionFilters.jsx
- src/pages/transactions/components/TransactionHeader.jsx
- src/routes/AppRoutes.jsx
- src/routes/PublicRoute.jsx
- src/services/aiAlertEngine.js
- src/services/analyticsService.js
- src/services/profileService.js
- src/services/realtimeService.js
- src/services/refreshTokenInterceptor.js
- src/services/securityService.js
- src/services/testimonialService.js
- src/socket/socket.js
- src/utils/analytics.js
- src/utils/budget.js
- src/utils/dashboardAggregator.js
- src/utils/insights.js
- src/utils/smartSave/emergencyFund.js
- src/utils/smartSave/safeToSave.js
- src/utils/smartSave/savingsCalculations.js
- src/utils/smartSave/savingsForecast.js
- src/utils/tokenManager.js
