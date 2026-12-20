"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { WaterfallBarDatum } from "@/lib/report-view";

function WaterfallSkeleton({
  deferred = false,
}: {
  readonly deferred?: boolean;
}) {
  return (
    <div
      role={deferred ? undefined : "status"}
      aria-label={deferred ? undefined : "Loading savings waterfall chart"}
      aria-hidden={deferred || undefined}
      className="flex h-64 w-full flex-col justify-end gap-3 rounded-lg bg-surface-subtle p-4 sm:h-72"
    >
      <div className="grid h-44 grid-cols-5 items-end gap-3 sm:gap-5">
        <Skeleton
          className={`h-full rounded bg-border/60 ${deferred ? "animate-none" : ""}`}
        />
        <Skeleton
          className={`h-2/3 rounded bg-primary/25 ${deferred ? "animate-none" : ""}`}
        />
        <Skeleton
          className={`h-1/2 rounded bg-primary/20 ${deferred ? "animate-none" : ""}`}
        />
        <Skeleton
          className={`h-1/3 rounded bg-primary/15 ${deferred ? "animate-none" : ""}`}
        />
        <Skeleton
          className={`h-2/5 rounded bg-signal/25 ${deferred ? "animate-none" : ""}`}
        />
      </div>
      <span className="text-xs text-muted-foreground">
        {deferred ? null : "Loading interactive waterfall chart…"}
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
  defer = false,
}: {
  readonly data: readonly WaterfallBarDatum[];
  readonly defer?: boolean;
}) {
  const hasIncrease = data.some((item) => item.kind === "increase");
  const chartRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const chart = chartRef.current;
    if (!defer || !chart) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(chart);
    return () => observer.disconnect();
  }, [defer]);

  return (
    <figure className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
        <figcaption className="font-medium text-foreground">
          Monthly cost in USD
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
              className="size-2.5 rounded-xs bg-chart-4"
            />
            Savings
          </span>
          {hasIncrease ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-xs bg-note-foreground"
              />
              Cost increase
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

      <div ref={chartRef} className="min-w-0 rounded-lg bg-surface-subtle">
        {defer && !visible ? (
          <WaterfallSkeleton deferred />
        ) : (
          <LazyWaterfallChartInner data={data} />
        )}
      </div>
    </figure>
  );
}
