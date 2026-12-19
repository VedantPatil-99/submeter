"use client";

import Decimal from "decimal.js-light";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  buildWaterfallChartData,
  describeCtaTier,
  formatModeLabel,
  formatQualityTierLabel,
  formatSavingsPercent,
  formatUsd,
  getQualityFloorLabel,
  getTaskLabel,
  resolveModelDisplay,
  type ReportViewData,
} from "@/lib/report-view";
import { WaterfallChart } from "./waterfall-chart";

export interface ReportResultsViewProps {
  readonly view: ReportViewData;
  readonly isSnapshot?: boolean;
  readonly isStale?: boolean;
  readonly onRecalculate?: () => void;
  readonly onToggleRouting?: (lineIndex: number, enabled: boolean) => void;
}

export function ReportResultsView({
  view,
  isSnapshot = false,
  isStale = false,
  onRecalculate,
  onToggleRouting,
}: ReportResultsViewProps) {
  const { estimate, workload, catalogCheckedOn, models } = view;
  const waterfallData = buildWaterfallChartData(
    estimate.stages,
    estimate.contributions,
  );

  const monthlySavingsDec = new Decimal(estimate.monthlySavings);
  const zeroOrMinimalSavings = monthlySavingsDec.lte(0);
  const savingsPct = formatSavingsPercent(
    estimate.currentMonthly,
    estimate.monthlySavings,
  );
  const ctaInfo = describeCtaTier(estimate);
  const hasSparseCatalogLine = estimate.lines.some(
    (line) => line.replacements.length === 0 && line.plan.kind === "keep",
  );
  const anyRoutingApplied = estimate.lines.some(
    (line) => line.plan.kind === "routing",
  );

  const pricingLinks = Array.from(
    new Map(
      Array.from(models.keys())
        .map((skuId) => {
          const info = resolveModelDisplay(skuId, models);
          return [info.billingHost, info] as const;
        })
        .filter(([, info]) => Boolean(info.pricingSource)),
    ).values(),
  );

  return (
    <div className="flex flex-col gap-6">
      {isStale ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-note-border bg-note-surface px-4 py-3 text-sm text-foreground"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-note-foreground"
            />
            <div>
              <p className="font-semibold">
                Workload inputs changed since this calculation
              </p>
              <p className="text-xs text-muted-foreground">
                Recalculate before publishing or emailing so the shared link
                matches your updated edits.
              </p>
            </div>
          </div>
          {onRecalculate ? (
            <Button
              type="button"
              size="sm"
              onClick={onRecalculate}
              className="touch-target"
            >
              Recalculate now
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Headline numbers */}
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface-subtle p-4">
          <dt className="text-xs font-medium text-muted-foreground">
            Estimated current monthly spend
          </dt>
          <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {formatUsd(estimate.currentMonthly)}
          </dd>
          <dd className="mt-1 text-xs text-muted-foreground">
            On-demand standard list prices across {workload.length}{" "}
            {workload.length === 1 ? "workload" : "workloads"}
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
            {zeroOrMinimalSavings
              ? "Incumbent setup already optimal at selected floor"
              : `${savingsPct} lower than baseline list spend`}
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

      {/* Honest zero-savings or sparse-evidence notice */}
      {zeroOrMinimalSavings || hasSparseCatalogLine ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-subtle px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <Info
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-foreground"
          />
          <div className="flex flex-col gap-1">
            {zeroOrMinimalSavings ? (
              <p>
                <span className="font-semibold text-foreground">
                  Incumbent setup wins ({formatUsd(estimate.monthlySavings)}/mo
                  savings):
                </span>{" "}
                Keeping your current configuration already matches or beats
                qualified alternatives after eligible billing modes. Submeter
                reports $0.00 rather than forcing speculative switches.
              </p>
            ) : null}
            {hasSparseCatalogLine ? (
              <p>
                <span className="font-semibold text-foreground">
                  Sparse task benchmark coverage:
                </span>{" "}
                At least one line has zero lower-cost replacements meeting both
                the task&apos;s evidence bar and capability limits in this
                catalog, so your incumbent remains the comparison baseline.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Reconciling Waterfall + Accessible Table */}
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Savings waterfall (zero double-counting)
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Model strategy is selected first (C1), then 24h async batching (C2)
            and prefix caching (C3) adjust only remaining eligible traffic.
            Stage effects reconcile strictly to{" "}
            <span className="font-mono font-medium tabular-nums text-foreground">
              {formatUsd(estimate.monthlySavings)}/mo
            </span>
            .
          </p>
        </div>

        <WaterfallChart data={waterfallData} />

        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">
              Stage-by-stage monthly spend reconciliation from baseline to
              optimized spend
            </caption>
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-medium text-muted-foreground">
                <th scope="col" className="px-3 py-2.5">
                  Stage
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Lever
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Stage change
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Monthly total
                </th>
              </tr>
            </thead>
            <tbody>
              {waterfallData.map((stage) => (
                <tr
                  key={stage.key}
                  className="border-b border-border/80 last:border-b-0"
                >
                  <th
                    scope="row"
                    className="px-3 py-2.5 align-top font-mono text-xs font-semibold text-foreground"
                  >
                    {stage.stageCode}
                  </th>
                  <td className="px-3 py-2.5 align-top">
                    <div className="font-medium text-foreground">
                      {stage.label}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {stage.detail}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right align-top font-mono tabular-nums text-foreground">
                    {stage.formattedDelta}
                  </td>
                  <td className="px-3 py-2.5 text-right align-top font-mono font-medium tabular-nums text-foreground">
                    {stage.formattedTotal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Routing caveat if any routing scenario contributed */}
      {anyRoutingApplied ? (
        <div className="rounded-lg border border-note-border bg-note-surface px-4 py-3 text-xs leading-relaxed text-foreground">
          <span className="font-semibold">Partial routing assumption:</span>{" "}
          Routed lines assume easy requests can be routed accurately before
          inference with zero extra classifier call cost, sending uncertain
          traffic straight to the harder model. Toggle routing off on any line
          below for the strict single-model quality floor.
        </div>
      ) : null}

      {/* Separate hypothetical Meterline commitment */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-signal-surface px-4 py-3 text-xs leading-relaxed text-foreground">
          <span className="font-semibold">
            Separate hypothetical Meterline {estimate.meterline.discountPercent}
            % commitment:
          </span>{" "}
          On top of self-serve optimization, covering remaining modeled spend at{" "}
          {estimate.meterline.discountPercent}% off list rates would save an
          additional{" "}
          <span className="font-mono font-semibold tabular-nums">
            {formatUsd(estimate.meterline.additionalMonthlySavings)}/mo
          </span>{" "}
          (bringing monthly spend to{" "}
          <span className="font-mono font-semibold tabular-nums">
            {formatUsd(estimate.meterline.monthlyCost)}/mo
          </span>
          ). This assumption is always kept separate from self-serve lever math.
        </div>

        <div className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">
            {ctaInfo.headline}:
          </span>{" "}
          {ctaInfo.summary}
        </div>
      </div>

      {/* Per-workload breakdowns */}
      <div className="flex flex-col gap-4">
        <h3 className="text-base font-semibold text-foreground">
          Workload-by-workload recommendations
        </h3>

        <div className="flex flex-col gap-4">
          {estimate.lines.map((lineResult, index) => {
            const inputLine = workload[index];
            if (!inputLine) return null;
            const incumbentDisplay = resolveModelDisplay(
              lineResult.incumbent.skuId,
              models,
            );
            const isRoutingOn = inputLine.includeRouting !== false;
            const switchId = `results-routing-toggle-${index}`;

            return (
              <article
                key={`${lineResult.incumbent.skuId}-${index}`}
                className="rounded-xl border border-border bg-card p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-xs font-medium text-foreground">
                        Workload {index + 1}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">
                        {getTaskLabel(inputLine.task)} ·{" "}
                        {getQualityFloorLabel(inputLine.quality)}
                      </span>
                    </div>
                    <h4 className="mt-2 text-base font-semibold text-foreground">
                      {incumbentDisplay.label} ({incumbentDisplay.billingHost})
                    </h4>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                      {inputLine.requestsPerMonth.toLocaleString("en-US")}{" "}
                      calls/mo · {inputLine.inputTokens.toLocaleString("en-US")}{" "}
                      in / {inputLine.outputTokens.toLocaleString("en-US")} out
                      {inputLine.repeatedPrefixPercent > 0
                        ? ` · ${inputLine.repeatedPrefixPercent}% prefix`
                        : ""}
                      {inputLine.batchablePercent > 0
                        ? ` · ${inputLine.batchablePercent}% 24h batch`
                        : ""}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="text-xs text-muted-foreground">
                      Baseline on-demand
                    </div>
                    <div className="font-mono text-base font-semibold tabular-nums text-foreground">
                      {formatUsd(lineResult.stages.starting)}/mo
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-medium tabular-nums text-primary">
                      Optimized: {formatUsd(lineResult.stages.cache)}/mo (
                      {formatUsd(lineResult.monthlySavings)} saved)
                    </div>
                  </div>
                </div>

                {/* Selected plan */}
                <div className="mt-4 flex flex-col gap-3">
                  <div className="flex items-start gap-2 rounded-lg border border-primary/25 bg-accent px-3.5 py-2.5 text-xs leading-relaxed text-accent-foreground">
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <div>
                      <span className="font-semibold">Selected plan:</span>{" "}
                      {lineResult.plan.reason}
                    </div>
                  </div>

                  {lineResult.plan.routing ? (
                    <div className="rounded-md border border-note-border bg-note-surface px-3 py-2 text-xs text-foreground">
                      <span className="font-semibold">
                        Routing split (
                        {lineResult.plan.routing.easySharePercent}% easy):
                      </span>{" "}
                      {lineResult.plan.routing.assumption}
                    </div>
                  ) : null}

                  {!isSnapshot &&
                  lineResult.routingEligible &&
                  onToggleRouting ? (
                    <label
                      htmlFor={switchId}
                      className="touch-target flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs text-foreground"
                    >
                      <input
                        id={switchId}
                        type="checkbox"
                        checked={isRoutingOn}
                        onChange={(event) =>
                          onToggleRouting(index, event.target.checked)
                        }
                        className="size-4 shrink-0 accent-primary"
                      />
                      <span>
                        Include partial routing scenario on Workload {index + 1}{" "}
                        (uncheck to recalculate strict single-model quality
                        floor)
                      </span>
                    </label>
                  ) : null}

                  {/* Active mode allocations */}
                  <div className="flex flex-wrap gap-2">
                    {lineResult.plan.allocations.map((allocation, allocIdx) => {
                      const allocModel = resolveModelDisplay(
                        allocation.skuId,
                        models,
                      );
                      const branchTag =
                        allocation.branch === "easy"
                          ? "Easy branch · "
                          : allocation.branch === "hard"
                            ? "Hard branch · "
                            : "";
                      return (
                        <div
                          key={`${allocation.skuId}-${allocation.branch}-${allocIdx}`}
                          className="rounded-md border border-border bg-surface-subtle px-3 py-2 text-xs"
                        >
                          <div className="font-medium text-foreground">
                            {branchTag}
                            {allocModel.label}
                          </div>
                          <div className="mt-0.5 text-muted-foreground">
                            {allocation.slices
                              .map(
                                (slice) =>
                                  `${Number(slice.requests).toLocaleString("en-US")} ${slice.timing} (${formatModeLabel(slice.mode)})`,
                              )
                              .join(" + ")}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Top-3 ranked qualified replacement options */}
                  <div className="mt-1">
                    <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Top qualified full-replacement alternatives
                    </h5>
                    {lineResult.replacements.length > 0 ? (
                      <ul className="mt-2 grid grid-cols-1 gap-2.5 md:grid-cols-3">
                        {lineResult.replacements.map((option) => {
                          const optionDisplay = resolveModelDisplay(
                            option.skuId,
                            models,
                          );
                          return (
                            <li
                              key={option.skuId}
                              className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-surface-subtle p-3 text-xs"
                            >
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <span className="font-semibold text-foreground">
                                    {optionDisplay.label}
                                  </span>
                                  <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                    {formatQualityTierLabel(option.tier)}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-muted-foreground">
                                  {optionDisplay.billingHost}
                                </div>
                                {option.tradeOff ? (
                                  <p className="mt-2 leading-relaxed text-muted-foreground">
                                    {option.tradeOff}
                                  </p>
                                ) : null}
                              </div>

                              <div className="border-t border-border pt-2 font-mono font-semibold tabular-nums text-foreground">
                                {formatUsd(option.monthlyCost)}/mo
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="mt-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2.5 text-xs text-muted-foreground">
                        No lower-priced alternative SKU met the{" "}
                        {getQualityFloorLabel(inputLine.quality).toLowerCase()}{" "}
                        quality floor and capability constraints for{" "}
                        {getTaskLabel(inputLine.task)}. Your incumbent (
                        {formatUsd(lineResult.incumbent.optimizedMonthlyCost)}
                        /mo with eligible modes) remains the baseline.
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Pricing freshness and methodology footer */}
      <footer className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono font-medium text-foreground">
            Catalog rates checked on {catalogCheckedOn} · Engine v
            {estimate.engineVersion}
          </span>
          <span>
            Display figures rounded to cents; ranking and CTA thresholds use
            unrounded decimals.
          </span>
        </div>
        {pricingLinks.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <span className="font-medium text-foreground">
              Official pricing sources:
            </span>
            {pricingLinks.map((info) => (
              <a
                key={info.billingHost}
                href={info.pricingSource}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-4 hover:text-accent-foreground"
              >
                {info.billingHost}
              </a>
            ))}
          </div>
        ) : null}
      </footer>
    </div>
  );
}
