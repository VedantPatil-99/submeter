import { FileText } from "lucide-react";
import { CATALOG_CHECKED_ON } from "@/data/models";
import { SUPPORT_TRIAGE_PRESET } from "@/lib/calculator-state";
import { calculateWorkload } from "@/lib/cost-engine";
import { buildWaterfallChartData } from "@/lib/report-view";
import { AnnualSavings, MonthlySpend } from "./report-summary";
import { WaterfallBreakdown } from "./waterfall-breakdown";

const estimate = calculateWorkload(SUPPORT_TRIAGE_PRESET.lines);
const stages = buildWaterfallChartData(estimate.stages, estimate.contributions);
const plotMax = Math.max(
  1,
  ...stages.map((stage) => stage.offset + stage.span),
);

export function SampleReportTeaser() {
  return (
    <section
      id="sample-report"
      aria-labelledby="sample-report-heading"
      className="submeter-card min-w-0 rounded-xl border border-border bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <h2
          id="sample-report-heading"
          className="flex items-center gap-2 text-sm font-semibold"
        >
          <FileText
            aria-hidden="true"
            className="size-4 text-muted-foreground"
          />
          Sample report
        </h2>
        <span className="text-xs text-muted-foreground">
          Synthetic workloads
        </span>
      </div>
      <div className="grid min-w-0 gap-px bg-border sm:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0 bg-signal-surface p-4 [--report-amount-size:clamp(1.75rem,2.5vw,2.25rem)] sm:p-5">
          <AnnualSavings amounts={estimate} />
        </div>
        <div className="min-w-0 bg-card p-4 sm:p-5">
          <MonthlySpend amounts={estimate} />
        </div>
      </div>
      <figure className="border-t border-border px-4 py-4 sm:px-5">
        <figcaption className="text-sm font-medium">
          Savings waterfall
        </figcaption>
        <ol aria-hidden="true" className="mt-3 flex gap-2 sm:gap-3">
          {stages.map((stage) => (
            <li key={stage.key} className="min-w-0 flex-1 text-center">
              <div className="relative h-20 border-b border-border bg-surface-subtle">
                <span
                  className={`absolute inset-x-1/5 rounded-sm ${stage.kind === "baseline" ? "bg-foreground" : stage.kind === "final" ? "bg-primary" : stage.kind === "increase" ? "bg-note-foreground" : "bg-chart-4"}`}
                  style={{
                    bottom: `${(stage.offset / plotMax) * 100}%`,
                    height: `${(stage.span / plotMax) * 100}%`,
                  }}
                />
              </div>
              <span className="mt-1 block text-xs text-muted-foreground">
                {stage.shortLabel}
              </span>
            </li>
          ))}
        </ol>
      </figure>
      <WaterfallBreakdown stages={stages} />
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border px-4 py-2 text-xs text-muted-foreground sm:px-5">
        <span className="tabular-nums">Rates checked {CATALOG_CHECKED_ON}</span>
        <a
          href="#calculator"
          className="touch-target inline-flex items-center py-1.5 font-semibold text-primary underline-offset-4 hover:underline"
        >
          Run your own estimate
        </a>
      </div>
    </section>
  );
}
