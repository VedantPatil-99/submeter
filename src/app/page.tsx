import { Suspense } from "react";
import { headers } from "next/headers";
import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Database,
  GitBranch,
  Gauge,
  Layers3,
  ListChecks,
  Percent,
  Quote,
  Share2,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { AuditDiagram } from "@/components/audit-diagram";
import { AuditTrace } from "@/components/audit-trace";
import { CalculatorEntryShell } from "@/components/calculator-entry-shell";
import { LandingNavigation } from "@/components/landing-navigation";
import { LandingHeader } from "@/components/landing-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { SampleReportTeaser } from "@/components/sample-report-teaser";
import { SubmeterMark } from "@/components/submeter-mark";
import { Badge } from "@/components/ui/badge";
import { CATALOG_CHECKED_ON, MODEL_CATALOG } from "@/data/models";
import { getIntakeDisclosure } from "@/lib/server/intake-config";
import {
  BRAND_LOCKUP,
  BRAND_NAME,
  GITHUB_REPO_URL,
  PARENT_BRAND_NAME,
  TRANSACTIONAL_SENDER_EMAIL,
  getSupportEmail,
} from "@/lib/site-config";

const catalogExampleIds = new Set<string>([
  "gpt-6.3-astra",
  "claude-sonnet-5-5",
  "gemini-4-carbon",
  "mistral-large-4-0",
  "deepseek-v4-pro",
  "moonshotai/Kimi-K3.1-Pro",
]);
const catalogExamples = MODEL_CATALOG.filter(({ id }) =>
  catalogExampleIds.has(id),
);
const catalogProviderCount = new Set(
  MODEL_CATALOG.map(({ billingHost }) => billingHost),
).size;

type MockTestimonial = {
  role: string;
  scenario: string;
  quote: string;
  icon: LucideIcon;
};

const featuredTestimonial: MockTestimonial = {
  role: "Fictional engineering lead",
  scenario: "Model evaluation",
  quote:
    "I’d start with the workload where a smaller model has the most room to save, then test it against our hardest requests before switching.",
  icon: GitBranch,
};

const testimonialColumns: readonly (readonly MockTestimonial[])[] = [
  [
    {
      role: "Fictional platform engineer",
      scenario: "Prompt caching",
      quote:
        "Most of our support prompts start with the same instructions. I’d use the estimate to see whether that prefix is worth caching.",
      icon: Layers3,
    },
    {
      role: "Fictional startup founder",
      scenario: "Budget planning",
      quote:
        "The before-and-after spend gives me a number to bring into planning. The report also shows which assumptions we’d need to verify before budgeting for those savings.",
      icon: Gauge,
    },
  ],
  [
    {
      role: "Fictional operations lead",
      scenario: "Batch processing",
      quote:
        "Our overnight classification jobs can wait. I’d check what changes if we move just those calls to batch pricing and keep the live queue as it is.",
      icon: SlidersHorizontal,
    },
    {
      role: "Fictional product manager",
      scenario: "Team review",
      quote:
        "I’d share the report so engineering and finance could review the same inputs before deciding what to try.",
      icon: Share2,
    },
  ],
];

function CatalogEvidence() {
  return (
    <section
      aria-labelledby="catalog-evidence-heading"
      className="min-w-0 overflow-hidden rounded-xl border border-border bg-card"
    >
      <div className="relative isolate border-b border-border bg-surface-subtle p-4 sm:px-6">
        <div className="mx-auto flex w-fit items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground">
          <Database aria-hidden="true" className="size-4 text-signal" />
          Pricing catalog
        </div>
        <svg
          aria-hidden="true"
          viewBox="0 0 100 34"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-12 left-4 -z-10 h-6 w-[calc(100%_-_2rem)] text-border sm:left-6 sm:w-[calc(100%_-_3rem)]"
        >
          <path
            d="M50 0v11M12 34V21q0-10 9-10h58q9 0 9 10v13M50 11v23"
            fill="none"
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <ul
          aria-label="Example models and official pricing sources"
          className="mt-5 grid grid-cols-2 gap-2 min-[420px]:grid-cols-3"
        >
          {catalogExamples.map(({ id, billingHost, label, pricingSource }) => (
            <li key={id} className="min-w-0">
              <a
                href={pricingSource}
                className="flex h-full min-h-11 flex-col gap-1 rounded-lg border border-border bg-card p-2 text-xs hover:border-input-border hover:bg-secondary"
              >
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-muted-foreground">
                  <Image
                    src={`/provider-marks/${billingHost.toLowerCase()}.svg`}
                    alt=""
                    width={14}
                    height={14}
                    unoptimized
                    className="size-3.5 shrink-0 object-contain dark:invert"
                  />
                  <span className="wrap-anywhere">{billingHost}</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="ml-auto size-3 shrink-0"
                  />
                </span>
                <span className="wrap-anywhere font-semibold text-foreground">
                  {label}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="p-5 sm:p-6">
        <h3
          id="catalog-evidence-heading"
          className="text-lg font-semibold tracking-tight"
        >
          What backs up this estimate
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Submeter uses official list prices to compare models and applies batch
          and cache rates where the model and workload qualify.
        </p>
      </div>
    </section>
  );
}

function MeterlineCommitment() {
  return (
    <section
      aria-labelledby="meterline-commitment-heading"
      className="border-t border-border bg-card"
    >
      <div className="landing-rail landing-junction mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-xl border border-border bg-[linear-gradient(110deg,var(--card)_12%,var(--savings-well)_74%,color-mix(in_oklab,var(--chart-1)_13%,var(--card)))] p-5 sm:p-6">
          <svg
            aria-hidden="true"
            viewBox="0 0 320 152"
            preserveAspectRatio="xMaxYMid slice"
            className="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-2/3 max-w-88 text-[var(--savings-text)] opacity-15 mask-[linear-gradient(to_right,transparent,black_40%)] sm:opacity-30"
          >
            <g fill="none" stroke="currentColor">
              <path d="M0 24h132l24 24h50m-206 28h206M0 128h132l24-24h50m64-56h50m-50 28h50m-50 28h50M100 0v152M292 0v152" />
              <path d="M45 0v24m27 52v76m56-76v52m51-128v48m0 56v48" />
              <rect
                x="206"
                y="44"
                width="64"
                height="64"
                rx="10"
                fill="var(--savings-well)"
              />
              <path d="m226 88 24-24" strokeWidth="1.5" />
              <circle cx="229" cy="67" r="4" />
              <circle cx="247" cy="85" r="4" />
              <path
                d="M97 21h6v6h-6zm0 52h6v6h-6zm0 52h6v6h-6zm79-80h6v6h-6zm113 28h6v6h-6z"
                fill="var(--savings-well)"
              />
            </g>
          </svg>
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-[var(--savings-text)] sm:size-10">
              <Percent aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="meterline-commitment-heading"
                className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
              >
                Meterline’s 20% commitment basis
              </h2>
              <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-foreground">
                This hypothetical scenario assumes Meterline can cover all
                remaining optimized spend at 20% below the applicable list
                rates. The report shows it separately from self-serve savings.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TestimonialQuote({
  testimonial: { role, scenario, quote, icon: Icon },
  featured = false,
}: {
  testimonial: MockTestimonial;
  featured?: boolean;
}) {
  return (
    <figure
      className={
        featured
          ? "min-w-0 border-t border-border pt-5"
          : "submeter-card min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5"
      }
    >
      {featured ? (
        <Quote aria-hidden="true" className="mb-3 size-5 text-signal" />
      ) : null}
      <blockquote
        className={
          featured
            ? "text-base leading-relaxed text-foreground"
            : "text-sm leading-relaxed text-foreground"
        }
      >
        <p>{quote}</p>
      </blockquote>
      <figcaption className="mt-4 flex min-w-0 items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-signal-surface text-signal">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 text-xs">
          <span className="block font-semibold text-foreground">{role}</span>
          <span className="mt-0.5 block text-muted-foreground">{scenario}</span>
        </span>
      </figcaption>
    </figure>
  );
}

function IllustrativeSocialProof() {
  return (
    <section
      aria-labelledby="social-proof-heading"
      className="bg-surface-subtle"
    >
      <div className="landing-rail landing-junction mx-auto grid w-full max-w-6xl gap-6 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_1.75fr] lg:items-center lg:gap-12 lg:px-8">
        <div className="min-w-0 space-y-6">
          <div>
            <Badge
              variant="outline"
              className="border-note-border bg-note-surface text-note-foreground transition-none"
            >
              Mock testimonials
            </Badge>
            <h2
              id="social-proof-heading"
              className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              How teams could use Submeter
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Illustrative placeholder quotes from fictional roles.
            </p>
          </div>
          <TestimonialQuote testimonial={featuredTestimonial} featured />
        </div>
        <div className="relative isolate grid min-w-0 gap-3 sm:grid-cols-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 -z-10 bg-[radial-gradient(circle,currentColor_1px,transparent_1px)] bg-size-[12px_12px] text-signal opacity-20 mask-[radial-gradient(ellipse,black_40%,transparent_78%)] sm:-inset-5"
          />
          {testimonialColumns.map((column) => (
            <div
              key={column.map(({ role }) => role).join("/")}
              className="grid min-w-0 content-start gap-3 sm:last:pt-8"
            >
              {column.map((testimonial) => (
                <TestimonialQuote
                  key={testimonial.role}
                  testimonial={testimonial}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function LandingFaq({ supportEmail }: { supportEmail: string }) {
  const questions = [
    {
      question: "Is my data stored?",
      answer: (
        <>
          <p>
            Your structured draft stays in this browser. Creating a link
            publishes workload inputs and results for 90 days. Email, company,
            role, spend band, and raw descriptions stay out of the public
            report. If you choose AI intake, your description is sent to Google
            under the terms shown before you submit. Submeter does not save raw
            descriptions.
          </p>
          <p>
            If you ask for delivery, Submeter sends one email with your saved
            link from{" "}
            <span className="wrap-anywhere font-medium text-foreground">
              {TRANSACTIONAL_SENDER_EMAIL}
            </span>
            . That address sends report links only.
          </p>
          <p>
            For help or to withdraw a lead or email record, contact{" "}
            <a
              href={`mailto:${supportEmail}`}
              className="wrap-anywhere font-medium text-foreground underline underline-offset-4 hover:text-signal"
            >
              {supportEmail}
            </a>
            . You can also ask to have a submitted request deleted.
          </p>
        </>
      ),
    },
    {
      question: "How accurate is this?",
      answer: (
        <p>
          The estimate applies official list rates to the inputs and settings
          you approve. It keeps usage fixed and excludes taxes, tool fees, and
          custom rates. Use measured token counts where possible and test model
          or routing changes on representative traffic before switching.
        </p>
      ),
    },
    {
      question: "What if I don’t know my token counts?",
      answer: (
        <p>
          Plain-English intake drafts values from your description and leaves
          unknown token counts blank for review. Choose{" "}
          <strong className="font-medium text-foreground">
            Estimate tokens
          </strong>{" "}
          for editable input and output estimates based on the task. It keeps
          measured counts you’ve already entered. Replace estimates with
          provider usage data when available.
        </p>
      ),
    },
    {
      question: "Which models and providers are covered?",
      answer: (
        <p>
          The catalog covers {MODEL_CATALOG.length} models across{" "}
          {catalogProviderCount} providers, including hosted models priced by
          their billing provider. We checked rates against official list pricing
          on{" "}
          <time dateTime={CATALOG_CHECKED_ON} className="tabular-nums">
            {CATALOG_CHECKED_ON}
          </time>
          .
        </p>
      ),
    },
    {
      question: "What is Meterline’s 20% commitment based on?",
      answer: (
        <p>
          It’s a hypothetical additional 20% off the remaining optimized monthly
          spend, assuming Meterline can cover all of that spend at the discount.
          It appears separately from self-serve savings and is excluded from the
          waterfall.
        </p>
      ),
    },
  ];

  return (
    <section
      id="email-privacy"
      aria-labelledby="faq-heading"
      className="border-y border-border bg-card"
    >
      <div className="landing-rail landing-junction mx-auto grid w-full max-w-6xl gap-4 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_1.85fr] lg:gap-10 lg:px-8">
        <h2
          id="faq-heading"
          className="self-start text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
        >
          Frequently asked questions
        </h2>
        <div className="min-w-0 divide-y divide-border">
          {questions.map(({ question, answer }) => (
            <details key={question} className="submeter-disclosure">
              <summary className="touch-target flex min-h-12 items-center justify-between gap-4 py-3 text-sm font-semibold text-foreground hover:text-signal sm:text-base">
                {question}
                <ChevronRight
                  aria-hidden="true"
                  className="submeter-chevron size-4 shrink-0 text-muted-foreground"
                />
              </summary>
              <div className="max-w-[64ch] space-y-3 pb-4 text-sm leading-relaxed text-muted-foreground">
                {answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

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
      <div className="space-y-3" aria-hidden="true">
        <div className="h-12 rounded-lg border border-border bg-card" />
        <div className="min-h-80 rounded-xl border border-border bg-card" />
      </div>
    </section>
  );
}

export default function Home() {
  const supportEmail = getSupportEmail();

  return (
    <>
      <LandingHeader>
        <a
          href="#main-content"
          className="flex min-w-0 items-center gap-2.5 text-foreground no-underline"
        >
          <SubmeterMark className="size-7 shrink-0" />
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="font-heading text-lg font-semibold tracking-tight">
              {BRAND_NAME}
            </span>
            <span className="hidden text-xs font-medium text-muted-foreground min-[380px]:inline">
              by {PARENT_BRAND_NAME}
            </span>
          </span>
        </a>

        <LandingNavigation>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Submeter on GitHub (opens in a new tab)"
            title="View source on GitHub"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              className="size-[1.125rem]"
            >
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
          </a>
          <ThemeToggle />
        </LandingNavigation>
      </LandingHeader>

      <main id="main-content" tabIndex={-1} className="flex-1">
        <section
          aria-labelledby="hero-heading"
          className="landing-hero border-b border-border"
        >
          <div className="landing-rail landing-junction mx-auto w-full max-w-6xl">
            <div className="grid min-w-0 items-center gap-4 px-4 pt-10 sm:px-6 lg:grid-cols-[1fr_1.08fr] lg:gap-5 lg:px-8 lg:py-12">
              <div className="min-w-0">
                <h1
                  id="hero-heading"
                  className="display-ink max-w-[14ch] text-[clamp(2.4rem,5.2vw,4.5rem)] leading-[1.05] font-semibold tracking-[-0.04em]"
                >
                  Find where your LLM bill can{" "}
                  <span className="headline-highlight">shrink</span>
                </h1>
                <p className="mt-4 max-w-[45ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Compare models, caching, batch pricing, and routing for your
                  actual workloads. See estimated savings before sharing your
                  email.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <a
                    href="#calculator"
                    className="audit-button touch-target inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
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
              <div className="landing-diagram mx-auto w-full max-w-[36rem]">
                <AuditDiagram />
              </div>
            </div>
            <ol
              aria-label="How it works"
              className="grid divide-y divide-border border-t border-border bg-card/55 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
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
                  className="flex min-w-0 items-center gap-3 px-4 py-3.5 sm:px-5 sm:py-4 lg:px-8"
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
        <div className="landing-rail landing-junction mx-auto w-full max-w-6xl">
          <Suspense fallback={<CalculatorSectionFallback />}>
            <CalculatorSection />
          </Suspense>
        </div>

        <section
          className="border-t border-border bg-card"
          aria-labelledby="report-guide-heading"
        >
          <div className="landing-rail landing-junction mx-auto w-full max-w-6xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
            <div className="mb-5">
              <h2
                id="report-guide-heading"
                className="text-2xl font-semibold tracking-tight sm:text-4xl"
              >
                How Submeter finds savings
              </h2>
              <p className="mt-2 max-w-[58ch] text-sm text-muted-foreground sm:text-base">
                Follow the cost changes from current spend to an optimized plan,
                then decide what to share.
              </p>
            </div>
            <div className="grid min-w-0 gap-3 lg:grid-cols-[1.15fr_1fr]">
              <section
                aria-labelledby="method-heading"
                className="landing-hero relative isolate flex min-w-0 flex-col overflow-hidden rounded-xl border border-border p-5 sm:p-6 lg:row-span-2"
              >
                <div
                  aria-hidden="true"
                  className="audit-grid pointer-events-none absolute inset-0 -z-10 text-primary opacity-10"
                />
                <h3
                  id="method-heading"
                  className="text-lg font-semibold tracking-tight"
                >
                  How the estimate works
                </h3>
                <ol className="mt-4 max-w-[54ch] space-y-4 text-sm">
                  <li className="flex items-start gap-3">
                    <GitBranch
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-signal"
                    />
                    <div>
                      <p className="font-medium">Model and routing</p>
                      <p className="text-muted-foreground">
                        Compare models that meet the task’s quality floor.
                        Routing assumes easy requests can be recognized before
                        inference.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Layers3
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-signal"
                    />
                    <div>
                      <p className="font-medium">Batch, then cache</p>
                      <p className="text-muted-foreground">
                        Apply eligible 24-hour batch pricing, then price
                        repeated prompt prefixes at eligible cache rates.
                      </p>
                    </div>
                  </li>
                </ol>
                <AuditTrace
                  variant="method"
                  className="mt-auto ml-auto h-auto w-full max-w-80 pt-3 text-signal"
                />
              </section>
              <section
                aria-labelledby="assumptions-heading"
                className="min-w-0 rounded-xl border border-border bg-surface-subtle p-5 sm:p-6"
              >
                <h3
                  id="assumptions-heading"
                  className="flex items-center gap-2 text-lg font-semibold tracking-tight"
                >
                  <Gauge
                    aria-hidden="true"
                    className="size-4 shrink-0 text-signal"
                  />
                  What stays fixed
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Call volume and average tokens stay fixed. Annual savings
                  assume 12 months of the same usage. Estimates exclude taxes,
                  tool fees, and custom rates.
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Test recommendations on representative traffic before
                  switching.
                </p>
              </section>
              <CatalogEvidence />
            </div>
          </div>
        </section>

        <MeterlineCommitment />
        <SampleReportTeaser />
        <IllustrativeSocialProof />
        <LandingFaq supportEmail={supportEmail} />
      </main>

      <footer className="bg-card">
        <div className="landing-rail landing-junction mx-auto grid w-full max-w-6xl gap-4 px-4 py-6 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <SubmeterMark className="size-7 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                {BRAND_LOCKUP}
              </p>
              <p className="text-xs text-muted-foreground">
                Free LLM cost estimator
              </p>
            </div>
          </div>
          <div className="dashed-divider grid gap-1 pt-3 text-xs sm:border-t-0 sm:border-l sm:border-border sm:pl-4 sm:pt-0">
            <p className="text-muted-foreground">Support and data withdrawal</p>
            <a
              href={`mailto:${supportEmail}`}
              className="wrap-anywhere font-medium text-primary underline underline-offset-4"
            >
              {supportEmail}
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
