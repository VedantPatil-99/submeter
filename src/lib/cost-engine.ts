import Decimal from "decimal.js-light";
import {
  CATALOG_VERSION,
  HOURS_PER_WEEK,
  MODEL_CATALOG,
  type ModelSku,
} from "../data/models";
import {
  MODEL_TIERS,
  QUALITY_FLOOR,
  QUALITY_RANK,
  TASKS,
  type QualityRequirement,
  type TaskTiers,
  type TaskType,
} from "../data/tiers";

export interface WorkloadLine {
  readonly skuId: string;
  readonly requestsPerMonth: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly task: TaskType;
  readonly quality: QualityRequirement;
  readonly repeatedPrefixPercent?: number;
  readonly batchablePercent?: number;
  readonly includeRouting?: boolean;
}

const Money = Decimal.clone({ precision: 90, rounding: Decimal.ROUND_HALF_UP });
const TOKENS_PER_MILLION = 1_000_000;
const METERLINE_DISCOUNT_PERCENT = 20;
export const COST_ENGINE_VERSION = "1";

export interface CostCatalog {
  readonly version: string;
  readonly models: readonly ModelSku[];
  readonly tiers: TaskTiers;
}

const DEFAULT_CATALOG: CostCatalog = {
  version: CATALOG_VERSION,
  models: MODEL_CATALOG,
  tiers: MODEL_TIERS,
};

function weeklyPriceWeight(model: ModelSku) {
  const band = model.timeOfWeek;
  if (!band) return new Money(HOURS_PER_WEEK);
  return new Money(band.offPeakFactor)
    .times(HOURS_PER_WEEK - band.peakHours)
    .plus(band.peakHours);
}

function fitsContext(
  { inputTokens, outputTokens }: WorkloadLine,
  { limits }: ModelSku,
) {
  return (
    inputTokens <= (limits.input ?? Infinity) &&
    outputTokens <= (limits.output ?? Infinity) &&
    inputTokens + outputTokens <= (limits.context ?? Infinity)
  );
}

function fitsTask(task: TaskType, { capabilities }: ModelSku) {
  if (task === "classification") return capabilities.structuredOutput;
  if (task === "agentic") return capabilities.tools;
  return true;
}

function validateLine(line: WorkloadLine, model: ModelSku, index: number) {
  const prefix = `Workload ${index + 1}`;
  if (
    !Object.hasOwn(TASKS, line.task) ||
    !Object.hasOwn(QUALITY_FLOOR, line.quality) ||
    (line.includeRouting !== undefined &&
      typeof line.includeRouting !== "boolean")
  ) {
    throw new RangeError(
      `${prefix} requires a supported task, quality floor, and routing choice.`,
    );
  }
  if (
    !Number.isSafeInteger(line.requestsPerMonth) ||
    line.requestsPerMonth < 1 ||
    line.requestsPerMonth > 1_000_000_000
  ) {
    throw new RangeError(
      `${prefix} requires 1 to 1,000,000,000 monthly requests.`,
    );
  }
  if (
    !Number.isSafeInteger(line.inputTokens) ||
    !Number.isSafeInteger(line.outputTokens) ||
    line.inputTokens < 0 ||
    line.outputTokens < 0 ||
    line.inputTokens + line.outputTokens === 0
  ) {
    throw new RangeError(
      `${prefix} requires nonnegative whole token counts and at least one token.`,
    );
  }
  if (!fitsContext(line, model)) {
    throw new RangeError(`${prefix} exceeds the current model's token limits.`);
  }
  for (const percent of [line.repeatedPrefixPercent, line.batchablePercent]) {
    if (
      percent !== undefined &&
      (!Number.isInteger(percent) || percent < 0 || percent > 100)
    ) {
      throw new RangeError(
        `${prefix} requires whole percentages from 0 to 100.`,
      );
    }
  }
}

type Allocation = ReturnType<typeof optimizeAllocation>;
type PlanKind = "keep" | "replacement" | "routing";

function compareModels(
  a: ModelSku,
  b: ModelSku,
  incumbent: ModelSku,
  placements: TaskTiers[TaskType],
) {
  const tier =
    QUALITY_RANK[placements[b.id]?.tier ?? "unrated"] -
    QUALITY_RANK[placements[a.id]?.tier ?? "unrated"];
  const sameHost =
    Number(b.billingHost === incumbent.billingHost) -
    Number(a.billingHost === incumbent.billingHost);
  return tier || sameHost || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

function totalAllocation(
  allocations: readonly Allocation[],
  stage: "standardCost" | "batchCost" | "finalCost",
) {
  return allocations.reduce(
    (cost, allocation) => cost.plus(allocation[stage]),
    new Money(0),
  );
}

function attribution(
  stages: {
    starting: Decimal;
    modelChange: Decimal;
    batch: Decimal;
    cache: Decimal;
  },
  kind: PlanKind,
) {
  const modelChange = stages.starting.minus(stages.modelChange);
  return {
    replacement: kind === "replacement" ? modelChange.toFixed() : "0",
    routing: kind === "routing" ? modelChange.toFixed() : "0",
    batch: stages.modelChange.minus(stages.batch).toFixed(),
    cache: stages.batch.minus(stages.cache).toFixed(),
  };
}

function routingPlan(
  line: WorkloadLine,
  incumbent: ModelSku,
  requests: Decimal,
  fitting: readonly ModelSku[],
  floorQualified: readonly ModelSku[],
  placements: TaskTiers[TaskType],
) {
  const easySharePercent = TASKS[line.task].easySharePercent;
  if (line.quality === "cheapest" || easySharePercent === 0) return;

  const easyRequests = requests.times(easySharePercent).div(100);
  const hardRequests = requests.minus(easyRequests);
  // The easy slice uses the cheapest compatible economy model with documented task fit.
  // The hard slice uses a model that meets the selected quality floor.
  const easyModels = fitting.filter(
    (model) => model.size === "economy" && placements[model.id],
  );
  const cheapest = (models: readonly ModelSku[], count: Decimal) =>
    models
      .map((model) => optimizeAllocation(line, model, count))
      .sort(
        (a, b) =>
          a.finalCost.cmp(b.finalCost) ||
          compareModels(a.model, b.model, incumbent, placements),
      )[0];
  const easy = cheapest(easyModels, easyRequests);
  const hard = floorQualified.includes(incumbent)
    ? optimizeAllocation(line, incumbent, hardRequests)
    : cheapest(floorQualified, hardRequests);
  if (!easy || !hard || easy.details.skuId === hard.details.skuId) return;

  return {
    easySharePercent,
    assumption:
      "The gate identifies easy requests before inference and sends uncertain requests straight to the hard model. Both branches have the same batchable share.",
    allocations: [easy, hard] as const,
  };
}

export function calculateWorkload(
  lines: readonly WorkloadLine[],
  catalog: CostCatalog = DEFAULT_CATALOG,
) {
  if (lines.length < 1 || lines.length > 6)
    throw new RangeError("Provide one to six workload lines.");
  const results = lines.map((line, index) => {
    const model = catalog.models.find(({ id }) => id === line.skuId);
    if (!model)
      throw new RangeError(`Unknown current SKU on workload ${index + 1}.`);
    validateLine(line, model, index);
    const requests = new Money(line.requestsPerMonth);
    const incumbent = optimizeAllocation(line, model, requests);
    const placements = catalog.tiers[line.task];
    const floor = QUALITY_RANK[QUALITY_FLOOR[line.quality]];
    const fitting = catalog.models.filter(
      (candidate) =>
        fitsContext(line, candidate) && fitsTask(line.task, candidate),
    );
    const eligible = fitting.filter(
      (candidate) =>
        QUALITY_RANK[placements[candidate.id]?.tier ?? "unrated"] >= floor,
    );
    const ranked = eligible
      .filter((candidate) => candidate !== model)
      .map((candidate) => optimizeAllocation(line, candidate, requests))
      .sort(
        (a, b) =>
          a.finalCost.cmp(b.finalCost) ||
          compareModels(a.model, b.model, model, placements),
      );
    const bestReplacement = ranked[0];
    const allocation = bestReplacement?.finalCost.lt(incumbent.finalCost)
      ? bestReplacement
      : incumbent;
    const routing = routingPlan(
      line,
      model,
      requests,
      fitting,
      eligible,
      placements,
    );
    const routeComparison =
      routing &&
      totalAllocation(routing.allocations, "finalCost").cmp(
        allocation.finalCost,
      );
    const winner =
      line.includeRouting !== false &&
      routing &&
      (routeComparison === -1 ||
        (routeComparison === 0 &&
          allocation !== incumbent &&
          compareModels(
            routing.allocations[1].model,
            allocation.model,
            model,
            placements,
          ) < 0))
        ? routing
        : undefined;
    const allocations = winner?.allocations ?? [allocation];
    const kind: PlanKind = winner
      ? "routing"
      : allocation === incumbent
        ? "keep"
        : "replacement";
    const finalCost = totalAllocation(allocations, "finalCost");
    const stages = {
      starting: usd(incumbent.standardCost),
      modelChange: usd(totalAllocation(allocations, "standardCost")),
      batch: usd(totalAllocation(allocations, "batchCost")),
      cache: usd(finalCost),
    };
    const report = {
      stages: {
        starting: stages.starting.toFixed(),
        modelChange: stages.modelChange.toFixed(),
        batch: stages.batch.toFixed(),
        cache: stages.cache.toFixed(),
      },
      contributions: attribution(stages, kind),
      monthlySavings: stages.starting.minus(stages.cache).toFixed(),
      routingEligible: routing !== undefined,
      incumbent: {
        skuId: model.id,
        monthlyCost: stages.starting.toFixed(),
        optimizedMonthlyCost: usd(incumbent.finalCost).toFixed(),
        tier: placements[model.id]?.tier ?? "unrated",
      },
      replacements: ranked.slice(0, 3).map((option) => {
        const skuId = option.details.skuId;
        const placement = placements[skuId];
        return {
          skuId,
          monthlyCost: usd(option.finalCost).toFixed(),
          tier: placement?.tier ?? "unrated",
          tradeOff: placement?.rationale,
        };
      }),
      plan: {
        kind,
        reason: winner
          ? `Route easy calls to ${winner.allocations[0].model.label} and hard calls to ${winner.allocations[1].model.label} under the assumed confidence gate.`
          : kind === "replacement"
            ? `${allocation.model.label} meets the selected task tier and gives the lowest modeled cost.`
            : `${model.label} is the lowest-cost option after applying eligible billing modes.`,
        allocations: winner
          ? [
              { ...winner.allocations[0].details, branch: "easy" as const },
              { ...winner.allocations[1].details, branch: "hard" as const },
            ]
          : allocations.map(({ details }) => ({
              ...details,
              branch: "all" as const,
            })),
        routing: winner && {
          easySharePercent: winner.easySharePercent,
          assumption: winner.assumption,
        },
      },
    };
    return {
      report,
      weeklyWeightedSavings: incumbent.standardCost.minus(finalCost),
    };
  });
  const lineReports = results.map(({ report }) => report);
  const sumStage = (stage: keyof (typeof lineReports)[number]["stages"]) =>
    lineReports.reduce(
      (total, line) => total.plus(line.stages[stage]),
      new Money(0),
    );
  const sumContribution = (
    lever: keyof (typeof lineReports)[number]["contributions"],
  ) =>
    lineReports
      .reduce(
        (total, line) => total.plus(line.contributions[lever]),
        new Money(0),
      )
      .toFixed();
  const current = sumStage("starting");
  const optimized = sumStage("cache");
  const monthlySavings = current.minus(optimized);
  const exactSavings = results.reduce(
    (total, line) => total.plus(line.weeklyWeightedSavings),
    new Money(0),
  );
  const cta = exactSavings.lt(50 * HOURS_PER_WEEK)
    ? "price-drop"
    : exactSavings.gt(1_000 * HOURS_PER_WEEK)
      ? "meterline-call"
      : "save-share";
  const commitmentSavings = optimized
    .times(METERLINE_DISCOUNT_PERCENT)
    .div(100);
  return {
    engineVersion: COST_ENGINE_VERSION,
    catalogVersion: catalog.version,
    currentMonthly: current.toFixed(),
    optimizedMonthly: optimized.toFixed(),
    monthlySavings: monthlySavings.toFixed(),
    annualSavings: monthlySavings.times(12).toFixed(),
    cta,
    meterline: {
      discountPercent: METERLINE_DISCOUNT_PERCENT,
      additionalMonthlySavings: commitmentSavings.toFixed(),
      monthlyCost: optimized.minus(commitmentSavings).toFixed(),
    },
    stages: {
      starting: current.toFixed(),
      modelChange: sumStage("modelChange").toFixed(),
      batch: sumStage("batch").toFixed(),
      cache: optimized.toFixed(),
    },
    contributions: {
      replacement: sumContribution("replacement"),
      routing: sumContribution("routing"),
      batch: sumContribution("batch"),
      cache: sumContribution("cache"),
    },
    lines: lineReports,
  };
}

/** Project recurring weekly fractions into serializable USD. Use those same values for adjacent deltas. */
function usd(amount: Decimal) {
  return amount.div(HOURS_PER_WEEK).toDecimalPlaces(45);
}

function longContextBand(line: WorkloadLine, model: ModelSku) {
  return model.longContext &&
    line.inputTokens > model.longContext.aboveInputTokens
    ? model.longContext
    : undefined;
}

function onDemandPerCall(line: WorkloadLine, model: ModelSku) {
  const band = longContextBand(line, model);
  return new Money(model.standard.input)
    .times(band?.inputAndCacheFactor ?? 1)
    .times(line.inputTokens)
    .plus(
      new Money(model.standard.output)
        .times(band?.outputFactor ?? 1)
        .times(line.outputTokens),
    )
    .times(weeklyPriceWeight(model))
    .div(TOKENS_PER_MILLION);
}

function cacheDiscount(line: WorkloadLine, model: ModelSku) {
  const prefix = Math.floor(
    (line.inputTokens * (line.repeatedPrefixPercent ?? 0)) / 100,
  );
  const { cache, standard } = model;
  if (
    !cache ||
    standard.cacheRead === undefined ||
    prefix < (cache.minPrefix ?? 1) ||
    line.inputTokens < (cache.minInput ?? 0)
  ) {
    return new Money(0);
  }
  const cappedPrefix = Math.min(
    prefix,
    Math.max(0, line.inputTokens - (cache.uncachedTail ?? 0)),
  );
  const block = cache.blockSize ?? 1;
  const eligiblePrefix = Math.floor(cappedPrefix / block) * block;
  const blended = new Money(standard.cacheRead)
    .times("0.8")
    .plus(new Money(standard.cacheWrite ?? standard.input).times("0.2"));
  return new Money(standard.input)
    .minus(blended)
    .times(eligiblePrefix)
    .times(longContextBand(line, model)?.inputAndCacheFactor ?? 1)
    .times(weeklyPriceWeight(model))
    .div(TOKENS_PER_MILLION);
}

function optimizeAllocation(
  line: WorkloadLine,
  model: ModelSku,
  requests: Decimal,
) {
  const perCall = onDemandPerCall(line, model);
  const discount = cacheDiscount(line, model);
  const useCache = discount.gt(0);
  const onDemandBest = useCache ? perCall.minus(discount) : perCall;
  const flexible = requests.times(line.batchablePercent ?? 0).div(100);
  const slices = [
    { timing: "immediate", requests: requests.minus(flexible) },
    { timing: "flexible", requests: flexible },
  ]
    .filter((slice) => !slice.requests.isZero())
    .map((slice) => {
      const batch = slice.timing === "flexible" ? model.batch : undefined;
      const batchWithCache = batch?.supportsCache && useCache;
      const batchBest = batch
        ? (batchWithCache ? onDemandBest : perCall).times(batch.factor)
        : undefined;
      const useBatch = batch && batchBest?.lt(onDemandBest);
      const mode = useBatch
        ? batchWithCache
          ? "batch-cached"
          : "batch"
        : useCache
          ? "on-demand-cached"
          : "on-demand";
      return {
        batchCost: (useBatch ? perCall.times(batch.factor) : perCall).times(
          slice.requests,
        ),
        finalCost: (useBatch && batchBest ? batchBest : onDemandBest).times(
          slice.requests,
        ),
        details: {
          timing: slice.timing,
          requests: slice.requests.toFixed(),
          mode,
        },
      };
    });
  return {
    standardCost: perCall.times(requests),
    model,
    batchCost: slices.reduce(
      (total, slice) => total.plus(slice.batchCost),
      new Money(0),
    ),
    finalCost: slices.reduce(
      (total, slice) => total.plus(slice.finalCost),
      new Money(0),
    ),
    details: {
      skuId: model.id,
      requests: requests.toFixed(),
      slices: slices.map((slice) => slice.details),
    },
  };
}
