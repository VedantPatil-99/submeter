"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function PublicReportError({
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-16 sm:px-6"
    >
      <Card className="submeter-card flex w-full flex-col gap-4 border border-border p-6 shadow-none ring-0 sm:p-8">
        <div className="inline-flex size-10 items-center justify-center rounded-lg border border-border bg-note-surface text-foreground">
          <AlertTriangle
            aria-hidden="true"
            className="size-5 text-note-foreground"
          />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Could not load this report right now
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The saved snapshot store did not respond in time. Try reloading the
          page or return to the calculator to run a local estimate.
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <Button type="button" onClick={reset} className="touch-target">
            Try again
          </Button>
          <Button
            variant="outline"
            render={<Link href="/#calculator" />}
            nativeButton={false}
            className="touch-target px-5"
          >
            Open calculator
            <ArrowRight aria-hidden="true" data-icon="inline-end" />
          </Button>
        </div>
      </Card>
    </main>
  );
}
