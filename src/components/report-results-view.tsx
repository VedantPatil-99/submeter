import Image from "next/image";
import Decimal from "decimal.js-light";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  Check,
  ArrowDownRight,
  ChevronRight,
  Info,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AuditTrace } from "./audit-trace";
import { ReportScreenshotButton } from "./report-screenshot-button";
import { buildReportImageData } from "@/lib/report-image-data";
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

// Lobe Icons SVGs, with the upstream license in public/provider-marks.
const PROVIDER_MARKS: Readonly<Record<string, string>> = {
  OpenAI: "openai",
  Anthropic: "anthropic",
  Google: "google",
  Mistral: "mistral",
  DeepSeek: "deepseek",
  DeepInfra: "deepinfra",
};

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
        <Alert
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 border-note-border bg-note-surface px-4 py-3 text-sm text-foreground"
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
        </Alert>
      ) : null}

      <Card className="gap-0 border border-border py-0 shadow-none ring-0">
        <div className="grid min-w-0 lg:grid-cols-[1.15fr_1fr]">
          <AnnualSavings amounts={estimate} />
          <MonthlySpend amounts={estimate} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-6">
          <nav
            aria-label="Report sections"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium"
          >
            <a
              href="#cost-breakdown"
              className="touch-target inline-flex items-center gap-1.5 rounded-sm text-primary hover:underline"
            >
              Cost breakdown
              <ArrowDown aria-hidden="true" className="size-3.5" />
            </a>
            <a
              href="#recommendations"
              className="touch-target inline-flex items-center rounded-sm text-muted-foreground hover:text-primary hover:underline"
            >
              Recommendations
            </a>
            <a
              href="#report-sources"
              className="touch-target inline-flex items-center rounded-sm text-muted-foreground hover:text-primary hover:underline"
            >
              Pricing sources
            </a>
          </nav>
          <div
            aria-label={isSnapshot ? "Share and reuse" : "Report actions"}
            className="flex min-w-0 flex-wrap items-center gap-2"
          >
            <ReportScreenshotButton
              report={buildReportImageData(view, waterfallData, isSnapshot)}
              stale={isStale}
            />
            {actions}
          </div>
        </div>
      </Card>

      {/* Honest zero-savings or sparse-evidence notice */}
      {zeroOrMinimalSavings || hasSparseCatalogLine ? (
        <Alert
          role="note"
          className="border-border bg-surface-subtle px-4 py-3 text-xs leading-relaxed text-muted-foreground"
        >
          <Info aria-hidden="true" className="text-foreground" />
          <AlertDescription className="flex flex-col gap-1 text-xs leading-relaxed text-muted-foreground [&_p:not(:last-child)]:mb-0">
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
          </AlertDescription>
        </Alert>
      ) : null}

      <section
        id="cost-breakdown"
        aria-label="Savings waterfall"
        className="audit-edge min-w-0 border-t border-border pt-4 sm:pt-6"
      >
        <div className="mb-4">
          <SectionHeading className="text-xl font-semibold tracking-tight sm:text-2xl">
            What changed your bill
          </SectionHeading>
          <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
            Start at current monthly spend. Each step shows how much that change
            adds or saves before you reach the optimized total.
          </p>
        </div>
        <Card className="submeter-card gap-0 border border-border py-0 shadow-none ring-0">
          <div className="grid min-w-0 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
            <div className="min-w-0 p-3 sm:p-5">
              <WaterfallChart data={waterfallData} defer={isSnapshot} />
            </div>
            <div className="min-w-0 border-t border-border bg-surface-subtle p-4 sm:p-5 lg:border-t-0 lg:border-l">
              <p className="text-sm font-semibold">Monthly change by lever</p>
              {activeLevers.length ? (
                <dl className="mt-3 divide-y divide-border text-sm">
                  {activeLevers.map((stage) => (
                    <div
                      key={stage.key}
                      className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2.5"
                    >
                      <dt className="text-muted-foreground">{stage.label}</dt>
                      <dd
                        className={`font-semibold tabular-nums ${stage.kind === "increase" ? "text-note-foreground" : "text-[var(--savings-text)]"}`}
                      >
                        {stage.formattedDelta}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  No change from the modeled levers.
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-t border-border pt-3 text-sm font-semibold">
                <span>Estimated monthly savings</span>
                <span className="tabular-nums text-[var(--savings-text)]">
                  {formatUsd(estimate.monthlySavings)}
                </span>
              </div>
            </div>
          </div>
          <WaterfallBreakdown stages={waterfallData} />
        </Card>
      </section>

      {anyRoutingApplied ? (
        <Alert
          role="note"
          className="border-note-border bg-note-surface px-4 py-3 text-xs leading-relaxed text-foreground"
        >
          <AlertDescription className="text-xs leading-relaxed text-foreground">
            <strong>Partial routing assumption:</strong> Easy requests are
            identified before inference at zero extra classifier cost. Validate
            the split on representative traffic.
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Per-workload breakdowns */}
      <section
        id="recommendations"
        aria-label="Workload recommendations"
        className="audit-edge flex flex-col gap-4 border-t border-border pt-4 sm:pt-6"
      >
        <div>
          <SectionHeading className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            What to do for each workload
          </SectionHeading>
          <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
            See what Submeter would keep or change, and compare options that
            meet your quality requirement.
          </p>
        </div>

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
            const selectedModelIds = new Set(
              lineResult.plan.allocations.map(({ skuId }) => skuId),
            );

            return (
              <article
                key={`${lineResult.incumbent.skuId}-${index}`}
                className="submeter-card min-w-0 rounded-xl border border-border bg-card"
              >
                <div className="recommendation-band flex flex-wrap items-start justify-between gap-3 rounded-t-xl px-4 py-4 sm:px-5 sm:py-5">
                  <AuditTrace
                    variant="method"
                    className="pointer-events-none absolute right-0 bottom-0 -z-10 w-40 text-signal opacity-16 sm:w-56"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className="h-auto rounded-full bg-surface-subtle px-2.5 py-0.5 tabular-nums"
                      >
                        Workload {index + 1}
                      </Badge>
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
                <div className="soft-divider flex flex-col gap-3 px-4 py-4 sm:px-5">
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
                    <Alert
                      role="note"
                      className="rounded-md border-transparent bg-note-surface px-3 py-2 text-xs tabular-nums text-foreground"
                    >
                      <AlertDescription className="text-xs tabular-nums text-foreground">
                        <span className="font-semibold">
                          Routing split (
                          {lineResult.plan.routing.easySharePercent}% easy):
                        </span>{" "}
                        {lineResult.plan.routing.assumption}
                      </AlertDescription>
                    </Alert>
                  ) : null}

                  {!isSnapshot &&
                  lineResult.routingEligible &&
                  onToggleRouting ? (
                    <Field
                      orientation="horizontal"
                      className="touch-target items-center gap-2.5 rounded-lg border border-border bg-surface-subtle px-3.5 py-2"
                    >
                      <Checkbox
                        id={switchId}
                        checked={isRoutingOn}
                        onCheckedChange={(checked) =>
                          onToggleRouting(index, checked)
                        }
                      />
                      <FieldLabel
                        htmlFor={switchId}
                        className="flex-1 cursor-pointer text-xs font-medium text-foreground"
                      >
                        Include partial routing scenario on Workload {index + 1}
                      </FieldLabel>
                    </Field>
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
                    <Table className="table-fixed border-collapse text-left text-sm">
                      <TableCaption className="sr-only">
                        Current model and qualified replacements by monthly cost
                      </TableCaption>
                      <TableHeader className="bg-surface-subtle text-xs text-muted-foreground [&_tr]:border-b-0">
                        <TableRow className="border-b-0 hover:bg-transparent">
                          <TableHead
                            scope="col"
                            className="h-auto w-1/2 px-3 py-2 font-medium whitespace-normal text-muted-foreground sm:px-5"
                          >
                            Model
                          </TableHead>
                          <TableHead
                            scope="col"
                            className="h-auto px-1 py-2 font-medium text-muted-foreground"
                          >
                            Task tier
                          </TableHead>
                          <TableHead
                            scope="col"
                            className="h-auto px-3 py-2 text-right font-medium text-muted-foreground sm:px-5"
                          >
                            Cost/mo
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody className="divide-y divide-border">
                        {[
                          { ...lineResult.incumbent, tradeOff: undefined },
                          ...lineResult.replacements,
                        ].map((option, optionIndex) => {
                          const model = resolveModelDisplay(
                            option.skuId,
                            models,
                          );
                          const selected = selectedModelIds.has(option.skuId);
                          return (
                            <TableRow
                              key={option.skuId}
                              className={`border-border hover:bg-transparent ${
                                selected ? "bg-[var(--savings-well)]" : ""
                              }`}
                            >
                              <TableHead
                                scope="row"
                                className="h-auto wrap-anywhere px-3 py-3 align-top font-medium whitespace-normal sm:px-5"
                              >
                                {model.label}
                                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                                  {model.billingHost}
                                  {optionIndex === 0 ? " · Current" : ""}
                                </span>
                                {selected ? (
                                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--savings-text)]">
                                    <Check
                                      aria-hidden="true"
                                      className="size-3.5 shrink-0"
                                    />
                                    {lineResult.plan.kind === "routing"
                                      ? "Used in routing"
                                      : "Selected"}
                                  </span>
                                ) : null}
                                {option.tradeOff ? (
                                  <span className="mt-1 block text-xs font-normal text-muted-foreground">
                                    {option.tradeOff}
                                  </span>
                                ) : null}
                              </TableHead>
                              <TableCell className="px-1 py-3 align-top whitespace-normal">
                                <Badge
                                  variant="secondary"
                                  className="h-auto wrap-anywhere whitespace-normal rounded-md bg-surface-subtle px-1.5 py-0.5 text-xs font-medium text-foreground"
                                >
                                  {formatQualityTierLabel(option.tier)}
                                </Badge>
                              </TableCell>
                              <TableCell className="wrap-anywhere px-3 py-3 text-right align-top font-medium whitespace-normal tabular-nums sm:px-5">
                                {formatUsd(option.monthlyCost)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                    {lineResult.replacements.length === 0 ? (
                      <p className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:px-5">
                        No replacement met both the{" "}
                        {getQualityFloorLabel(inputLine.quality).toLowerCase()}{" "}
                        quality floor for {getTaskLabel(inputLine.task)} and the
                        workload’s capability constraints.
                      </p>
                    ) : null}
                    <div className="dashed-divider rounded-b-xl bg-signal-surface px-4 py-4 sm:px-5">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <Check
                          aria-hidden="true"
                          className="size-4 shrink-0 text-signal"
                        />
                        How the selected plan handles your calls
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
      </section>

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

      <section
        id="report-sources"
        aria-label="Methodology and pricing sources"
        className="audit-edge border-t border-border pt-4 sm:pt-6"
      >
        <SectionHeading className="text-xl font-semibold tracking-tight sm:text-2xl">
          What backs up this estimate
        </SectionHeading>
        <p className="mt-1 text-sm text-muted-foreground">
          Catalog rates checked on{" "}
          <time dateTime={catalogCheckedOn} className="tabular-nums">
            {catalogCheckedOn}
          </time>
          .
        </p>
        {pricingLinks.length ? (
          <ul
            aria-label="Official provider pricing"
            className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 lg:grid-cols-6"
          >
            {pricingLinks.map((info) => {
              const mark = PROVIDER_MARKS[info.billingHost];
              return (
                <li key={info.billingHost} className="min-w-0 bg-card">
                  <a
                    href={info.pricingSource}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-full min-h-20 flex-col justify-between gap-2 p-3 text-xs font-semibold text-foreground outline-offset-[-3px] hover:bg-surface-subtle hover:text-primary sm:p-4"
                  >
                    {mark ? (
                      <Image
                        src={`/provider-marks/${mark}.svg`}
                        alt=""
                        width={24}
                        height={24}
                        unoptimized
                        className="size-6 object-contain dark:invert"
                      />
                    ) : null}
                    <span className="flex min-w-0 flex-wrap items-center justify-between gap-1">
                      <span className="wrap-anywhere">{info.billingHost}</span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-primary"
                      />
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : null}
        <details className="submeter-disclosure mt-3 border-b border-border">
          <summary className="touch-target flex items-center gap-2 px-1 py-3 text-sm font-medium hover:text-primary">
            <ChevronRight
              aria-hidden="true"
              className="submeter-chevron size-4 shrink-0 text-muted-foreground"
            />
            How the estimate is calculated
          </summary>
          <p className="max-w-[70ch] pb-4 pl-7 text-sm leading-relaxed text-muted-foreground">
            Engine v{estimate.engineVersion} prices the current models on
            demand, then selects the model strategy, applies batch pricing, and
            applies eligible prefix caching. Changes reconcile to total savings
            before rounding. Rankings and action thresholds use unrounded
            amounts.
          </p>
        </details>
      </section>
    </div>
  );
}
