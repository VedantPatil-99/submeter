"use client";

import dynamic from "next/dynamic";
import type { WaterfallBarDatum } from "@/lib/report-view";

function WaterfallSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading savings waterfall chart"
      className="flex h-64 w-full flex-col justify-end gap-3 rounded-lg border border-border bg-surface-subtle p-4 sm:h-72"
    >
      <div className="grid h-44 grid-cols-5 items-end gap-3 sm:gap-5">
        <div className="h-full rounded bg-border/60" />
        <div className="h-2/3 rounded bg-primary/25" />
        <div className="h-1/2 rounded bg-primary/20" />
        <div className="h-1/3 rounded bg-primary/15" />
        <div className="h-2/5 rounded bg-signal/25" />
      </div>
      <span className="text-xs text-muted-foreground">
        Loading interactive waterfall chart…
      </span>
    </div>
  );
}

const LazyWaterfallChartInner = dynamic(
  () =>
    import("./waterfall-chart-inner").then((mod) => ({
      default: mod.WaterfallChartInner,
    })),
  {
    ssr: false,
    loading: () => <WaterfallSkeleton />,
  },
);

export function WaterfallChart({
  data,
}: {
  readonly data: readonly WaterfallBarDatum[];
}) {
  const hasIncrease = data.some((item) => item.kind === "increase");

  return (
    <figure className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <figcaption className="font-medium text-foreground">
          Monthly cost bridge from baseline (C0) to optimized spend (C3)
        </figcaption>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-xs bg-foreground"
            />
            Baseline
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-xs bg-chart-3"
            />
            Savings
          </span>
          {hasIncrease ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-xs bg-note-foreground"
              />
              Rate offset
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-xs bg-primary"
            />
            Optimized
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-3 sm:p-4">
        <LazyWaterfallChartInner data={data} />
      </div>
    </figure>
  );
}
