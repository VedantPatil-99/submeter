# Submeter

Submeter is a free, no-login LLM API cost estimator for founders and engineers who own an inference bill. Enter a workload or describe it in plain English, review the inputs, and compare list-price savings from model changes, routing, batch pricing, and prompt caching before sharing an email address.

**Live app** · [submeter-theta.vercel.app](https://submeter-theta.vercel.app/)

## Screenshots and demo

[Watch the Submeter product demo](https://drive.google.com/file/d/1JKh4FmlQOzYuZ5OMU3gszh2X1MjUH83a/view?usp=sharing)

### Landing page

![Submeter landing page with the savings calculator and sample report actions](docs/screenshots/01-landing.png)

### Savings breakdown and recommendation

![Dark-mode results showing the cost waterfall by lever and the recommended model for the workload](docs/screenshots/02-results-waterfall.png)

### Shared report

![Public report showing estimated annual savings, monthly spend, and the savings waterfall](docs/screenshots/03-public-report.png)

## Quick Start

Use Node.js 22 and Bun 1.4.0. Clone the repository and install from the lockfile.

```sh
git clone https://github.com/VedantPatil-99/submeter.git
cd submeter
bun install --frozen-lockfile
bun run dev
```

Open [localhost on port 3000](http://localhost:3000). Manual entry, browser draft recovery, and calculation work without service credentials. For local report and lead testing, copy [`.env.example`](.env.example) to `.env.local`, set `SITE_URL=http://localhost:3000`, and configure a Supabase test project. Apply the two [migrations](supabase/migrations) in filename order. Use `GEMINI_ENABLED=false` and `EMAIL_PROVIDER=off` to exercise manual calculation and sharing without sending requests to Gemini or an email provider.

### Environment variables

| Variable                                                          | When to set it                                                                                                                                                                                      |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`                                                        | Set `SITE_URL=https://submeter-theta.vercel.app` for production so generated share links, email links, and metadata point to the deployed app.                                                      |
| `NEXT_PUBLIC_SITE_URL`                                            | Optional public origin. It takes precedence over `SITE_URL` if set. Use the same HTTPS origin in production.                                                                                        |
| `SUPABASE_URL` and `SUPABASE_SECRET_KEY`                          | Server-only credentials for public report reads and all three write routes. A legacy `SUPABASE_SERVICE_ROLE_KEY` can replace the secret key. Use HTTPS in production.                               |
| `IP_HMAC_SECRET`                                                  | Required for all write routes. Generate a random secret of at least 32 characters for IP-based limits and the intake fingerprint.                                                                   |
| `EMAIL_HMAC_SECRET`                                               | Required for lead actions, including with email off. Generate a separate random secret of at least 32 characters for recipient digests and lead fingerprints.                                       |
| `GEMINI_ENABLED`, `GEMINI_TIER`                                   | `GEMINI_ENABLED=false` disables AI intake even with credentials present. An enabled deployment needs a `free` or `paid` tier and the key for that tier.                                             |
| `GEMINI_API_KEY_FREE`, `GEMINI_API_KEY_PAID`                      | Only the selected tier's key is used. Use dedicated projects and credentials for each tier. Free intake is unavailable in the EEA, UK, and Switzerland.                                             |
| `EMAIL_PROVIDER`                                                  | Set `off`, `ses`, or `brevo`. The default is `ses`.                                                                                                                                                 |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` | With SES, supply AWS credentials through the SDK's credential chain. On Vercel, set the two key variables and add `AWS_SESSION_TOKEN` for temporary credentials. The adapter uses `ap-southeast-2`. |
| `BREVO_API_KEY`                                                   | Required when `EMAIL_PROVIDER=brevo`.                                                                                                                                                               |
| `SUPPORT_EMAIL`                                                   | Optional support and reply-to address. Defaults to `support@submeter.dpdns.org`.                                                                                                                    |

Next.js sets `NODE_ENV` and Vercel supplies `VERCEL_ENV`. The app uses those to distinguish local development and preview behavior.

### Deploy on Vercel

1. Provision a Supabase project and apply [backend storage](supabase/migrations/20261217140000_backend_storage.sql), then [backend actions](supabase/migrations/20261217140100_backend_actions.sql). Enable Supabase Cron before applying the second migration so it registers `submeter-expiry`. The [operational checks](TESTS.md#production-checks) cover projects where Cron was enabled later.
2. Import the repository into Vercel as a Next.js project, use Node.js 22, and set the production variables above. The install and build commands are `bun install --frozen-lockfile` and `bun run build`. Keep service keys and HMAC secrets in server environment settings.
3. Enable an outbound provider for report delivery. SES requires a verified sender and production access in Sydney for arbitrary recipients. The fixed sender is `notifications@submeter.dpdns.org`. The `submeter.dpdns.org` domain is used for email, with the app served on Vercel. Redeploy after environment changes and verify the live flow in [TESTS.md](TESTS.md).

## Decisions

1. **Use Gemini for intake only.** It converts ordinary descriptions into an editable draft. The shared TypeScript engine does the pricing in the browser and on publication so the manual path remains available when AI is unavailable.
2. **Prefer task evidence over broad model rankings.** A model needs evidence for the selected task and must fit the request shape. This sometimes leaves few alternatives, as with frontier summarisation, and gives each recommendation a reason the reader can examine.
3. **Compare complete plans before attributing savings.** Each candidate uses its own eligible batch and cache modes. The waterfall applies adjacent cost differences for the winning plan so a replaced model's cache savings cannot leak into the total.
4. **Show routing as a default-on scenario with an opt-out.** Eligible workloads expose the easy-traffic split and the pre-inference confidence assumption. Turning it off prices a strict quality-floor comparison.
5. **Publish immutable, unlisted snapshots.** A shared report keeps the original inputs, assumptions, and numbers for 90 days even if the catalog changes. Publishing is explicit, and the public page and social card use a projection that excludes contact details and raw descriptions.

See [Architecture](ARCHITECTURE.md), [Tests](TESTS.md), [Pricing sources](PRICING_SOURCES.md), [Model tiers](MODEL_TIERS.md), and [Intake prompt](PROMPTS.md).
