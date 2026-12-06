# SmartBudget: Savings Goals, Scenario Lab, AI Coach & Auto-Save
## Build prompts for Claude Code (production, fintech-grade)


## PROMPT 0: Master context (paste at the start of every session)

```
You are a senior full-stack engineer at a regulated Nigerian fintech, working on SmartBudget,
a production personal-budgeting web app (React.js + Tailwind CSS frontend). Real users and real
financial data are involved. Work to bank-grade standards: correctness first, security second,
UX third, speed last. The full feature spec is in docs/specs/goals-feature.md. Read it before
any work.

CURRENT STATE OF THE APP (do not assume otherwise):
- Users can upload BANK STATEMENTS; this is the live source of income/spending data today.
- Mono bank linking is NOT enabled yet. Every Mono-dependent feature must sit behind a
  feature flag (default OFF) and a provider interface, so the app works fully without it.
- Currency: Nigerian Naira (NGN). Users' timezone: Africa/Lagos.

NON-NEGOTIABLE ENGINEERING RULES
1. Money: store and compute ALL amounts as integers in kobo (minor units). Never use
   floating-point for stored money. Convert to naira only for display, with
   Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).
   Rounding: amounts the user must SAVE round UP (ceil) to the nearest naira; amounts shown as
   achieved round DOWN. Document every rounding decision in code comments.
2. Dates: store timestamps in UTC; compute calendar logic (due dates, "this month",
   countdowns) in Africa/Lagos. Use a proper date library; no hand-rolled month math.
3. All financial calculations live in ONE pure, framework-free module (the "goal engine")
   with exhaustive unit tests. UI and AI never do their own arithmetic.
4. The AI model NEVER calculates numbers. Code computes; AI only explains and recommends
   using numbers it is given. Validate AI output before showing it.
5. Ledger integrity: goal contributions are an APPEND-ONLY ledger. No hard deletes or
   in-place edits of money records; corrections are reversal entries with a reason.
   Every money-affecting write uses an idempotency key.
6. Security: every API route enforces authentication AND resource ownership (user can only
   touch their own goals). Validate every input server-side with a schema (e.g. zod).
   Rate-limit write and AI endpoints. No secrets in the frontend bundle. No PII, account
   numbers, statement contents or AI prompts in logs. Follow OWASP ASVS Level 2.
7. Privacy: comply with the Nigeria Data Protection Act 2023. Get explicit, revocable user
   consent before sending any (aggregated) financial data to the AI provider. Minimise data
   sent to the AI provider: aggregates only, never names, account numbers, BVN, or raw
   transaction narrations.
8. Untrusted input: bank statement narrations and user notes are untrusted. Never put them
   raw into an AI prompt (prompt-injection risk); if needed, sanitise, truncate and fence
   them as data.
9. Accessibility: WCAG 2.1 AA. Real <button>/<label>/<input>, visible focus, 4.5:1 text
   contrast, 44px touch targets, aria-labels on icon buttons, works at 360px width.
10. Every screen has loading (skeleton), empty, error and success states. No silent failures.
11. Do not break existing features (especially statement upload). Database migrations must be
    backward-compatible and reversible.
12. Before writing code in any phase: inspect the relevant code, then give me a short plan
    (files to add/change, schema changes, risks) and WAIT for my approval.
13. Finish each phase with: passing lint, type-check, unit + integration tests, and a summary
    of what changed, how to test it manually, and any follow-ups. One branch/PR per phase,
    conventional commit messages.
14. If anything in the spec is ambiguous or conflicts with the codebase, ask me. Never guess
    on money logic.

DESIGN SYSTEM ( Follow the app design pattern)

---

## PROMPT PHASE 0: Discovery and architecture plan (no code changes)

```
Phase 0: discovery only. Do NOT modify any files.

1. Explore the repo and report:
   - Frontend structure, routing, state management, data fetching, component conventions,
     existing Tailwind config and design tokens.
   - Backend: framework, database + ORM, auth/session approach, existing migrations, job
     scheduling (if any), email/notification capability, environment/secrets handling.
   - How bank statement upload works end to end: parsing, storage model for transactions,
     categorisation, which fields exist (date, amount, direction, narration, balance,
     category), and data quality issues.
   - Test setup (unit/integration/e2e), lint/type-check, CI.
   - How money is currently stored (kobo integers vs floats/decimals). If floats are used
     anywhere for money, flag it as a risk with locations.
2. Propose the architecture for the goals feature:
   - Data model (tables, columns, types, indexes, constraints) for: goals, goal_contributions
     (append-only ledger), save_schedules, coach_insights, ai_consents, notifications,
     audit_log, and a provider-agnostic "transaction source" abstraction where the
     statement-upload source and a future Mono source implement the same interface.
   - API endpoints list with request/response schemas and authZ rules.
   - Where the goal engine module lives and how frontend + backend share it.
   - Job runner choice for daily monitoring and scheduled saves.
3. List gaps, risks and questions for me.
Output a written plan only and wait for my approval.
```

---

## PROMPT PHASE 1: Goal engine, data model, create goal and goals overview

```
Phase 1: implement the goal engine, the goals data model, Create Goal and Goals Overview.
Follow the approved Phase 0 plan and the master rules.

A. GOAL ENGINE (pure TypeScript/JS module, all money in kobo, 100% branch coverage)
Functions:
- monthsBetween(today, deadline): fractional months = days / 30.4375. daysLeft integer.
- analyzeGoal(goal, context) returns:
  remaining = max(target - saved, 0)
  requiredMonthly:
    no interest: remaining / monthsLeft
    with annual rate r (monthly i = r/12, n = monthsLeft):
      max((target - saved*(1+i)^n) * i / ((1+i)^n - 1), 0)
  requiredWeekly = requiredMonthly / 4.348; requiredDaily = requiredMonthly / 30.4375
  inflation-adjusted target (optional): target * (1 + inflationRate)^(monthsLeft/12)
  progressPct = saved / target
  feasibility: ratio = requiredMonthly / freeSurplus, where
    freeSurplus = avgMonthlySurplus - sum(requiredMonthly of the user's other active goals)
    status: ratio <= 0.5 "comfortable"; <= 1.0 "tight"; > 1.0 "unrealistic";
    remaining == 0 "completed"; insufficient data "unknown"
  alternatives when tight/unrealistic:
    extendToMonths = ceil(remaining / (freeSurplus * 0.5))   // to become comfortable
    minimumMonths  = ceil(remaining / freeSurplus)
    reduceTargetTo = saved + freeSurplus * monthsLeft
- Edge cases (each must have a test): deadline today/past, target <= saved, zero/negative
  surplus, no statement data, very large amounts (up to ₦10bn), leap years, month-end dates.

B. SURPLUS FROM BANK STATEMENTS
- avgMonthlySurplus = average(income - spending) over the last 3–6 COMPLETE calendar months
  of uploaded statement data. Exclude transfers between the user's own accounts and
  reversals where detectable.
- Return a confidence level: "high" (6 months), "medium" (3–5), "low"/"unknown" (<3).
  The UI must say "Based on N months of statements" and prompt an upload when data is thin.
- Also return top spending categories (last 3 months average) for the AI coach later.

C. GOLDEN TESTS (must pass exactly)
- Target ₦1,200,000, saved ₦200,000, today 2026-12-06, deadline 2027-12-31, no interest:
  daysLeft 390; requiredMonthly = ceil to naira of 1,000,000 x 30.4375 / 390 = ₦78,045.
- Target ₦10,000,000, saved ₦2,000,000, contributing ₦250,000/month: 32 months to finish.
- Required ₦78,045/month vs free surplus ₦84,603 gives ratio 0.92, "tight".

D. API + DB
- Migrations for goals (id, user_id, name, target_kobo, starting_kobo, deadline, priority,
  category, annual_rate_bps, inflation_adjust, status, timestamps, soft-archive only).
- CRUD endpoints with ownership checks, zod validation (target > 0, deadline in future,
  name 1–60 chars, max 20 active goals per user), rate limiting, audit_log entries.

E. UI (React + Tailwind, using the master design tokens)
- Goals Overview: summary tiles (total saved/target, needed per month, avg surplus with
  "from N months of statements", plan health badge), goal cards (name, priority, saved of
  target, progress bar, monthly needed, time left, deadline, status badge, "View plan"),
  "+ New goal" button. Empty state that explains goals and links to statement upload.
- Create Goal: form (name, target, already saved, deadline or months slider 1–60,
  priority segmented control, optional interest rate, optional inflation adjustment) with a
  LIVE preview panel: per month/week/day, countdown, affordability meter + label + advice,
  alternatives, and a "How we worked it out" breakdown. Debounce recalculation; inline
  validation; format naira as the user types.
Deliver tests, a summary, and manual test steps. Stop for review.
```

---

## PROMPT PHASE 2: Contributions ledger, manual deposits and goal detail

```
Phase 2: append-only contributions ledger, manual deposits, progress tracking, Goal Detail.

A. LEDGER
- goal_contributions: id, goal_id, user_id, amount_kobo (positive), type
  ('starting'|'manual'|'scheduled'|'auto_debit'|'reversal'), source
  ('cash'|'bank_transfer'|'bonus_gift'|'other'|'mono'), note (max 140 chars, sanitised),
  occurred_on, created_at, created_by, idempotency_key (unique), reverses_id (nullable).
- saved = SUM(ledger) computed in the DB; never trust a client-sent total.
- No edit/delete endpoints. "Undo" creates a reversal entry with a required reason.
- POST /goals/:id/contributions requires an Idempotency-Key header; returns the same result
  on retry. Amount limits: min ₦100, max ₦100,000,000 per entry (configurable).
- Duplicate guard: if a manual deposit matches an uploaded-statement transaction (same
  amount ±0, date ±3 days), ask the user "Is this the same deposit?" before saving.

B. PROGRESS TRACKING (add to the goal engine, with tests)
- expectedByNow = starting + requiredMonthlyAtStart * monthsElapsed
- paceMonthly = average of actual contributions over the last 3 months (or since start)
- status: ahead / on_track (within ±5%) / slightly_behind (5–15%) / behind (>15%)
- projectedFinish = today + remaining / paceMonthly (or "Not at current pace" if pace = 0)
- gapToClose = max(requiredMonthlyNow - paceMonthly, 0)

C. UI
- Goal Detail: header (name, priority, deadline, days left, status badge), progress card
  (saved of target, %, remaining, needed for on time, actual pace, projected finish, gap),
  monthly contributions bar chart with dashed target line (accessible: data table
  fallback), quick "What if I save more?" slider, link to Scenario Lab.
- Add Money panel: amount, source chips, optional note, confirm step showing new total.
- Activity list: date, type badge (Auto / Manual / Start / Reversal), label, amount;
  paginated; reversal action with confirmation and reason.
Tests: ledger concurrency (two simultaneous deposits), idempotent retries, reversal maths,
authorisation (user B cannot read or write user A's goal). Stop for review.
```

---

## PROMPT PHASE 3: Scenario lab (what-if simulator)

```
Phase 3: Scenario Lab. Pure engine function + UI. No persistence except "Apply to plan".

A. ENGINE: simulate(plan, scenarios) where plan = { targetKobo, savedKobo, monthlyKobo,
salaryMonthlyKobo, deadlineMonths } and all scenarios are optional and combinable:
  1 extraMonthlyKobo              monthly += extra
  2 bonusKobo                     remaining -= bonus (lump sum now)
  3 missedMonths                  finishMonths += missed; also return catchUpPerMonth =
                                  missed * monthly / max(baselineMonths - missed, 1)
  4 raisePct + raiseSharePct      monthly += salary * raisePct * raiseSharePct (default 50%)
  5 costRisePct                   target *= (1 + costRisePct)
  6 startWithKobo                 saved = startWith
  7 weekly: true                  weekly deposit = monthly / 4, so 52 deposits a year:
                                  effective monthly = monthly * 13 / 12
Returns: finishMonths (ceil), finishDate, deltaVsBaseline, deltaVsDeadline, remaining,
effectiveMonthly, neededMonthlyForDeadline. Handles "never" (monthly = 0).

GOLDEN TESTS (base: target ₦10m, saved ₦2m, ₦250k/month, salary ₦800k, deadline 24 months)
  baseline 32 | +₦50k: 27 | ₦1m bonus: 28 | miss 2: 34 | +15% raise at 50% share: 26
  | cost +10%: 36 | start ₦500k: 38 | weekly: 30 | bonus + cost +10%: 32

B. UI: current-plan inputs; 7 scenario cards (checkbox to include, editable value, its own
"finish alone" result and delta badge sooner/later); results panel (combined finish date,
vs now, vs deadline, left to save, saving per month, needed for deadline); horizontal bar
chart of months-to-finish with deadline marker; "Apply to my plan" (confirmation modal,
writes an audited plan change) and "Clear scenarios". Coach summary text is template-based
in this phase (best lever, biggest risk); the AI version comes in Phase 4.
Stop for review.
```

---

## PROMPT PHASE 4: AI coach, daily monitoring and notifications

```
Phase 4: AI savings coach + daily monitoring + notifications. Server-side only.

A. AI PROVIDER LAYER
- A backend service (never called from the browser) using the Anthropic API.
  API key from the secrets manager / env, never logged. Model ids in config:
  default "claude-haiku-5-5" for alerts/summaries, "claude-sonnet-5-5" for chat follow-ups.
- Consent: an ai_consents record (granted_at, revoked_at, version). No consent means no AI
  call; show rule-based advice instead. Settings page lets the user revoke at any time.
- Input to the model = a minimal JSON "facts" object built by code: goal (name category,
  target, saved, deadline), engine analysis, progress tracking, top 5 spending categories
  (aggregates only), and simulate() results for 2–4 candidate recovery options computed by
  code. NO names, account numbers, raw narrations, or free-text notes.
- System prompt rules: use ONLY numbers in the facts; never invent or recalculate figures;
  plain English, short sentences; Nigerian context and naira; encouraging but honest; never
  recommend specific investment products, loans, betting or crypto; always end with
  "Guidance only, not professional financial advice."
- Structured output, validated with zod: { headline, summary, severity, recoveryPlans: [
  { id, title, tag, what, steps[3–5], resultText, optionRef } ], followUpQuestions[] }.
  Post-validation: every naira figure in the text must match a number in the facts
  (tolerance ₦1); otherwise discard and fall back to template advice. Log validation
  failures (without content).
- Resilience: timeouts (15s), 2 retries with backoff, circuit breaker, per-user daily
  call cap, response caching keyed on a hash of the facts (refresh at most daily or when
  the facts change). Track token usage and cost in metrics.
- Chat: "Ask the coach" endpoint with conversation history (last 10 turns), the same facts
  injected server-side, user questions length-limited and treated as untrusted. What-if
  questions are routed through simulate() first; the model explains the result.

B. DAILY MONITORING JOB (scheduled, idempotent, per-user batching, Africa/Lagos)
Triggers (each creates at most one open insight per goal per type):
- behind schedule (slightly_behind or behind)
- no contribution in 30+ days
- upcoming scheduled save due in ≤3 days AND latest known balance (from statements)
  < amount, or this month's spending is >20% above the 3-month average
- a scheduled/auto save failed
- goal completed (celebrate; suggest the next goal)
- data stale: latest statement older than 35 days (prompt a re-upload)
For each trigger: compute recovery options with the engine, generate the AI insight
(or template fallback), store it in coach_insights, notify.

C. NOTIFICATIONS
- In-app notification centre + email (respect user preferences, quiet hours 21:00–07:00,
  dedupe, unsubscribe link). No amounts in email subject lines.

D. UI
- Coach alert card on Goal Detail and on the "Coach, deposits & auto-save" screen: warning
  header, plain-language explanation, 2–3 recovery plan cards (title, tag, what, "How to do
  it" steps, result, "Use this plan" applies it with confirmation + audit), dark AI Coach
  side panel with chat, and a disclaimer.
Tests: facts builder excludes PII; validator rejects invented numbers; consent gating;
job idempotency (running twice creates no duplicates); fallback path when the AI is down.
Stop for review.
```

---

## PROMPT PHASE 5: Scheduled saves now, Mono linking and auto-debit later (behind flags)

```
Phase 5: scheduled saving. Mono is NOT enabled yet; build it so it switches on later with
configuration, not a rewrite.

A. NOW (no Mono): "Scheduled save" = reminder-based
- save_schedules: goal_id, amount_kobo, frequency ('weekly'|'monthly'), day, next_due_on,
  status ('active'|'paused'|'cancelled'), mode ('reminder'|'auto_debit'), timestamps.
- On the due date: notify "₦X is due for <goal>". One tap = "I've saved it", which creates
  a manual ledger entry (idempotent per schedule+due date). If not confirmed within 3
  days, raise the "missed" trigger for the coach.
- Controls: pause/resume, edit amount/day, stop automatically when the goal is reached,
  reminder 2 days before.

B. LATER: Mono (all code behind MONO_LINKING_ENABLED and MONO_DIRECT_DEBIT_ENABLED,
default false)
- Implement MonoTransactionSource behind the same TransactionSource interface as statement
  uploads; de-duplicate against statement transactions.
- Direct Debit design (scaffold + tests, kept disabled):
  - Mandate lifecycle state machine: created → pending_authorisation → active →
    paused/cancelled/expired; store only Mono references, never full account numbers
    (last 4 digits for display).
  - Debit execution: scheduled job, one debit per schedule per due date (idempotency key =
    scheduleId + dueDate), pre-debit balance check (skip + alert if insufficient, if the
    user enabled that), retries only on retryable errors, max 2.
  - Webhooks: verify Mono's signature, reject replays (timestamp + event id store),
    process idempotently, update the ledger only on confirmed success.
  - Reconciliation job: compare Mono debit records with the ledger daily; alert on
    mismatch.
  - User controls: clear authorisation screen showing amount, frequency, start date, bank;
    cancel mandate at any time; email receipt for every debit.
- COMPLIANCE GATE: auto-debit pulls money into a SmartBudget-controlled account, which
  can make SmartBudget a holder of customer funds. Add a hard check that refuses to enable
  MONO_DIRECT_DEBIT_ENABLED unless a LICENSED_FUNDS_PARTNER config is set, and add a
  README note: requires legal/regulatory sign-off (CBN licensing or a licensed partner)
  before production use.

C. UI: Auto-save card (status badge Active/Paused, amount, schedule, source account masked,
next debit, toggles: remind 2 days before / skip and alert if balance too low / stop at
goal, pause/resume, edit), clearly labelled "Reminder mode" until auto-debit is enabled.
Stop for review.
```

---

## PROMPT PHASE 6: Production hardening (before launch)

```
Phase 6: production readiness review across the whole goals feature.
1. Security: re-audit every new endpoint for authN/authZ, input validation, rate limits,
   CSRF, mass-assignment, IDOR. Check security headers (CSP, HSTS, X-Content-Type-Options,
   frame-ancestors). Run dependency audit. Confirm no secrets/PII in logs, errors, or
   client bundles.
2. Data: verify kobo integers everywhere, DB constraints (amount > 0, FK, unique
   idempotency keys), indexes for goal and ledger queries, migration rollback tested.
3. Reliability: structured logging with request IDs, metrics (job duration/failures, AI
   latency/cost/validation failures, notification sends), alerts on job failure, graceful
   degradation when AI/email is down.
4. Privacy (NDPA 2023): consent records, data export and deletion for goal + coach data,
   retention policy for AI chat history (e.g. 90 days), privacy notice text for the AI
   feature.
5. Quality: e2e tests (Playwright) for create goal → add money → see progress → scenario
   → coach alert → apply plan; axe accessibility checks on every new screen; performance
   (goals page < 2s on 3G-fast, engine calls memoised).
6. Produce a launch checklist and a rollback plan. List any remaining risks.