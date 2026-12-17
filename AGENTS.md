# Submeter

Submeter is Meterline’s free, no-login LLM cost estimator. Ship the six required MVP features before bonus work.

## Read before changing behavior

- **Implementation.** Read the relevant section of [`.scratch/SPEC.md`](.scratch/SPEC.md) before changing the editor, pricing and routing, intake, security, storage, email, or public reports. It owns the detailed contracts and acceptance cases.
- **Submission.** Read [`.scratch/assignment.md`](.scratch/assignment.md) before changing scope, CI, release checks, or deliverables. It owns the rubric, file formats, and test minimums. The spec owns Submeter’s agreed implementation choices.

## Cost engine and reports

- Use one pure, deterministic TypeScript engine with `decimal.js-light` for browser previews and server-side publication. Round money only for display. Use unrounded amounts for ranking and CTA thresholds.
- Trace rates to official provider prices and recommendations to task-specific evidence. Credit supported levers only. Show zero savings when the incumbent wins.
- Choose the plan first, then attribute replacement or routing, batch, and caching through adjacent waterfall stages. The signed contributions must reconcile to baseline minus optimized spend. Show the hypothetical 20% Meterline commitment separately.
- Default routing **ON** for eligible lines with a one-click opt-out. Label the easy-traffic split and pre-inference confidence gate as assumptions. Apply routing savings only when the routed plan wins.

## Intake and provider boundaries

- Use an LLM only in `POST /api/intake`. Call Gemini 3.5 Flash-Lite through `@google/genai` with `store: false`. Zod-validate structured output, mark inferences, and let the visitor review and edit before calculation.
- Preserve manual entry on timeout, invalid output, quota, or provider failure. The full manual flow, including reports and lead actions, must work with AI disabled or capped.
- Run all LLM, Supabase, and email calls in server-only modules. Keep secrets out of client bundles and Git. Select email through `EMAIL_PROVIDER=off|ses|brevo`.
- Apply `GEMINI_TIER=free|paid` to both credentials and the disclosure shown before submission. Gate by supported region server-side. Free intake is unavailable in the EEA, UK, and Switzerland. Bypass the country-header check only in local development.

## Write routes and abuse controls

- Expose exactly three write routes: `POST /api/intake`, `POST /api/reports`, and `POST /api/leads`. Zod-validate each body and use idempotency keys for intake dispatch, report publication, and lead actions or delivery.
- Return a stable JSON error code and safe message. Use HTTP `400` for invalid input, `413` for payload limits, `429` for rate limits, `502` for provider failure, `503` for capped or unavailable service, and `504` for timeout. Use `404` for a missing or expired report and `409` for version or idempotency conflicts per the spec.
- Before parsing, enforce byte caps of 24 KiB for intake, 16 KiB for publication, and 8 KiB for leads. Also cap intake descriptions at 3,000 Unicode characters. Apply Postgres per-action IP limits keyed by an HMAC of the trusted Vercel client IP.
- Enforce a global rolling 24-hour **$5** Gemini ceiling in Postgres across instances and tiers. Atomically reserve **$0.318323** before each attempt, settle from validated usage, and retain uncertain holds until reconciled. Fail closed before dispatch if the ledger is unavailable.

## Public data

- Recompute and save an immutable snapshot on publication. Render `/r/[id]`, its metadata, and its OG image through the same explicit allowlist DTO.
- Exclude all PII, including email, company, role, spend band, and raw descriptions. Enforce the **90-day expiry** on page and image reads. Serve a dynamically generated OG card and Twitter/X tags from the snapshot.

## Engineering gates

- Require TypeScript `strict: true` and `noUncheckedIndexedAccess: true`. Ban `any` and `@ts-ignore`. Use `unknown` with narrowing at external boundaries.
- Mount dev-only tools such as Agentation strictly inside `process.env.NODE_ENV === "development"`.
- Before every commit, run all three from the repository root with Bun and wait for them to pass.

  ```sh
  bun run lint
  bun run typecheck
  bunx --no-install vitest run
  ```

- The type-check script generates Next.js route types before `tsc --noEmit` so it also works on a fresh checkout.
- Use only these Conventional Commit prefixes: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`. Preserve meaningful commits on at least five distinct assignment days.

## Submission gate

- On deployed landing and report pages, verify Lighthouse Mobile **Performance ≥ 85**, **Accessibility ≥ 90**, and **Best Practices ≥ 90**.
- Keep `.github/workflows/ci.yml` running lint, type checks, and tests on every push to `main`. Require green checks on the submission commit and at least eight tests, with five engine tests (including no double-counting) and two intake-output validation tests.
- Include exactly these 13 required root Markdown paths in the submission checklist.

  |                     |                             |                      |
  | ------------------- | --------------------------- | -------------------- |
  | `README.md`         | `ARCHITECTURE.md`           | `BUILD_LOG.md`       |
  | `RETRO.md`          | `TESTS.md`                  | `PRICING_SOURCES.md` |
  | `MODEL_TIERS.md`    | `PROMPTS.md`                | `GTM.md`             |
  | `UNIT_ECONOMICS.md` | `CUSTOMER_CONVERSATIONS.md` | `LANDING_COPY.md`    |
  | `METRICS.md`        |                             |                      |

- Verify the public repo and production URL, six dated build-log entries, three real customer conversations, README screenshots and demo, and deployed transactional delivery before submission.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
