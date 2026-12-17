# Tests

Run the secret-free checks from the repository root with Bun and Node 22.

```sh
bun run lint
bun run typecheck
bunx --no-install vitest run
```

The Milestone 3 suite contains 137 Vitest cases across seven files.

| File                                     | Coverage                                                                                                                                                                                                                                                         |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/cost-engine.test.ts`            | Baseline and long-context pricing, time bands, cache and batch decisions, task and capability floors, routing opt-out, exact waterfall reconciliation, deterministic rankings, and unrounded CTA thresholds.                                                     |
| `src/lib/intake-schema.test.ts`          | Stated and inferred fields, nullable drafts, documented aliases, daily and weekly normalization, unknown IDs, invalid enums and ranges, malformed JSON, and contradictions.                                                                                      |
| `src/lib/server/intake-handler.test.ts`  | Hostile text as data, kill switch, region and tier selection, byte and character caps, rate limits, admission conflicts, cap and storage failure, an eight-second timeout, upstream quota, blocked or malformed output, and settlement before returning a draft. |
| `src/lib/server/backend-actions.test.ts` | Canonical report recomputation, normalized idempotent replay and conflict, stale versions and expired reports, recursive public projection, independent leads, email acceptance, ambiguous and definitive outcomes, and links with email off.                    |
| `src/lib/landing-presets.test.ts`        | Landing model groups, task presets, and sample waterfall reconciliation.                                                                                                                                                                                         |
| `src/lib/site-config.test.ts`            | Canonical site origin and support email configuration.                                                                                                                                                                                                           |
| `src/lib/utils.test.ts`                  | Class name merging.                                                                                                                                                                                                                                              |

## Isolated Postgres concurrency checks

Use a fresh local database named `submeter_test` on a disposable Postgres or Supabase instance. On vanilla Postgres, create the `anon`, `authenticated`, and `service_role` roles first, with `BYPASSRLS` on `service_role`. Apply all files in `supabase/migrations/` in filename order as the test database owner. The script exercises the real functions under `service_role`, using the owner connection to set up boundary fixtures and inspect privileges.

```sh
export SUBMETER_TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:5432/submeter_test
bun supabase/tests/concurrency.mjs
```

In PowerShell, set the connection with `$env:SUBMETER_TEST_DATABASE_URL = 'postgresql://postgres@127.0.0.1:5432/submeter_test'`. Use the port and test credentials from the disposable instance. The script skips with an unset connection string. It leaves fixtures in the test database, so recreate that database before another run.

The script proves that only one of four concurrent reservations is admitted when one reservation fits, that the sixteenth pending hold is rejected, and that replay and settlement are idempotent. It checks zero charges for a confirmed quota refusal, old unresolved holds, the rolling cutoff, admission shutdown after a bound violation, and atomic per-action and email limits. It also checks report replay and conflict, expiry, service-role immutability, and revoked public access. The Vitest suite stays independent of PostgreSQL and provider credentials.

## Backend contracts and operational checks

- All three writes accept JSON and a UUID `Idempotency-Key` header. Intake accepts `description` and an optional `disclosedTier`. Use `getIntakeDisclosure` on the server before rendering the future form and send its tier with the submission. Use a new key for a new attempt.
- Publication accepts `lines`, `schemaVersion`, `engineVersion`, and `catalogVersion`. It computes the snapshot on the server. The public reader projects saved fields and checks expiry without recalculating.
- Leads accept `intent`, `email`, and optional `reportId`, `company`, `role`, and `spendBand`. Email and call requests require `reportId`. A call requires a saved report with more than $1,000 in estimated self-serve monthly savings. An email retry after definitive failure uses a new key and remains subject to the recipient and global limits.
- The migration schedules daily expiry when Supabase Cron is already enabled. If Cron is enabled later, run `select cron.schedule('submeter-expiry', '20 3 * * *', 'select submeter_private.expire_backend_data()');` as the database owner. Withdrawals are handled by the owner deleting the matching lead intents. Their email-attempt rows are removed by the foreign key.
- Monitor unsettled Gemini holds and the server’s over-$0.02 and bound-violation logs. An operator can reconcile a hold from confirmed provider usage or a definitive no-dispatch result. Record the terminal confirmation time so the rolling window ages out correctly. For a bound violation, investigate the upstream usage and authorization contract before clearing the admission pause. Unresolved holds are excluded from scheduled deletion.
- Live intake and inbox delivery are separate deployment smoke checks. Use a short synthetic description and an approved mailbox. SES acceptance returns a message ID, and inbox receipt is verified separately.
