import Link from "next/link";
import { ArrowRight, FileX2 } from "lucide-react";
import { SubmeterMark } from "@/components/submeter-mark";
import { BRAND_NAME, PARENT_BRAND_NAME } from "@/lib/site-config";

export default function PublicReportNotFound() {
  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-foreground no-underline"
          >
            <SubmeterMark className="size-7 shrink-0" />
            <span className="flex items-baseline gap-1.5">
              <span className="font-heading text-lg font-semibold tracking-tight">
                {BRAND_NAME}
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                by {PARENT_BRAND_NAME}
              </span>
            </span>
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-16 sm:px-6"
      >
        <div className="submeter-card flex w-full flex-col gap-4 rounded-xl border border-border bg-card p-6 sm:p-8">
          <div className="inline-flex size-10 items-center justify-center rounded-lg border border-border bg-surface-subtle text-foreground">
            <FileX2 aria-hidden="true" className="size-5 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Report not found or expired
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Submeter share links stay active for 90 days and cannot be recovered
            once removed or expired. Check the URL or create a fresh cost audit
            right in the calculator.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link
              href="/#calculator"
              className="touch-target inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Run your own estimate
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/"
              className="touch-target inline-flex items-center rounded-lg border border-input-border bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
            >
              Back to landing page
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
