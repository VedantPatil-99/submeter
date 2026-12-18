import { Suspense } from "react";
import { headers } from "next/headers";
import { MailCheck, ShieldCheck } from "lucide-react";
import { CalculatorEntryShell } from "@/components/calculator-entry-shell";
import { SampleReportTeaser } from "@/components/sample-report-teaser";
import { SubmeterMark } from "@/components/submeter-mark";
import { getIntakeDisclosure } from "@/lib/server/intake-config";
import {
  BRAND_LOCKUP,
  BRAND_NAME,
  PARENT_BRAND_NAME,
  TRANSACTIONAL_SENDER_EMAIL,
  getSupportEmail,
} from "@/lib/site-config";

async function CalculatorSection() {
  const requestHeaders = await headers();
  const country = requestHeaders.get("x-vercel-ip-country");
  const disclosure = getIntakeDisclosure(process.env, country);
  return <CalculatorEntryShell initialDisclosure={disclosure} />;
}

function CalculatorSectionFallback() {
  return (
    <section
      id="calculator"
      aria-labelledby="calculator-fallback-heading"
      className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mb-6">
        <h2
          id="calculator-fallback-heading"
          className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
        >
          Start with plain English or structured workload inputs
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Loading regional intake configuration and workload editor…
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-xl border border-border bg-card p-6 lg:col-span-5" />
        <div className="h-96 rounded-xl border border-border bg-card p-6 lg:col-span-7" />
      </div>
    </section>
  );
}

export default function Home() {
  const supportEmail = getSupportEmail();

  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <a
            href="#main-content"
            className="flex min-w-0 items-center gap-2.5 text-foreground no-underline"
          >
            <SubmeterMark className="size-7 shrink-0" />
            <span className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-heading text-lg font-semibold tracking-tight">
                {BRAND_NAME}
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                by {PARENT_BRAND_NAME}
              </span>
            </span>
          </a>

          <nav
            aria-label="Primary"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-muted-foreground"
          >
            <a href="#calculator" className="hover:text-foreground">
              Calculator
            </a>
            <a href="#sample-report" className="hover:text-foreground">
              Sample report
            </a>
            <a href="#email-privacy" className="hover:text-foreground">
              Email &amp; privacy
            </a>
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* Hero */}
        <section
          aria-labelledby="hero-heading"
          className="border-b border-border bg-card"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
            <div className="max-w-3xl">
              <h1
                id="hero-heading"
                className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.08]"
              >
                Find where your LLM bill can shrink
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Compare models, caching, batch pricing, and routing for your
                actual workloads. See estimated savings before sharing your
                email.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#calculator"
                  className="touch-target inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Estimate my savings
                </a>
                <a
                  href="#sample-report"
                  className="touch-target inline-flex items-center justify-center rounded-lg border border-input-border bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  View sample report
                </a>
              </div>
            </div>

            <ul
              aria-label="Core product guarantees"
              className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4 text-xs font-medium text-muted-foreground sm:text-sm"
            >
              <li>No login required</li>
              <li>Official provider list rates</li>
              <li>Full manual fallback without AI</li>
              <li>Zero-PII shareable report links</li>
            </ul>
          </div>
        </section>

        {/* Interactive Calculator Workspace */}
        <Suspense fallback={<CalculatorSectionFallback />}>
          <CalculatorSection />
        </Suspense>

        {/* Synthetic Sample Report Teaser */}
        <SampleReportTeaser />

        {/* AWS SES Production-Access Disclosures & Operational Summary */}
        <section
          id="email-privacy"
          aria-labelledby="disclosures-heading"
          className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="submeter-card rounded-xl border border-border bg-card p-5 sm:p-8">
            <h2
              id="disclosures-heading"
              className="text-2xl font-semibold tracking-tight text-foreground"
            >
              What Submeter does and how we handle email
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {BRAND_LOCKUP} is a free, no-login LLM API cost estimator for
              founders and engineering leads. You can enter workloads manually
              or parse a plain-English description, review every assumption, and
              compare model downgrades, prompt caching, 24-hour batching, and
              partial routing before deciding whether to publish or email a
              report.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-border bg-surface-subtle p-4 sm:p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <MailCheck
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                  <span>Single, user-requested transactional email only</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Submeter sends{" "}
                  <strong className="font-semibold text-foreground">
                    a single, user-requested transactional report email
                  </strong>{" "}
                  from{" "}
                  <code className="wrap-break-word font-mono text-xs text-foreground">
                    {TRANSACTIONAL_SENDER_EMAIL}
                  </code>{" "}
                  containing a link to your saved 90-day report only when you
                  explicitly submit an email request. Submeter never sends
                  marketing emails, newsletters, or unsolicited follow-ups.
                </p>
              </div>

              <div className="rounded-lg border border-border bg-surface-subtle p-4 sm:p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <ShieldCheck
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                  <span>Support contact &amp; data/lead withdrawal</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Public report snapshots exclude email addresses, company
                  names, roles, spend bands, and raw workload descriptions, and
                  expire after 90 days. For support inquiries or to withdraw a
                  submitted lead or email record, contact our monitored support
                  inbox at{" "}
                  <a
                    href={`mailto:${supportEmail}`}
                    className="wrap-break-word font-medium text-primary underline underline-offset-4 hover:text-accent-foreground"
                  >
                    {supportEmail}
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-8 border-t border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-foreground">{BRAND_LOCKUP}</span>
            <span>·</span>
            <span>
              Single user-requested report links only — no marketing emails.
            </span>
          </div>
          <div>
            <span>Support &amp; data withdrawal: </span>
            <a
              href={`mailto:${supportEmail}`}
              className="block wrap-break-word font-medium text-foreground underline underline-offset-4 hover:text-primary sm:inline"
            >
              {supportEmail}
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
