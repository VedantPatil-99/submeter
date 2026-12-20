import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CATALOG_CHECKED_ON } from "@/data/models";
import { SUPPORT_TRIAGE_PRESET } from "@/lib/calculator-state";
import { calculateWorkload } from "@/lib/cost-engine";
import { buildWaterfallChartData } from "@/lib/report-view";
import { AnnualSavings, MonthlySpend } from "./report-summary";

const estimate = calculateWorkload(SUPPORT_TRIAGE_PRESET.lines);
const costSteps = buildWaterfallChartData(
  estimate.stages,
  estimate.contributions,
).filter(({ kind }) => kind === "savings" || kind === "increase");

export function SampleReportTeaser() {
  return (
    <section
      id="sample-report"
      tabIndex={-1}
      aria-labelledby="sample-report-heading"
      className="border-y border-border bg-card"
    >
      <div className="landing-rail landing-junction mx-auto w-full max-w-6xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="sample-report-heading"
              className="text-2xl font-semibold tracking-tight sm:text-4xl"
            >
              Sample report
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              See how a support chat and ticket triage workload costs less using
              synthetic usage.
            </p>
          </div>
          <Button
            variant="outline"
            render={<a href="#calculator" />}
            nativeButton={false}
            className="touch-target bg-card font-semibold text-primary hover:bg-surface-subtle"
          >
            Run your own estimate
          </Button>
        </div>
        <Card className="submeter-card gap-0 border border-border py-0 shadow-none ring-0">
          <div className="grid min-w-0 lg:grid-cols-[1.15fr_1fr]">
            <AnnualSavings amounts={estimate} />
            <MonthlySpend amounts={estimate} />
          </div>
          <div className="border-t border-border px-4 py-4 sm:px-6">
            <p className="text-sm font-semibold">
              What reduced the monthly cost
            </p>
            <dl className="mt-3 grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {costSteps.map(({ key, label, kind, formattedDelta }) => (
                <div
                  key={key}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5 sm:flex-col sm:items-start sm:px-4 sm:first:pl-0"
                >
                  <dt className="text-xs font-medium text-muted-foreground">
                    {label}
                  </dt>
                  <dd
                    className={`font-heading text-lg font-semibold tabular-nums ${kind === "increase" ? "text-note-foreground" : "text-[var(--savings-text)]"}`}
                  >
                    {formattedDelta}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="border-t border-border px-4 py-2.5 text-xs tabular-nums text-muted-foreground sm:px-6">
            Rates checked{" "}
            <time dateTime={CATALOG_CHECKED_ON}>{CATALOG_CHECKED_ON}</time>
          </p>
        </Card>
      </div>
    </section>
  );
}
