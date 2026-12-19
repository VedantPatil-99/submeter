"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CopyCheck, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveClonedWorkloadDraft } from "@/lib/calculator-state";
import type { PublicReportDto } from "@/lib/public-report";
import { snapshotToReportViewData } from "@/lib/report-view";
import { BRAND_LOCKUP, BRAND_NAME, PARENT_BRAND_NAME } from "@/lib/site-config";
import { CopyReportLink } from "./copy-report-link";
import { ReportResultsView } from "./report-results-view";
import { SubmeterMark } from "./submeter-mark";

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function PublicReportClient({
  report,
  canonicalReportUrl,
  supportEmail,
}: {
  readonly report: PublicReportDto;
  readonly canonicalReportUrl: string;
  readonly supportEmail: string;
}) {
  const router = useRouter();
  const view = snapshotToReportViewData(report);

  function handleCloneIntoCalculator() {
    saveClonedWorkloadDraft(view.workload);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("submeter-draft-clone"));
    }
    router.push("/#calculator");
  }

  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/"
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
          </Link>

          <Link
            href="/#calculator"
            className="touch-target inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:text-sm"
          >
            Run your own audit
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">
        <section
          aria-labelledby="public-report-heading"
          className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="submeter-card flex flex-col gap-6 rounded-xl border border-border bg-card p-5 sm:p-8">
            <div className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-foreground">
                  <ShieldCheck
                    aria-hidden="true"
                    className="size-3.5 text-primary"
                  />
                  <span>
                    Saved snapshot · Zero PII · Expires{" "}
                    {formatShortDate(report.expiresAt)}
                  </span>
                </div>
                <h1
                  id="public-report-heading"
                  className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
                >
                  Submeter LLM cost savings report
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Immutable report generated on{" "}
                  {formatShortDate(report.createdAt)} using official provider
                  list rates checked {view.catalogCheckedOn}. Personal details
                  and raw text descriptions are excluded from public snapshots.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:items-end">
                <Button
                  type="button"
                  size="lg"
                  onClick={handleCloneIntoCalculator}
                  className="touch-target"
                >
                  <CopyCheck aria-hidden="true" className="size-4" />
                  Clone into calculator
                </Button>
                <CopyReportLink url={canonicalReportUrl} label="Copy link" />
              </div>
            </div>

            <ReportResultsView view={view} isSnapshot />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              <p className="text-xs text-muted-foreground">
                Want to test your own token volumes, cache splits, or quality
                constraints?
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloneIntoCalculator}
                  className="touch-target"
                >
                  Clone these workloads
                </Button>
                <Link
                  href="/#calculator"
                  className="touch-target inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Run your own estimate
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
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
