import Link from "next/link";
import { ArrowRight, FileX2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
        <Card className="submeter-card flex w-full flex-col gap-4 border border-border p-6 shadow-none ring-0 sm:p-8">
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
            <Button
              size="lg"
              render={<Link href="/#calculator" />}
              nativeButton={false}
              className="touch-target rounded-lg px-5 font-semibold"
            >
              Run your own estimate
              <ArrowRight aria-hidden="true" data-icon="inline-end" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              render={<Link href="/" />}
              nativeButton={false}
              className="touch-target px-5"
            >
              Back to landing page
            </Button>
          </div>
        </Card>
      </main>
    </>
  );
}
