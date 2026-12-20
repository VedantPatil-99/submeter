import { Suspense } from "react";
import { headers } from "next/headers";
import {
  ArrowDown,
  ArrowRight,
  ChevronRight,
  ListChecks,
  Share2,
  SlidersHorizontal,
} from "lucide-react";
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
          Workload calculator
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Loading the workload editor…
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="min-h-60 rounded-xl border border-border bg-surface-subtle p-6 lg:col-span-4" />
        <div className="min-h-96 rounded-xl border border-border bg-card p-6 lg:col-span-8" />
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
        <section
          aria-labelledby="hero-heading"
          className="border-b border-border bg-card"
        >
          <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8">
            <div className="grid min-w-0 items-center gap-8 lg:grid-cols-[1fr_1fr] lg:gap-10">
              <div className="min-w-0">
                <h1
                  id="hero-heading"
                  className="max-w-[15ch] text-[clamp(2.4rem,5.2vw,4.125rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-foreground"
                >
                  Find where your LLM bill can shrink
                </h1>
                <p className="mt-4 max-w-[45ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Compare models, caching, batch pricing, and routing for your
                  actual workloads. See estimated savings before sharing your
                  email.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <a
                    href="#calculator"
                    className="touch-target inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    Estimate my savings
                    <ArrowDown aria-hidden="true" className="size-4" />
                  </a>
                  <a
                    href="#sample-report"
                    className="touch-target inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-medium text-foreground hover:text-primary"
                  >
                    View sample report
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </a>
                </div>
                <p className="mt-4 text-xs text-muted-foreground sm:text-sm">
                  No login · Official provider list rates
                </p>
              </div>
              <SampleReportTeaser />
            </div>
            <ol
              aria-label="How it works"
              className="mt-8 grid divide-y divide-border border-t border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0"
            >
              {[
                {
                  icon: ListChecks,
                  title: "Describe or enter",
                  detail: "Start with text or your usage data.",
                },
                {
                  icon: SlidersHorizontal,
                  title: "Audit four levers",
                  detail: "Review savings and assumptions.",
                },
                {
                  icon: Share2,
                  title: "Share the report",
                  detail: "Create an unlisted link when ready.",
                },
              ].map(({ icon: Icon, title, detail }, index) => (
                <li
                  key={title}
                  className="flex min-w-0 items-center gap-3 py-3.5 sm:px-4 sm:first:pl-0 sm:py-4"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle">
                    <Icon aria-hidden="true" className="size-4 text-primary" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      <span className="sr-only">Step {index + 1}. </span>
                      {title}
                    </p>
                    <p className="text-xs text-muted-foreground">{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Interactive Calculator Workspace */}
        <Suspense fallback={<CalculatorSectionFallback />}>
          <CalculatorSection />
        </Suspense>

        <section
          id="email-privacy"
          aria-labelledby="disclosures-heading"
          className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8"
        >
          <details className="submeter-disclosure rounded-xl border border-border bg-card">
            <summary className="touch-target flex items-center gap-2.5 rounded-xl px-4 py-3 hover:bg-surface-subtle sm:px-5">
              <ChevronRight
                aria-hidden="true"
                className="submeter-chevron size-4 shrink-0 text-muted-foreground"
              />
              <h2 id="disclosures-heading" className="text-sm font-semibold">
                Email &amp; report privacy
              </h2>
            </summary>
            <div className="grid gap-5 border-t border-border p-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2 sm:p-5">
              <div>
                <h3 className="mb-1 font-semibold text-foreground">
                  One report email, by request
                </h3>
                <p>
                  If you request delivery, Submeter sends your report link from{" "}
                  <code className="wrap-anywhere font-mono text-xs text-foreground">
                    {TRANSACTIONAL_SENDER_EMAIL}
                  </code>
                  . No marketing emails, newsletters, or unsolicited follow-ups.
                </p>
              </div>
              <div>
                <h3 className="mb-1 font-semibold text-foreground">
                  Public links &amp; data requests
                </h3>
                <p>
                  Links expire in 90 days. Reports exclude email, company, role,
                  spend band, and raw descriptions. For support or to withdraw a
                  submitted record, contact{" "}
                  <a
                    href={`mailto:${supportEmail}`}
                    className="wrap-anywhere font-medium text-primary underline underline-offset-4"
                  >
                    {supportEmail}
                  </a>
                  .
                </p>
              </div>
            </div>
          </details>
        </section>
      </main>

      <footer className="mt-8 border-t border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-foreground">{BRAND_LOCKUP}</span>
            <span>·</span>
            <span>Free LLM cost estimator</span>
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
