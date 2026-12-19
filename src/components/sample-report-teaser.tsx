import { CATALOG_CHECKED_ON } from "@/data/models";
import { SUPPORT_TRIAGE_PRESET } from "@/lib/calculator-state";
import { calculateWorkload } from "@/lib/cost-engine";
import { buildWaterfallChartData, formatUsd } from "@/lib/report-view";

export function SampleReportTeaser() {
  const estimate = calculateWorkload(SUPPORT_TRIAGE_PRESET.lines);
  const stages = buildWaterfallChartData(
    estimate.stages,
    estimate.contributions,
  ).filter(({ kind }) => kind !== "final");

  return (
    <section
      id="sample-report"
      aria-labelledby="sample-report-heading"
      className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="submeter-card rounded-xl border border-border bg-card p-5 sm:p-8">
        <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center rounded-full border border-note-border bg-note-surface px-3 py-1 text-xs font-medium text-foreground">
              Synthetic sample · excluded from metrics
            </div>
            <h2
              id="sample-report-heading"
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              See how a Submeter report reconciles every dollar
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {SUPPORT_TRIAGE_PRESET.summary}
            </p>
          </div>
          <p className="shrink-0 font-mono text-xs text-muted-foreground">
            Pricing checked {CATALOG_CHECKED_ON}
          </p>
        </div>

        {/* Reconciled headline figures */}
        <dl className="grid grid-cols-1 gap-4 border-b border-border py-6 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-surface-subtle p-4">
            <dt className="text-xs font-medium text-muted-foreground">
              Estimated current monthly spend
            </dt>
            <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {formatUsd(estimate.currentMonthly)}
            </dd>
            <dd className="mt-1 text-xs text-muted-foreground">
              On-demand list prices for both workloads
            </dd>
          </div>

          <div className="rounded-lg border border-primary/30 bg-accent p-4">
            <dt className="text-xs font-medium text-accent-foreground">
              Optimized monthly spend
            </dt>
            <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-accent-foreground">
              {formatUsd(estimate.optimizedMonthly)}
            </dd>
            <dd className="mt-1 text-xs text-accent-foreground">
              Selected plans at applicable list rates
            </dd>
          </div>

          <div className="rounded-lg border border-border bg-surface-subtle p-4">
            <dt className="text-xs font-medium text-muted-foreground">
              Estimated annual savings
            </dt>
            <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-primary">
              {formatUsd(estimate.annualSavings)}
            </dd>
            <dd className="mt-1 text-xs text-muted-foreground">
              {formatUsd(estimate.monthlySavings)}/mo × 12 at constant volume
            </dd>
          </div>
        </dl>

        {/* Stage-by-stage waterfall table */}
        <div className="mt-6">
          <h3 className="text-base font-semibold text-foreground">
            Stage-by-stage waterfall (no double-counting)
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Submeter selects the lowest defensible model plan first, then
            applies 24-hour batching and prefix caching strictly in sequence so
            stage contributions sum exactly to baseline minus optimized spend.
          </p>

          <div className="mt-4">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Synthetic waterfall stages comparing baseline spend to optimized
                monthly spend
              </caption>
              <thead>
                <tr className="border-b border-border text-xs font-medium text-muted-foreground">
                  <th scope="col" className="w-10 py-2.5 pr-2 sm:w-14 sm:pr-4">
                    Stage
                  </th>
                  <th scope="col" className="py-2.5 pr-2 sm:pr-4">
                    Mechanism
                  </th>
                  <th scope="col" className="py-2.5 text-right sm:pr-4">
                    <span className="sm:hidden">Change / Total</span>
                    <span className="hidden sm:inline">Stage change</span>
                  </th>
                  <th
                    scope="col"
                    className="hidden py-2.5 text-right sm:table-cell"
                  >
                    Monthly total
                  </th>
                </tr>
              </thead>
              <tbody>
                {stages.map((stage) => (
                  <tr
                    key={stage.key}
                    className="border-b border-border/80 last:border-b-0"
                  >
                    <th
                      scope="row"
                      className="py-3 pr-2 align-top font-mono text-xs font-semibold text-foreground sm:pr-4"
                    >
                      {stage.stageCode}
                    </th>
                    <td className="py-3 pr-2 align-top sm:pr-4">
                      <div className="font-medium text-foreground">
                        {stage.label}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {stage.detail}
                      </div>
                    </td>
                    <td className="py-3 text-right align-top font-mono tabular-nums text-foreground sm:pr-4">
                      <div>{stage.formattedDelta}</div>
                      <div className="mt-0.5 text-xs font-medium text-muted-foreground sm:hidden">
                        {stage.formattedTotal}/mo
                      </div>
                    </td>
                    <td className="hidden py-3 text-right align-top font-mono font-medium tabular-nums text-foreground sm:table-cell">
                      {stage.formattedTotal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-signal-surface px-4 py-3 text-xs leading-relaxed text-foreground">
              <span className="font-semibold">
                Separate hypothetical Meterline commitment:
              </span>{" "}
              An additional 20% Meterline commitment scenario would reduce the
              optimized monthly figure above by{" "}
              <span className="font-mono font-medium tabular-nums">
                {formatUsd(estimate.meterline.additionalMonthlySavings)}/mo
              </span>{" "}
              (to{" "}
              <span className="font-mono font-medium tabular-nums">
                {formatUsd(estimate.meterline.monthlyCost)}/mo
              </span>
              ) and is always shown separately from self-serve lever savings.
            </div>
            <div className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">
                Honest zero-savings rule:
              </span>{" "}
              When your current setup already costs the least, Submeter reports{" "}
              <span className="font-mono font-medium text-foreground">
                $0.00
              </span>{" "}
              savings and explains why. Rounded display values can differ by one
              cent from unrounded stage totals.
            </div>
          </div>
        </div>
        <a
          href="#calculator"
          className="touch-target mt-5 inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Run your own estimate
        </a>
      </div>
    </section>
  );
}
