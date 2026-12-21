# Architecture

## System diagram

```mermaid
flowchart LR
    subgraph Browser["Visitor's browser"]
        Input["Manual editor or plain-English intake"]
        Draft["Versioned structured draft in local storage"]
        Review["Review and edit fields"]
        Preview["Calculate with the TypeScript engine"]
        Input --> Review
        Review <--> Draft
        Review --> Preview
    end

    subgraph Vercel["Next.js on Vercel"]
        Intake["POST /api/intake"]
        Validate["Strict Zod validation and normalization"]
        Publish["POST /api/reports and canonical calculation"]
        Leads["POST /api/leads"]
        Adapter["Server-only email adapter"]
        Reader["Expiry check and allowlisted public DTO"]
        Public["/r/:id, metadata and dynamic image"]
        Intake --> Validate
        Leads --> Adapter
        Reader --> Public
    end

    subgraph Postgres["Supabase Postgres"]
        Limits["Rate limits and Gemini ledger"]
        Reports["Immutable report snapshots"]
        Records["Lead intents and delivery attempts"]
    end

    Input -->|"Optional description and disclosed tier"| Intake
    Intake -->|"Admit and reserve"| Limits
    Intake -->|"One authorized attempt"| Gemini["Gemini 3.5 Flash-Lite"]
    Gemini -->|"Terminal usage and draft"| Intake
    Intake -->|"Settle or retain reservation"| Limits
    Validate -->|"Editable draft"| Review
    Intake -.->|"Failure or quota: manual entry stays available"| Review
    Preview -->|"Explicit share or email action"| Publish
    Publish --> Reports
    Preview -->|"Explicit consent and report ID when required"| Leads
    Leads --> Records
    Leads -->|"Confirm report and call eligibility"| Reports
    Adapter --> Email["AWS SES or Brevo"]
    Adapter -->|"Record outcome"| Records
    Reports --> Reader
```

## Workload to report

1. **Enter and review.** The landing page renders intake availability and the matching disclosure from server configuration. Manual entry and a successful intake draft feed the same editor for one to six workloads. The editor saves structured fields and provenance in browser storage. Raw descriptions and lead form values stay in page memory. Intake leaves unresolved fields blank, marks inferred fields, and preserves existing edits until the visitor applies the draft. The visitor can fill gaps with editable task presets or use measured provider token counts.
2. **Calculate locally.** The engine holds volume and average tokens constant and compares the on-demand incumbent, that incumbent with eligible billing modes, full replacements, and an eligible routed allocation. Capability, context, and task evidence determine eligibility. The routed scenario assumes easy calls can be identified before inference and is on by default where eligible. The engine selects the winning plan before assigning incremental costs to model change or routing, then batch, then caching. Dollar display rounds at the UI boundary. The self-serve waterfall and CTA thresholds exclude the separate hypothetical 20% Meterline commitment.
3. **Publish explicitly.** `POST /api/reports` validates the submitted workload, three version fields, and UUID idempotency key, then recomputes from the shared catalog and engine. It saves the canonical result once for a matching publication intent and returns its UUID, URL, and expiry. Stale versions and conflicting key reuse produce `409`. The editor marks changed inputs stale and requires recalculation before using a new result. Previously shared snapshots retain their original values.
4. **Read and share.** The report page, metadata, and the 1200×630 `next/og` PNG use the same public DTO. It permits structured workload details and calculated amounts and excludes email, company, role, spend band, raw descriptions, and operational fields. The report is unlisted, marked `noindex`, and expires after 90 days. The page proxy returns an HTTP `404` before Cache Components can stream a `200` response for a missing or expired report. The image route checks existence and expiry independently. Open Graph and Twitter/X tags point to the same generated image.
5. **Handle consent and delivery.** `POST /api/leads` handles `report_email`, `price_drop_waitlist`, and `meterline_call`. A call request requires a saved report with more than $1,000 in unrounded estimated monthly self-serve savings. Email claims and limits are recorded before sending, and ambiguous delivery stays pending to avoid duplicate sends. The UI distinguishes provider acceptance from inbox receipt. Email failure or `off` mode leaves the public link usable.

## Service boundaries

- **Browser and Vercel.** Browser input and preview amounts are untrusted. The three write routes enforce byte caps of **24 KiB intake**, **16 KiB reports**, and **8 KiB leads** before JSON parsing, then validate the body. On production Vercel they check the origin when supplied, validate the trusted `x-vercel-forwarded-for` address, and key the Postgres rate buckets by an HMAC digest. Limits per IP are **5/10 min and 20/24 h** for intake, **10/10 min and 50/24 h** for publishing, and **3/10 min and 12/24 h** for leads. Errors return safe JSON with stable codes. Invalid input returns `400`, size limits `413`, rate limits `429`, and unavailable writes `503`.
- **Vercel and Supabase.** Service credentials stay server-side. Postgres uses RLS, restricted table grants and RPC execution, transactional idempotency, and atomic limits across instances. Email delivery has a 15-minute report-recipient cooldown for pending or accepted sends, three attempts per recipient per rolling 24 hours, and 40 attempts globally in that window. The daily cleanup job deletes expired reports, leads after 180 days, email attempts and settled ledger rows after 30 days, and rate entries after 24 hours. The owner handles withdrawals through the monitored support address.
- **Vercel and providers.** Only the intake route sends workload prose to Gemini. The provider receives the system prompt and description as separate fields. The browser receives validated draft fields. Supabase, Gemini, SES, and Brevo calls stay behind server-only entry points. SES uses Sydney and Brevo is a selectable fallback. The outbound adapter has an eight-second abort timeout and makes a single send attempt.

## Gemini cost and latency bounds

Intake accepts at most **3,000 Unicode characters** of description. A server-side supported-country check uses Vercel's country signal. `GEMINI_TIER=free|paid` selects dedicated credentials and the disclosure shown before submission. Free mode excludes the EEA, UK, and Switzerland. Only development bypasses the application country check. `GEMINI_ENABLED=false` makes manual entry the available path.

The Google SDK sends one synchronous Standard-tier Interactions request with `store: false`, minimal thinking, and **1,500 maximum output tokens including thinking**. Tools, streaming, retries, and continuation are disabled. The upstream deadline is **8 seconds**. The route also needs time for validation and database operations. A timeout returns `504`, invalid output or provider failure returns `502`, provider quota returns `429`, and a disabled or capped service returns `503`. Each leaves manual editing available.

The request uses published Standard USD rates for metering in both tiers. The calculation below uses the model input ceiling to cover the description, system instruction, and schema overhead.

```text
ceil(1,048,576 × 0.30 + 1,500 × 2.50) = 318,323 microdollars
```

Before dispatch, Postgres takes a transaction lock and atomically reserves **$0.318323** against a global **$5 rolling 24-hour ceiling** shared by both tiers and all instances. It sums unresolved holds plus charges confirmed in the trailing 24 hours. Fifteen full reservations fit. Duplicate attempts cannot dispatch again, and an unavailable ledger stops dispatch. Valid terminal usage settles with full-rate input plus visible and thinking output. A terminal response without trustworthy usage charges the full reserve, a definitive quota refusal settles to zero, and timeout or uncertain delivery keeps the hold until reconciled. A recorded bound violation pauses admission. See the [Google model limits](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) and [pricing](PRICING_SOURCES.md#google).

## Stack choices

Next.js App Router co-locates the editor's server-rendered landing page, write handlers, report routes, metadata, and image rendering. Vercel deploys the Next.js build and supplies the IP and country context the write routes trust. TypeScript with strict checking and Zod covers shared contracts and runtime boundaries. `decimal.js-light` keeps pricing reproducible in both runtimes. Tailwind and shadcn/ui provide consistent controls and theme tokens, while Recharts loads with the results and the report includes a textual waterfall.

Supabase Postgres gives the project durable storage and transactional admission without deploying a separate API service. Gemini Flash-Lite is a small structured-output model for drafting input. SES was selected for the verified sender and approved Sydney production access, with Brevo and an off mode behind the same delivery interface.

## At 10,000 published reports per day

- **Size for bursts and read amplification.** Ten thousand publications average about **0.12 writes per second** and imply roughly **900,000 live snapshots** at steady state with 90-day retention. Track p95 latency, burst publish rates, database RPC counts, and image traffic. Keep calculations local and writes stateless. The current page proxy and renderer can each read a snapshot. Cache the allowlisted immutable projection or generated image by report ID when read amplification warrants it, with TTL bounded by expiry and invalidation for early removals.
- **Keep the database small and admission atomic.** Place Vercel compute close to Supabase. Inspect expiry deletes, index usage, lock waits, and contention on daily event counters. Use bounded cleanup batches and tune autovacuum if the daily deletes cause pressure. Partition expirable data or roll up counters only if the measured workload justifies it. Check Cron run history and alert on growing unsettled Gemini reservations.
- **Separate delivery throughput from report volume.** Keep email opt-in, and measure acceptance, receipt, retries, and quota pressure. If delivery becomes the bottleneck, claim attempts and enqueue them in one transaction, then let a bounded worker send from an outbox with backpressure and idempotency. Review the current 40-attempt daily limit against demand, SES capacity, and abuse evidence before increasing it.
- **Keep Gemini optional under load.** Measure AI opt-in, validated cost per attempt, cap hits, and manual completion. Preserve the shared reservation lock and dedicated credentials. If the cap binds, steer visitors to the manual editor and improve completion there before revisiting the intake model or computing a smaller provable reservation.
