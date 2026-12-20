"use client";

import Decimal from "decimal.js-light";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ChevronRight,
  Info,
  Layers3,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  buildWaterfallChartData,
  formatModeLabel,
  formatQualityTierLabel,
  formatUsd,
  getQualityFloorLabel,
  getTaskLabel,
  resolveModelDisplay,
  type ReportViewData,
} from "@/lib/report-view";
import { AnnualSavings, MonthlySpend } from "./report-summary";
import { WaterfallBreakdown } from "./waterfall-breakdown";
import { WaterfallChart } from "./waterfall-chart";

export interface ReportResultsViewProps {
  readonly view: ReportViewData;
  readonly actions?: ReactNode;
  readonly isSnapshot?: boolean;
  readonly isStale?: boolean;
  readonly onRecalculate?: () => void;
  readonly onToggleRouting?: (lineIndex: number, enabled: boolean) => void;
}

export function ReportResultsView({
  view,
  actions,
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

  const zeroOrMinimalSavings = new Decimal(estimate.monthlySavings).lte(0);
  const activeLevers = waterfallData.filter(
    ({ kind }) => kind === "savings" || kind === "increase",
  );
  const hasSparseCatalogLine = estimate.lines.some(
    (line) => line.replacements.length === 0 && line.plan.kind === "keep",
  );
  const anyRoutingApplied = estimate.lines.some(
    (line) => line.plan.kind === "routing",
  );
  const SectionHeading = isSnapshot ? "h2" : "h3";
  const WorkloadHeading = isSnapshot ? "h3" : "h4";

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

      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="submeter-card min-w-0 rounded-xl border border-border bg-signal-surface p-4 sm:col-span-2 sm:p-6 lg:col-span-5 lg:row-span-2">
          <AnnualSavings amounts={estimate} />
        </div>
        <div className="submeter-card min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-4 lg:row-span-2">
          <MonthlySpend amounts={estimate} />
        </div>
        <div className="submeter-card min-w-0 rounded-xl border border-border bg-card p-4 lg:col-span-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Layers3
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
            Active levers
          </p>
          {activeLevers.length ? (
            <ul className="mt-2.5 space-y-1.5 text-xs">
              {activeLevers.map((stage) => (
                <li
                  key={stage.key}
                  className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5"
                >
                  <span className="text-muted-foreground">{stage.label}</span>
                  <span
                    className={`font-medium tabular-nums ${stage.kind === "increase" ? "text-note-foreground" : "text-signal"}`}
                  >
                    {stage.formattedDelta}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">
              No net change across the modeled levers.
            </p>
          )}
        </div>
        {actions ? (
          <div className="submeter-card flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card p-4 sm:col-span-2 lg:col-span-3">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Share2
                aria-hidden="true"
                className="size-4 text-muted-foreground"
              />
              {isSnapshot ? "Share & reuse" : "Report actions"}
            </p>
            {actions}
          </div>
        ) : null}
      </div>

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
                  savings).
                </span>{" "}
                Your current setup meets the selected quality floor at the
                lowest modeled cost.
              </p>
            ) : null}
            {hasSparseCatalogLine ? (
              <p>
                <span className="font-semibold text-foreground">
                  Sparse task benchmark coverage:
                </span>{" "}
                At least one workload has no lower-cost replacement that meets
                its evidence and capability requirements.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <section
        aria-label="Savings waterfall"
        className="submeter-card min-w-0 rounded-xl border border-border bg-card"
      >
        <div className="px-4 pt-4 sm:px-5 sm:pt-5">
          <SectionHeading className="text-lg font-semibold tracking-tight">
            Savings waterfall
          </SectionHeading>
          <p className="mt-1 text-xs text-muted-foreground">
            Monthly cost after each lever, from baseline to optimized spend.
          </p>
        </div>
        <div className="min-w-0 px-3 py-3 sm:px-5">
          <WaterfallChart data={waterfallData} />
        </div>
        <WaterfallBreakdown stages={waterfallData} />
      </section>

      {anyRoutingApplied ? (
        <p className="rounded-lg border border-note-border bg-note-surface px-4 py-3 text-xs leading-relaxed text-foreground">
          <strong>Partial routing assumption:</strong> Easy requests are
          identified before inference at zero extra classifier cost. Validate
          the split on representative traffic.
        </p>
      ) : null}

      {/* Per-workload breakdowns */}
      <div className="flex flex-col gap-4">
        <SectionHeading className="text-xl font-semibold tracking-tight text-foreground">
          Workload recommendations
        </SectionHeading>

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
                className="submeter-card min-w-0 rounded-xl border border-border bg-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs font-medium tabular-nums text-foreground">
                        Workload {index + 1}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">
                        {getTaskLabel(inputLine.task)} ·{" "}
                        {getQualityFloorLabel(inputLine.quality)}
                      </span>
                    </div>
                    <WorkloadHeading className="mt-2 wrap-anywhere text-lg font-semibold text-foreground">
                      {incumbentDisplay.label} ({incumbentDisplay.billingHost})
                    </WorkloadHeading>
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

                  <div className="min-w-0 text-left sm:text-right">
                    <div className="text-xs text-muted-foreground">
                      Current · list rate
                    </div>
                    <div className="wrap-anywhere text-base font-semibold tabular-nums text-foreground">
                      {formatUsd(lineResult.stages.starting)}/mo
                    </div>
                    <div className="mt-0.5 wrap-anywhere text-xs font-medium tabular-nums text-signal">
                      Optimized {formatUsd(lineResult.stages.cache)}/mo (
                      {formatUsd(lineResult.monthlySavings)} saved)
                    </div>
                  </div>
                </div>

                {/* Selected plan */}
                <div className="flex flex-col gap-3 px-4 py-4 sm:px-5">
                  <div className="flex items-start gap-2 rounded-lg bg-surface-subtle px-3.5 py-2.5 text-sm leading-relaxed text-foreground">
                    <ArrowDownRight
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <div>
                      <span className="font-semibold">Selected plan</span> ·{" "}
                      {lineResult.plan.reason}
                    </div>
                  </div>

                  {lineResult.plan.routing ? (
                    <div className="rounded-md bg-note-surface px-3 py-2 text-xs tabular-nums text-foreground">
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
                        Include partial routing scenario on Workload{" "}
                        {index + 1}{" "}
                      </span>
                    </label>
                  ) : null}
                </div>
                <details className="submeter-disclosure border-t border-border">
                  <summary className="touch-target flex items-center gap-2 rounded-b-xl px-4 py-3 text-sm font-medium hover:bg-surface-subtle sm:px-5">
                    <ChevronRight
                      aria-hidden="true"
                      className="submeter-chevron size-4 shrink-0 text-muted-foreground"
                    />
                    Compare models &amp; usage
                  </summary>
                  <div className="border-t border-border">
                    <table className="w-full table-fixed border-collapse text-left text-sm">
                      <caption className="sr-only">
                        Current model and qualified replacements by monthly cost
                      </caption>
                      <thead className="bg-surface-subtle text-xs text-muted-foreground">
                        <tr>
                          <th
                            scope="col"
                            className="w-1/2 px-3 py-2 font-medium sm:px-5"
                          >
                            Model
                          </th>
                          <th scope="col" className="px-1 py-2 font-medium">
                            Task tier
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2 text-right font-medium sm:px-5"
                          >
                            Cost/mo
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {[
                          { ...lineResult.incumbent, tradeOff: undefined },
                          ...lineResult.replacements,
                        ].map((option, optionIndex) => {
                          const model = resolveModelDisplay(
                            option.skuId,
                            models,
                          );
                          return (
                            <tr key={option.skuId}>
                              <th
                                scope="row"
                                className="wrap-anywhere px-3 py-3 align-top font-medium sm:px-5"
                              >
                                {model.label}
                                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                                  {model.billingHost}
                                  {optionIndex === 0 ? " · Current" : ""}
                                </span>
                                {option.tradeOff ? (
                                  <span className="mt-1 block text-xs font-normal text-muted-foreground">
                                    {option.tradeOff}
                                  </span>
                                ) : null}
                              </th>
                              <td className="px-1 py-3 align-top">
                                <span className="inline-block wrap-anywhere rounded-md bg-surface-subtle px-1.5 py-0.5 text-xs font-medium text-foreground">
                                  {formatQualityTierLabel(option.tier)}
                                </span>
                              </td>
                              <td className="wrap-anywhere px-3 py-3 text-right align-top font-medium tabular-nums sm:px-5">
                                {formatUsd(option.monthlyCost)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {lineResult.replacements.length === 0 ? (
                      <p className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:px-5">
                        No replacement met both the{" "}
                        {getQualityFloorLabel(inputLine.quality).toLowerCase()}{" "}
                        quality floor for {getTaskLabel(inputLine.task)} and the
                        workload’s capability constraints.
                      </p>
                    ) : null}
                    <div className="border-t border-border px-4 py-3 sm:px-5">
                      <p className="text-xs font-semibold">
                        Selected plan allocations
                      </p>
                      <ul className="mt-2 space-y-2 text-xs tabular-nums">
                        {lineResult.plan.allocations.map(
                          (allocation, allocationIndex) => {
                            const model = resolveModelDisplay(
                              allocation.skuId,
                              models,
                            );
                            const branch =
                              allocation.branch === "easy"
                                ? "Easy branch · "
                                : allocation.branch === "hard"
                                  ? "Hard branch · "
                                  : "";
                            return (
                              <li
                                key={`${allocation.skuId}-${allocation.branch}-${allocationIndex}`}
                              >
                                <span className="font-medium">
                                  {branch}
                                  {model.label}
                                </span>
                                <span className="mt-0.5 block text-muted-foreground">
                                  {allocation.slices
                                    .map(
                                      (slice) =>
                                        `${Number(slice.requests).toLocaleString("en-US")} ${slice.timing} (${formatModeLabel(slice.mode)})`,
                                    )
                                    .join(" + ")}
                                </span>
                              </li>
                            );
                          },
                        )}
                      </ul>
                    </div>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-lg border border-border bg-signal-surface px-4 py-3 text-sm tabular-nums">
        <span className="font-medium">
          Separate hypothetical Meterline {estimate.meterline.discountPercent}%
          commitment
        </span>
        <span className="font-semibold text-signal">
          {formatUsd(estimate.meterline.additionalMonthlySavings)}/mo more saved
        </span>
        <p className="w-full text-xs text-muted-foreground">
          At that discount, optimized spend would be{" "}
          {formatUsd(estimate.meterline.monthlyCost)}/mo. This scenario is
          outside the self-serve estimate.
        </p>
      </div>

      <details className="submeter-disclosure rounded-xl border border-border bg-card">
        <summary className="touch-target flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm hover:bg-surface-subtle">
          <span className="flex items-center gap-2 font-medium">
            <ChevronRight
              aria-hidden="true"
              className="submeter-chevron size-4 shrink-0 text-muted-foreground"
            />
            Methodology &amp; pricing sources
          </span>
          <span className="text-xs tabular-nums text-muted-foreground">
            Catalog rates checked on {catalogCheckedOn}
          </span>
        </summary>
        <div className="flex flex-col gap-2.5 border-t border-border p-4 text-xs leading-relaxed text-muted-foreground">
          <p>
            Engine v{estimate.engineVersion} prices the current models on
            demand, then selects model strategy, applies batch pricing, and
            applies eligible prefix caching to the remaining traffic.
          </p>
          <p>
            Signed stages reconcile to total savings. Displayed cents may round
            independently. Ranking and action thresholds use unrounded amounts.
          </p>
          {pricingLinks.length ? (
            <ul
              aria-label="Official provider pricing"
              className="flex flex-wrap gap-x-4 gap-y-2"
            >
              {pricingLinks.map((info) => (
                <li key={info.billingHost}>
                  <a
                    href={info.pricingSource}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    {info.billingHost}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </details>
    </div>
  );
}
