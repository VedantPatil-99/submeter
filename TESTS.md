# Tests

The Vitest suite has **177 tests across 13 files**. Run it from the repository root with Node.js 22 and Bun 1.4.0. The default suite uses fixtures, mocked dependencies, and Happy DOM for the component tests. It requires zero provider credentials and no running database.

```sh
bun install --frozen-lockfile
bun run lint
bun run typecheck
bunx --no-install vitest run
```

`bun run test` runs the same Vitest command. To run one file, append its path to `bunx --no-install vitest run`. Type checking generates Next.js route types before calling `tsc --noEmit`. [CI](.github/workflows/ci.yml) runs lint, type-check, and the full Vitest suite on every push to `main`.

| Test file                                         |   Cases | What it verifies                                                                                                                                                                                                                                                                        |
| ------------------------------------------------- | ------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/cost-engine.test.ts`                     |      64 | Baseline prices, long-context boundaries, DeepSeek time bands, cache eligibility and write costs, batch combinations, quality and capability floors, routing opt-out and conserved traffic, ranking and ties, signed attribution, zero and sub-cent display, and unrounded CTA cutoffs. |
| `src/lib/intake-schema.test.ts`                   |      35 | Valid explicit, inferred, and nullable drafts, aliases, daily and weekly normalization, bounds, contradictory data, extra fields, invalid JSON, and omission of problematic bounds from the provider schema.                                                                            |
| `src/lib/server/intake-handler.test.ts`           |      29 | AI kill switch, country, tier and disclosure, hostile text passed as data, pre-parse caps, rate limits, budget admission, quota and uncertain holds, eight-second timeout, usage settlement, and manual fallback.                                                                       |
| `src/lib/server/backend-actions.test.ts`          |      13 | Canonical recomputation, input and version validation, normalized publish idempotency, expiry, recursive PII exclusion, separation of lead intents, and email dispatch, replay, failure and off behavior.                                                                               |
| `src/components/calculator-interactions.test.tsx` |      10 | Manual edits during intake, stale results across tabs, storage failure, token provenance after reload, explicit publishing, stale link removal, email attempt keys, accessible validation, copy fallback, and reduced-motion focus behavior.                                            |
| `src/components/calculator-ui.test.tsx`           |       7 | Sample report and referral link, tier disclosure, no-savings and sparse-evidence text, routing and stale state, public snapshot privacy, intake and email fallbacks, and review badges.                                                                                                 |
| `src/lib/calculator-state.test.ts`                |       5 | Preset pricing, field and SKU validation, intake merge within six lines, provenance and unknowns, recovery from corrupt browser drafts, and PII-free cloning.                                                                                                                           |
| `src/lib/public-report-loader.test.ts`            |       5 | UUID normalization, missing and invalid report handling, allowlisted noindex OG/Twitter metadata, and the OG palette.                                                                                                                                                                   |
| `src/lib/site-config.test.ts`                     |       3 | Support email overrides and defaults, origin URL normalization, and scheme validation.                                                                                                                                                                                                  |
| `src/lib/landing-presets.test.ts`                 |       2 | Six provider groups and 18 SKUs in catalog options, plus token defaults for all six task types.                                                                                                                                                                                         |
| `src/lib/report-view.test.ts`                     |       2 | Separate signed replacement and routing amounts even when they cancel, and 4.5:1 light-theme contrast for report helper text.                                                                                                                                                           |
| `src/lib/report-image-data.test.ts`               |       1 | The PNG export's source data agrees with the report amounts, stage changes, and decisions.                                                                                                                                                                                              |
| `src/lib/utils.test.ts`                           |       1 | Tailwind class merging and disabled values.                                                                                                                                                                                                                                             |
| **Total**                                         | **177** | **13 files**                                                                                                                                                                                                                                                                            |

The non-double-counting fixture in [the engine tests](src/lib/cost-engine.test.ts) checks `$36 → $18 → $14.40 → $12.128` for a synthetic Carbon-to-Sonnet replacement. It asserts contributions of `$18 + $3.60 + $2.272 = $23.872`. Other cases preserve a negative model-change contribution and reconcile a multi-line waterfall with routing and the recurring DeepSeek price blend. [Intake output tests](src/lib/intake-schema.test.ts) exercise both accepted drafts and rejected provider output, including unknown SKUs, excess line counts, and out-of-range values.

## Production-mode report HTTP smoke test

Build the app with Bun, then run the standalone smoke script with Node 22. It starts a local production Next.js server on a temporary loopback port and intercepts Supabase report reads with fixtures. No database connection or provider credentials are needed. The build may need network access for `next/font`.

```sh
bun run build
node scripts/test-public-report-http.mjs
```

[`scripts/test-public-report-http.mjs`](scripts/test-public-report-http.mjs) asserts HTTP `404` for invalid, missing, and expired reports and images, plus `200` for the active report and its PNG. It checks the actual image content type and PNG signature. The status assertion covers the case where a streamed page could display a not-found message while returning `200`.

## Isolated Postgres concurrency test

Use a fresh, disposable local Postgres database named `submeter_test`. The script requires a loopback URL and an owner connection that can set the `service_role` role. On vanilla Postgres, create the `anon`, `authenticated`, and `service_role` roles if absent. Use `BYPASSRLS` for `service_role` to match Supabase. Apply both migrations as the database owner.

```sh
export SUBMETER_TEST_DATABASE_URL='postgresql://postgres@127.0.0.1:5432/submeter_test'
psql "$SUBMETER_TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261217140000_backend_storage.sql
psql "$SUBMETER_TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261217140100_backend_actions.sql
bun supabase/tests/concurrency.mjs
```

In PowerShell use `$env:SUBMETER_TEST_DATABASE_URL = 'postgresql://postgres@127.0.0.1:5432/submeter_test'` and pass that variable to `psql`. Adjust host credentials and port for the disposable instance. The script skips if the variable is unset and leaves fixtures behind, so use a fresh migrated database for each run.

[`supabase/tests/concurrency.mjs`](supabase/tests/concurrency.mjs) runs against the real Postgres functions. It verifies that only one concurrent reservation succeeds when there is room for one, the sixteenth full hold is rejected, replay and settlement are idempotent, the rolling cutoff and quota refund work, unsettled holds remain charged to admission, and a bound violation stops dispatch. It also exercises atomic rate limits, privilege restrictions, publication replay and conflict, report expiry, and lead and email cooldown behavior. This script and the HTTP smoke test run outside the 177 Vitest cases.

## Production checks

- Run the manual calculation and draft reload, then the optional AI flow with the [synthetic intake fixture](PROMPTS.md#rationale-and-iteration-log). Inspect review and inference markers and recalculate after an edit. Verify that the manual path stays usable when AI is disabled or unavailable. Use a test or preview environment for simulated quota and failure conditions.
- Open a freshly published synthetic report while signed out. Verify the page, canonical URL, Open Graph and Twitter/X tags, PNG, and absence of contact fields. On December 21 IST, existing synthetic reports returned `200` with PNGs on the correct Vercel host. A missing report and its image returned `404`.
- Run Lighthouse Mobile on the landing page and a populated report. The December 21 IST run returned **89/100/100** for the landing and **94/100/100** for the populated report in Performance/Accessibility/Best Practices order. The respective floors are 85/90/90. [Production landing](https://submeter-theta.vercel.app/), [populated synthetic report](https://submeter-theta.vercel.app/r/557ea2cb-73f9-4dab-8c4a-95a7544d797c)
- Send a test report to Gmail and a second external mailbox and open the link from each. The build log records Gmail receipt via SES on Day 3, then receipt and a successful report link open in a second external inbox on Day 6. The provider's accepted message ID and the UI's “Email requested” status precede inbox delivery.
- Verify that `submeter-expiry` is active in `cron.job` and that its history shows success. Both were verified on December 21 IST. If Cron was enabled after the migration and the job is absent, an owner can register it with `select cron.schedule('submeter-expiry', '20 3 * * *', 'select submeter_private.expire_backend_data()');`.
- Monitor unsettled Gemini holds and bound-violation warnings. Reconcile from confirmed upstream usage or a definitive no-dispatch outcome and preserve the terminal confirmation time. Unresolved holds are excluded from scheduled deletion.
