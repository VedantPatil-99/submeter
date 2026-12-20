import { ArrowDownRight } from "lucide-react";
import { CATALOG_CHECKED_ON } from "@/data/models";
import { SUPPORT_TRIAGE_PRESET } from "@/lib/calculator-state";
import { calculateWorkload } from "@/lib/cost-engine";
import {
  buildWaterfallChartData,
  formatSavingsPercent,
  formatUsd,
} from "@/lib/report-view";

const estimate = calculateWorkload(SUPPORT_TRIAGE_PRESET.lines);
const savingsPercent = formatSavingsPercent(
  estimate.currentMonthly,
  estimate.monthlySavings,
);
const costSteps = buildWaterfallChartData(
  estimate.stages,
  estimate.contributions,
).filter(({ kind }) => kind === "savings" || kind === "increase");
const spend = [
  {
    label: "Current spend",
    amount: estimate.currentMonthly,
    fill: "bg-foreground",
  },
  {
    label: "Optimized spend",
    amount: estimate.optimizedMonthly,
    fill: "bg-primary",
  },
];
const maximumSpend = Math.max(1, ...spend.map(({ amount }) => Number(amount)));

export function SampleReportTeaser() {
  return (
    <section
      id="sample-report"
      aria-labelledby="sample-report-heading"
      className="submeter-card flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3
          id="sample-report-heading"
          className="text-xl font-semibold tracking-tight"
        >
          Sample report
        </h3>
        <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs text-muted-foreground">
          Synthetic usage
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Support chat and ticket triage
      </p>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-y border-border py-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Estimated annual savings
          </p>
          <p className="report-amount mt-1 font-heading font-semibold tabular-nums text-signal">
            {formatUsd(estimate.annualSavings)}
          </p>
        </div>
        <p className="flex items-center gap-1.5 rounded-full bg-signal-surface px-2.5 py-1.5 text-sm font-semibold tabular-nums text-signal">
          <ArrowDownRight aria-hidden="true" className="size-4" />
          {savingsPercent} less per month
        </p>
      </div>

      <figure className="mt-5">
        <figcaption className="sr-only">
          Monthly spend, current versus optimized
        </figcaption>
        <dl className="space-y-3">
          {spend.map(({ label, amount, fill }) => (
            <div key={label}>
              <div className="flex flex-wrap justify-between gap-x-3 text-sm">
                <dt className="font-medium">{label}</dt>
                <dd className="font-semibold tabular-nums">
                  {formatUsd(amount)}/mo
                </dd>
              </div>
              <div
                aria-hidden="true"
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-subtle"
              >
                <div
                  className={`h-full rounded-full ${fill}`}
                  style={{ width: `${(Number(amount) / maximumSpend) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </dl>
      </figure>

      <div className="mt-5 border-t border-border pt-4">
        <p className="text-sm font-semibold">What changed the monthly cost</p>
        <dl className="mt-2 space-y-2 text-sm">
          {costSteps.map(({ key, label, formattedDelta }) => (
            <div key={key} className="flex flex-wrap justify-between gap-x-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium tabular-nums">{formattedDelta}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-5 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Rates checked{" "}
          <time dateTime={CATALOG_CHECKED_ON}>{CATALOG_CHECKED_ON}</time>
        </span>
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
