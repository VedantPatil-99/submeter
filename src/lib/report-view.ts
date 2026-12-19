import Decimal from "decimal.js-light";
import {
  CATALOG_CHECKED_ON,
  MODEL_CATALOG,
  type ModelSku,
} from "../data/models";
import {
  MODEL_TIERS,
  QUALITY_FLOOR,
  TASKS,
  type QualityTier,
} from "../data/tiers";
import type { calculateWorkload } from "./cost-engine";
import {
  reportSnapshotSchema,
  type PublicReportDto,
  type ReportSnapshot,
} from "./public-report";
import { WORKLOAD_SCHEMA_VERSION } from "./workload-schema";
import type { ValidatedWorkloadLine } from "./calculator-state";

export type EngineEstimate = ReturnType<typeof calculateWorkload>;

export interface ReportModelMetadata {
  readonly skuId: string;
  readonly label: string;
  readonly billingHost: string;
}

export interface ReportViewData {
  readonly schemaVersion: string;
  readonly catalogCheckedOn: string;
  readonly workload: readonly ValidatedWorkloadLine[];
  readonly estimate: ReportSnapshot["estimate"];
  readonly models: ReadonlyMap<string, ReportModelMetadata>;
}

export interface WaterfallBarDatum {
  readonly key: string;
  readonly stageCode: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly detail: string;
  readonly offset: number;
  readonly span: number;
  readonly startUsd: number;
  readonly endUsd: number;
  readonly deltaStr: string;
  readonly totalStr: string;
  readonly formattedDelta: string;
  readonly formattedTotal: string;
  readonly kind: "baseline" | "savings" | "increase" | "neutral" | "final";
}

export interface CtaPresentation {
  readonly id: "price-drop" | "save-share" | "meterline-call";
  readonly headline: string;
  readonly summary: string;
  readonly submitLabel: string;
}

const Money = Decimal.clone({
  precision: 90,
  rounding: Decimal.ROUND_HALF_UP,
});

const SUB_CENT = new Money("0.01");

/** Format a decimal USD string using rounded cents, rendering positive sub-cents as <$0.01. */
export function formatUsd(
  amountStr: string,
  options: { signed?: boolean } = {},
): string {
  const value = new Money(amountStr);
  const abs = value.abs();

  if (abs.isZero()) {
    return options.signed ? "$0.00" : "$0.00";
  }

  const isNegative = value.isneg();
  const signPrefix = isNegative ? "\u2212" : options.signed ? "+" : "";

  if (abs.lt(SUB_CENT)) {
    return `${signPrefix}<$0.01`;
  }

  const rounded = abs.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const parts = rounded.toFixed(2).split(".");
  const whole = Number(parts[0] ?? "0").toLocaleString("en-US");
  const cents = parts[1] ?? "00";
  return `${signPrefix}$${whole}.${cents}`;
}

export function formatSavingsPercent(
  currentMonthlyStr: string,
  monthlySavingsStr: string,
): string {
  const current = new Money(currentMonthlyStr);
  const savings = new Money(monthlySavingsStr);
  if (current.lte(0) || savings.isZero()) {
    return "0.0%";
  }
  const pct = savings.div(current).times(100);
  const abs = pct.abs();
  if (abs.gt(0) && abs.lt(new Money("0.1"))) {
    return pct.isneg() ? "\u2212<0.1%" : "<0.1%";
  }
  const sign = pct.isneg() ? "\u2212" : "";
  return `${sign}${abs.toDecimalPlaces(1, Decimal.ROUND_HALF_UP).toFixed(1)}%`;
}

export function resolveModelDisplay(
  skuId: string,
  models?: ReadonlyMap<string, ReportModelMetadata>,
): {
  label: string;
  billingHost: string;
  pricingSource?: string;
} {
  const snapshotEntry = models?.get(skuId);
  const catalogEntry = (MODEL_CATALOG as readonly ModelSku[]).find(
    (entry) => entry.id === skuId,
  );
  return {
    label: snapshotEntry?.label ?? catalogEntry?.label ?? skuId,
    billingHost:
      snapshotEntry?.billingHost ?? catalogEntry?.billingHost ?? "Unknown",
    pricingSource: catalogEntry?.pricingSource,
  };
}

export function estimateToReportViewData(
  lines: readonly ValidatedWorkloadLine[],
  estimate: EngineEstimate,
  catalogCheckedOn: string = CATALOG_CHECKED_ON,
): ReportViewData {
  const modelIds = new Set(
    estimate.lines.flatMap(({ incumbent, replacements, plan }) => [
      incumbent.skuId,
      ...replacements.map(({ skuId }) => skuId),
      ...plan.allocations.map(({ skuId }) => skuId),
    ]),
  );
  const usedModels = MODEL_CATALOG.filter(({ id }) => modelIds.has(id)).map(
    ({ id, label, billingHost }) => ({ skuId: id, label, billingHost }),
  );
  const snapshot = reportSnapshotSchema.parse({
    schemaVersion: WORKLOAD_SCHEMA_VERSION,
    catalogCheckedOn,
    workload: lines,
    estimate,
    models: usedModels,
  });
  const models = new Map<string, ReportModelMetadata>();
  for (const model of MODEL_CATALOG) {
    models.set(model.id, {
      skuId: model.id,
      label: model.label,
      billingHost: model.billingHost,
    });
  }
  return {
    schemaVersion: snapshot.schemaVersion,
    catalogCheckedOn: snapshot.catalogCheckedOn,
    workload: lines,
    estimate: snapshot.estimate,
    models,
  };
}

export function snapshotToReportViewData(dto: PublicReportDto): ReportViewData {
  const models = new Map<string, ReportModelMetadata>();
  for (const model of dto.snapshot.models) {
    models.set(model.skuId, model);
  }
  return {
    schemaVersion: dto.snapshot.schemaVersion,
    catalogCheckedOn: dto.snapshot.catalogCheckedOn,
    workload: dto.snapshot.workload.map((line) => ({
      skuId: line.skuId,
      requestsPerMonth: line.requestsPerMonth,
      inputTokens: line.inputTokens,
      outputTokens: line.outputTokens,
      task: line.task,
      quality: line.quality,
      repeatedPrefixPercent: line.repeatedPrefixPercent ?? 0,
      batchablePercent: line.batchablePercent ?? 0,
      includeRouting: line.includeRouting ?? true,
    })),
    estimate: dto.snapshot.estimate,
    models,
  };
}

export function buildWaterfallChartData(
  stages: ReportSnapshot["estimate"]["stages"],
  contributions: ReportSnapshot["estimate"]["contributions"],
): WaterfallBarDatum[] {
  const starting = new Money(stages.starting);
  const modelChange = new Money(stages.modelChange);
  const batch = new Money(stages.batch);
  const cache = new Money(stages.cache);

  const replacement = new Money(contributions.replacement);
  const hasReplacement = !replacement.isZero();
  const hasRouting = !new Money(contributions.routing).isZero();
  const afterReplacement = starting.minus(replacement);

  const makeStep = (
    key: string,
    stageCode: string,
    label: string,
    shortLabel: string,
    detail: string,
    prev: Decimal,
    next: Decimal,
  ): WaterfallBarDatum => {
    const delta = next.minus(prev); // Negative stage changes are savings.
    const startNum = Number(prev.toFixed(6));
    const endNum = Number(next.toFixed(6));
    const low = Math.min(startNum, endNum);
    const high = Math.max(startNum, endNum);
    const kind: WaterfallBarDatum["kind"] = delta.isZero()
      ? "neutral"
      : delta.isneg()
        ? "savings"
        : "increase";

    return {
      key,
      stageCode,
      label,
      shortLabel,
      detail,
      offset: low,
      span: Math.max(0, high - low),
      startUsd: startNum,
      endUsd: endNum,
      deltaStr: delta.toFixed(),
      totalStr: next.toFixed(),
      formattedDelta: delta.isZero()
        ? "$0.00"
        : formatUsd(delta.toFixed(), { signed: true }),
      formattedTotal: formatUsd(next.toFixed()),
      kind,
    };
  };

  return [
    {
      key: "c0",
      stageCode: "C0",
      label: "Current on-demand baseline",
      shortLabel: "Start",
      detail:
        "Baseline monthly volume priced on current SKUs at on-demand list rates.",
      offset: 0,
      span: Math.max(0, Number(starting.toFixed(6))),
      startUsd: 0,
      endUsd: Number(starting.toFixed(6)),
      deltaStr: starting.toFixed(),
      totalStr: starting.toFixed(),
      formattedDelta: "\u2014",
      formattedTotal: formatUsd(starting.toFixed()),
      kind: "baseline",
    },
    ...(hasReplacement
      ? [
          makeStep(
            "replacement",
            "C1",
            "Model replacement",
            "Switch",
            "Selected full replacements priced at standard on-demand rates.",
            starting,
            afterReplacement,
          ),
        ]
      : []),
    ...(hasRouting
      ? [
          makeStep(
            "routing",
            "C1",
            "Partial routing",
            "Route",
            "Selected easy and hard allocations priced at standard on-demand rates.",
            afterReplacement,
            modelChange,
          ),
        ]
      : []),
    ...(!hasReplacement && !hasRouting
      ? [
          makeStep(
            "model",
            "C1",
            "Model selection",
            "Model",
            "No net change from the selected model strategy.",
            starting,
            modelChange,
          ),
        ]
      : []),
    makeStep(
      "c2",
      "C2",
      "24h async batching",
      "Batch",
      "Only 24h-tolerant slices on SKUs supporting batch pricing.",
      modelChange,
      batch,
    ),
    makeStep(
      "c3",
      "C3",
      "Prompt prefix caching",
      "Cache",
      "Repeating prompt prefix priced with provider minimums, blocks, and 80% assumed reuse.",
      batch,
      cache,
    ),
    {
      key: "final",
      stageCode: "Final",
      label: "Optimized monthly spend",
      shortLabel: "Final",
      detail:
        "Remaining monthly list-price spend after non-overlapping levers.",
      offset: 0,
      span: Math.max(0, Number(cache.toFixed(6))),
      startUsd: 0,
      endUsd: Number(cache.toFixed(6)),
      deltaStr: cache.minus(starting).toFixed(),
      totalStr: cache.toFixed(),
      formattedDelta: formatUsd(cache.minus(starting).toFixed(), {
        signed: true,
      }),
      formattedTotal: formatUsd(cache.toFixed()),
      kind: "final",
    },
  ];
}

export function describeCtaTier(
  estimate: ReportSnapshot["estimate"],
): CtaPresentation {
  if (estimate.cta === "price-drop") {
    return {
      id: "price-drop",
      headline: "Modest savings opportunity right now",
      summary:
        "Self-serve monthly savings are under $50/mo based on today's official rates. Join the price-drop waitlist if you want a note when qualifying rates fall.",
      submitLabel: "Join price-drop waitlist",
    };
  }
  if (estimate.cta === "meterline-call") {
    return {
      id: "meterline-call",
      headline: "High self-serve savings plus Meterline commitment headroom",
      summary:
        "Unrounded self-serve savings exceed $1,000/mo. You can publish or email this report now, or request a walkthrough with Meterline on custom committed rates.",
      submitLabel: "Request a Meterline call",
    };
  }
  return {
    id: "save-share",
    headline: "Save, share, or email this estimate",
    summary:
      "Monthly savings sit between $50 and $1,000. Create an unlisted 90-day report link or email a copy to yourself with zero PII exposed publicly.",
    submitLabel: "Email this report",
  };
}

export function formatQualityTierLabel(tier: QualityTier): string {
  switch (tier) {
    case "frontier":
      return "Frontier";
    case "mid":
      return "Mid-tier";
    case "economy":
      return "Economy";
    default:
      return "Unrated";
  }
}

export function formatModeLabel(
  mode: "on-demand" | "on-demand-cached" | "batch" | "batch-cached",
): string {
  switch (mode) {
    case "on-demand":
      return "On-demand";
    case "on-demand-cached":
      return "On-demand + prefix cache";
    case "batch":
      return "24h batch";
    case "batch-cached":
      return "24h batch + prefix cache";
  }
}

export function getTaskLabel(task: keyof typeof TASKS): string {
  return TASKS[task].label;
}

export function getQualityFloorLabel(
  quality: keyof typeof QUALITY_FLOOR,
): string {
  if (quality === "frontier") return "Must stay frontier";
  if (quality === "good_enough") return "Good enough is fine";
  return "Cheapest that works";
}

export function countQualifiedTaskModels(task: keyof typeof TASKS): number {
  return Object.keys(MODEL_TIERS[task] ?? {}).length;
}
