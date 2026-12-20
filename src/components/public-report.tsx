import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PublicReportDto } from "@/lib/public-report";
import { snapshotToReportViewData } from "@/lib/report-view";
import { BRAND_LOCKUP, BRAND_NAME, PARENT_BRAND_NAME } from "@/lib/site-config";
import { CloneWorkloadButton } from "./clone-workload-button";
import { CopyReportLink } from "./copy-report-link";
import { ReportResultsView } from "./report-results-view";
import { SubmeterMark } from "./submeter-mark";
import { ThemeToggle } from "./theme-toggle";

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function PublicReport({
  report,
  canonicalReportUrl,
  supportEmail,
}: {
  readonly report: PublicReportDto;
  readonly canonicalReportUrl: string;
  readonly supportEmail: string;
}) {
  const view = snapshotToReportViewData(report);

  return (
    <>
      <header className="floating-nav mx-auto mt-2 w-full max-w-6xl px-3 sm:px-5 lg:px-8">
        <div className="floating-nav-inner flex min-h-13 items-center justify-between gap-2 px-2.5 sm:px-4">
          <Link
            href="/"
            prefetch={false}
            className="flex min-w-0 items-center gap-2.5 text-foreground no-underline"
          >
            <SubmeterMark className="size-7 shrink-0" />
            <span className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-heading text-lg font-semibold tracking-tight">
                {BRAND_NAME}
              </span>
              <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
                by {PARENT_BRAND_NAME}
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Button
              render={<Link href="/#calculator" prefetch={false} />}
              nativeButton={false}
              className="touch-target min-h-9 px-2.5 py-2 text-xs font-semibold sm:px-3 sm:text-sm"
            >
              Run your own audit
              <ArrowRight
                aria-hidden="true"
                data-icon="inline-end"
                className="hidden sm:block"
              />
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">
        <section
          aria-labelledby="public-report-heading"
          className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
            <div className="flex min-w-0 flex-col gap-2">
              <div className="max-w-2xl">
                <Badge
                  variant="outline"
                  className="mb-2 h-auto max-w-full gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-medium whitespace-normal tabular-nums text-foreground"
                >
                  <ShieldCheck
                    aria-hidden="true"
                    className="size-3.5 text-primary"
                  />
                  <span>
                    Saved snapshot · Zero PII · Expires{" "}
                    {formatShortDate(report.expiresAt)}
                  </span>
                </Badge>
                <h1
                  id="public-report-heading"
                  className="display-ink text-3xl font-semibold tracking-tight sm:text-4xl"
                >
                  Submeter LLM cost savings report
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Saved {formatShortDate(report.createdAt)} · Rates checked{" "}
                  <time
                    className="whitespace-nowrap tabular-nums"
                    dateTime={view.catalogCheckedOn}
                  >
                    {view.catalogCheckedOn}
                  </time>
                </p>
              </div>
            </div>
            <ReportResultsView
              view={view}
              isSnapshot
              actions={
                <>
                  <CloneWorkloadButton workload={view.workload} />
                  <CopyReportLink url={canonicalReportUrl} label="Copy link" />
                </>
              }
            />
          </div>
        </section>
      </main>

      <footer className="mt-8 border-t border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-foreground">{BRAND_LOCKUP}</span>
            <span>·</span>
            <span>Unlisted 90-day report snapshot · Zero PII</span>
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
