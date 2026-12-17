import Decimal from "decimal.js-light";
import { expect, test } from "vitest";
import { MODEL_CATALOG, type ModelSku } from "../data/models";
import {
  MODEL_TIERS,
  type QualityTier,
  type TierPlacement,
} from "../data/tiers";
import { calculateWorkload, type WorkloadLine } from "./cost-engine";

const workload: WorkloadLine = {
  skuId: "gpt-6.3-astra",
  requestsPerMonth: 1_000,
  inputTokens: 4_000,
  outputTokens: 1_000,
  task: "chat",
  quality: "frontier",
  includeRouting: false,
};

test("prices the current on-demand spend from input and billed output", () => {
  const result = calculateWorkload([workload]);

  expect(result.currentMonthly).toBe("72");
  expect(JSON.parse(JSON.stringify(result))).toMatchObject({
    engineVersion: "1",
    catalogVersion: "2026-12-17.1",
    currentMonthly: "72",
  });
});

test.each([
  ["summarisation", "frontier"],
  ["summarisation", "good_enough"],
  ["rag", "frontier"],
] as const)(
  "keeps the incumbent and billing savings when %s has no %s replacement",
  (task, quality) => {
    const result = calculateWorkload([
      {
        ...workload,
        task,
        quality,
        batchablePercent: 100,
        repeatedPrefixPercent: 50,
      },
    ]).lines[0];

    expect(result?.replacements).toEqual([]);
    expect(result?.incumbent.skuId).toBe("gpt-6.3-astra");
    expect(result?.contributions).toMatchObject({ batch: "36", cache: "5.68" });
  },
);

test("offers the checked mid-tier replacement for good-enough RAG", () => {
  const result = calculateWorkload([
    { ...workload, task: "rag", quality: "good_enough" },
  ]);

  expect(result.lines[0]?.replacements).toMatchObject([
    { skuId: "claude-sonnet-5-5", tier: "mid" },
  ]);
});

test("includes Fable and Carbon in the frontier agentic comparison", () => {
  const result = calculateWorkload([{ ...workload, task: "agentic" }]);

  expect(
    result.lines[0]?.replacements.map(({ skuId, tier }) => ({ skuId, tier })),
  ).toEqual([
    { skuId: "gemini-4-carbon", tier: "frontier" },
    { skuId: "claude-fable-5-2", tier: "frontier" },
  ]);
});

test.each([
  ["deepseek-v4-pro", "5.5825"],
  ["deepseek-flash", "1.45"],
  ["deepseek-ai/DeepSeek-V4-Flash-0731", "0.42"],
] as const)(
  "prices %s using its own billing host and time bands",
  (skuId, expected) => {
    expect(calculateWorkload([{ ...workload, skuId }]).currentMonthly).toBe(
      expected,
    );
  },
);

test.each([
  ["gpt-6.3-astra", 272_000, "2216"],
  ["gpt-6.3-astra", 272_001, "4412.016"],
  ["claude-haiku-5-5", 100_000, "10.5"],
  ["claude-haiku-5-5", 100_001, "52.5005"],
] as const)(
  "prices the whole %s request at the band for %i input tokens",
  (skuId, inputTokens, expected) => {
    expect(
      calculateWorkload([{ ...workload, skuId, inputTokens }]).currentMonthly,
    ).toBe(expected);
  },
);

test.each([
  { requestsPerMonth: 0 },
  { requestsPerMonth: 1_000_000_001 },
  { requestsPerMonth: 1.5 },
  { inputTokens: -1 },
  { outputTokens: Number.NaN },
  { outputTokens: 0.5 },
  { inputTokens: 0, outputTokens: 0 },
  { repeatedPrefixPercent: -1 },
  { repeatedPrefixPercent: 100.1 },
  { batchablePercent: 101 },
  { batchablePercent: 2.5 },
  { task: "unsupported" as WorkloadLine["task"] },
  { quality: "unsupported" as WorkloadLine["quality"] },
  { includeRouting: "false" as unknown as boolean },
  { skuId: "unknown" },
  { inputTokens: 922_001 },
  { outputTokens: 128_001 },
  { skuId: "claude-fable-5-2", inputTokens: 999_001 },
] satisfies Partial<WorkloadLine>[])(
  "rejects invalid line fields %o",
  (overrides) => {
    expect(() => calculateWorkload([{ ...workload, ...overrides }])).toThrow(
      RangeError,
    );
  },
);

test("requires one to six lines with positive combined tokens", () => {
  expect(() => calculateWorkload([])).toThrow(RangeError);
  expect(() => calculateWorkload(Array(7).fill(workload))).toThrow(RangeError);
  expect(
    calculateWorkload([
      { ...workload, inputTokens: 0, requestsPerMonth: 1_000_000_000 },
    ]).currentMonthly,
  ).toBe("40000000");
});

test("batches only eligible volume and keeps fractional request allocations", () => {
  const result = priceIncumbent({
    ...workload,
    requestsPerMonth: 3,
    batchablePercent: 25,
  });

  expect(result.lines[0]?.stages).toMatchObject({
    starting: "0.216",
    batch: "0.189",
  });
  expect(result.lines[0]?.plan.allocations[0]?.slices).toMatchObject([
    { requests: "2.25", mode: "on-demand" },
    { requests: "0.75", mode: "batch" },
  ]);
});

test.each([
  [1_023, "48.184", "on-demand"],
  [1_024, "42.37568", "on-demand-cached"],
] as const)(
  "applies the paid 30-minute write tariff once per five eligible calls at %i prefix tokens",
  (inputTokens, expected, mode) => {
    const result = priceIncumbent({
      ...workload,
      inputTokens,
      repeatedPrefixPercent: 100,
    });

    expect(result.lines[0]?.stages.cache).toBe(expected);
    expect(result.lines[0]?.plan.allocations[0]?.slices[0]?.mode).toBe(mode);
  },
);

test.each([
  ["mistral-large-4-0", 127, "0.056644"],
  ["mistral-small-2603", 127, "0.01905"],
  ["gemini-4-carbon", 4_095, "16.38"],
  ["gemini-4-carbon", 4_096, "10.16416"],
  ["gemini-3.5-flash-lite", 4_095, "1.2285"],
  ["gemini-3.5-flash-lite", 4_096, "0.344064"],
] as const)(
  "honors %s's block, minimum, uncached tail, or unavailable rate at %i tokens",
  (skuId, inputTokens, expected) => {
    const result = priceIncumbent({
      ...workload,
      skuId,
      inputTokens,
      outputTokens: 0,
      repeatedPrefixPercent: 100,
    });

    expect(result.lines[0]?.stages.cache).toBe(expected);
  },
);

test.each([
  ["claude-sonnet-5-5", 50, "9", "7.58", "batch-cached"],
  ["mistral-large-4-0", 100, "2.45", "1.450064", "batch-cached"],
  [
    "deepseek-ai/DeepSeek-V4-Flash-0731",
    100,
    "0.42",
    "0.276",
    "on-demand-cached",
  ],
  ["deepseek-ai/DeepSeek-V4-Flash-0731", 25, "0.336", "0.336", "batch"],
  ["deepseek-flash", 0, "1.45", "1.45", "on-demand"],
] as const)(
  "chooses the cheapest valid mode for %s at %i percent prefix",
  (skuId, repeatedPrefixPercent, batch, cache, mode) => {
    const result = priceIncumbent({
      ...workload,
      skuId,
      repeatedPrefixPercent,
      batchablePercent: 100,
    });

    expect(result.lines[0]?.stages).toMatchObject({ batch, cache });
    expect(result.lines[0]?.plan.allocations[0]?.slices[0]?.mode).toBe(mode);
  },
);

function selectModels(...ids: string[]): readonly ModelSku[] {
  return MODEL_CATALOG.filter(({ id }) => ids.includes(id));
}

function priceIncumbent(line: WorkloadLine) {
  return calculateWorkload([line], {
    models: selectModels(line.skuId),
    tiers: MODEL_TIERS,
    version: "fixture",
  });
}

function fixtureSku(
  id: string,
  input: ModelSku["standard"]["input"],
  options: Partial<ModelSku> = {},
): ModelSku {
  return {
    id,
    label: id,
    group: "Mistral",
    billingHost: "Mistral",
    size: "mid",
    limits: { context: 100_000 },
    capabilities: { structuredOutput: true, tools: true },
    standard: { input, output: "0" },
    modelSource: "https://example.com/models",
    pricingSource: "https://example.com/pricing",
    ...options,
  };
}

function fit(tier: Exclude<QualityTier, "unrated"> = "mid"): TierPlacement {
  return {
    tier,
    source: "https://example.com/eval",
    rationale: "Controlled workload evaluation.",
  };
}

test("skips a billed cache write when its overhead costs more than the discounted reads save", () => {
  const model = fixtureSku("expensive-write", "1", {
    standard: { input: "1", output: "0", cacheRead: "0.10", cacheWrite: "5" },
    cache: {
      minPrefix: 512,
      writeTtl: "5 minutes",
      source: "https://example.com/cache",
    },
    batch: {
      factor: "0.5",
      supportsCache: true,
      source: "https://example.com/batch",
    },
  });
  const result = calculateWorkload(
    [
      {
        ...workload,
        skuId: model.id,
        repeatedPrefixPercent: 100,
        batchablePercent: 25,
      },
    ],
    { models: [model], tiers: MODEL_TIERS, version: "fixture" },
  );

  expect(
    result.lines[0]?.plan.allocations[0]?.slices.map(({ mode }) => mode),
  ).toEqual(["on-demand", "batch"]);
  expect(result.stages).toEqual({
    starting: "4",
    modelChange: "4",
    batch: "3.5",
    cache: "3.5",
  });
  expect(result.contributions.cache).toBe("0");
});

test.each([
  ["gpt-6.3-astra", 272_001, "2206.008", "1433.528"],
  ["claude-haiku-5-5", 100_001, "26.25025", "17.87525"],
] as const)(
  "uses the %s long-context cache read, write, and batch prices together",
  (skuId, inputTokens, batch, cache) => {
    const result = priceIncumbent({
      ...workload,
      skuId,
      inputTokens,
      repeatedPrefixPercent: 50,
      batchablePercent: 100,
    });

    expect(result.stages).toMatchObject({ batch, cache });
    expect(result.lines[0]?.plan.allocations[0]?.slices[0]?.mode).toBe(
      "batch-cached",
    );
  },
);

test("compares the incumbent and up to three full replacements ranked by optimized cost", () => {
  const withBatch = fixtureSku("has-batch", "2", {
    batch: {
      factor: "0.5",
      supportsCache: false,
      source: "https://example.com/batch",
    },
  });
  const result = calculateWorkload(
    [
      {
        ...workload,
        skuId: "incumbent",
        inputTokens: 1_000,
        outputTokens: 0,
        batchablePercent: 100,
        quality: "good_enough",
      },
    ],
    {
      version: "fixture",
      models: [
        fixtureSku("incumbent", "10"),
        fixtureSku("low-list", "1.50"),
        fixtureSku("fourth", "4"),
        fixtureSku("third", "3"),
        withBatch,
      ],
      tiers: {
        ...MODEL_TIERS,
        chat: {
          "has-batch": fit(),
          "low-list": fit(),
          third: fit(),
          fourth: fit(),
        },
      },
    },
  );

  expect(result.lines[0]?.incumbent).toMatchObject({
    skuId: "incumbent",
    monthlyCost: "10",
    tier: "unrated",
  });
  expect(result.lines[0]?.replacements).toMatchObject([
    {
      skuId: "has-batch",
      monthlyCost: "1",
      tier: "mid",
      tradeOff: "Controlled workload evaluation.",
    },
    { skuId: "low-list", monthlyCost: "1.5" },
    { skuId: "third", monthlyCost: "3" },
  ]);
});

test("prefers the incumbent on an exact tie, then ranks alternatives by tier, billing host, and SKU ID", () => {
  const models = [
    fixtureSku("incumbent", "1"),
    fixtureSku("zeta", "1"),
    fixtureSku("aaa-other-host", "1", { billingHost: "Google" }),
    fixtureSku("frontier-other-host", "1", { billingHost: "Google" }),
    fixtureSku("alpha", "1"),
  ];
  const line: WorkloadLine = {
    ...workload,
    skuId: "incumbent",
    quality: "good_enough",
    inputTokens: 1_000,
    outputTokens: 0,
  };
  const tiers = {
    ...MODEL_TIERS,
    chat: {
      "aaa-other-host": fit(),
      alpha: fit(),
      zeta: fit(),
      "frontier-other-host": fit("frontier"),
    },
  };

  const tie = calculateWorkload([line], { models, tiers, version: "fixture" });
  expect(tie.lines[0]?.plan.kind).toBe("keep");
  expect(tie.monthlySavings).toBe("0");
  expect(tie.lines[0]?.replacements.map(({ skuId }) => skuId)).toEqual([
    "frontier-other-host",
    "alpha",
    "zeta",
  ]);
  const reordered = calculateWorkload([line], {
    models: models.toReversed(),
    tiers,
    version: "fixture",
  });
  expect(reordered).toEqual(tie);
});

test("excludes cheap candidates that miss context, capability, quality, or evidence checks", () => {
  const line: WorkloadLine = {
    ...workload,
    skuId: "incumbent",
    task: "classification",
    quality: "good_enough",
  };
  const models = [
    fixtureSku("incumbent", "10"),
    fixtureSku("qualified", "3"),
    fixtureSku("short-context", "0.01", { limits: { context: 4_999 } }),
    fixtureSku("input-limit", "0.01", { limits: { input: 3_999 } }),
    fixtureSku("output-limit", "0.01", { limits: { output: 999 } }),
    fixtureSku("plain-text", "0.01", {
      capabilities: { structuredOutput: false, tools: true },
    }),
    fixtureSku("economy-tier", "0.01"),
    fixtureSku("no-evidence", "0.01"),
  ];
  const result = calculateWorkload([line], {
    models,
    version: "fixture",
    tiers: {
      ...MODEL_TIERS,
      classification: {
        qualified: fit(),
        "short-context": fit(),
        "input-limit": fit(),
        "output-limit": fit(),
        "plain-text": fit(),
        "economy-tier": fit("economy"),
      },
    },
  });
  expect(result.lines[0]?.replacements.map(({ skuId }) => skuId)).toEqual([
    "qualified",
  ]);
  expect(result.lines[0]?.plan.allocations[0]?.skuId).toBe("qualified");
});

test.each([
  [1, "0.001", "price-drop"],
  [49_999, "49.999", "price-drop"],
  [50_000, "50", "save-share"],
  [50_001, "50.001", "save-share"],
  [999_999, "999.999", "save-share"],
  [1_000_000, "1000", "save-share"],
  [1_000_001, "1000.001", "meterline-call"],
] as const)(
  "uses unrounded self-serve savings for %i calls",
  (requestsPerMonth, monthlySavings, cta) => {
    const model = fixtureSku("incumbent", "2", {
      batch: {
        factor: "0.5",
        supportsCache: false,
        source: "https://example.com/batch",
      },
    });
    const result = calculateWorkload(
      [
        {
          ...workload,
          skuId: model.id,
          inputTokens: 1_000,
          outputTokens: 0,
          batchablePercent: 100,
          requestsPerMonth,
        },
      ],
      { models: [model], tiers: MODEL_TIERS, version: "fixture" },
    );

    expect(result.monthlySavings).toBe(monthlySavings);
    expect(result.cta).toBe(cta);
    if (requestsPerMonth === 49_999) {
      expect(result.annualSavings).toBe("599.988");
      expect(result.meterline).toMatchObject({
        discountPercent: 20,
        additionalMonthlySavings: "9.9998",
        monthlyCost: "39.9992",
      });
      expect(result.contributions).toEqual({
        replacement: "0",
        routing: "0",
        batch: "49.999",
        cache: "0",
      });
    }
  },
);

test("scores a full replacement at its own batch and cache rates", () => {
  const catalog = {
    models: selectModels("gemini-4-carbon", "claude-sonnet-5-5"),
    tiers: MODEL_TIERS,
    version: "fixture",
  };
  const result = calculateWorkload(
    [
      {
        ...workload,
        skuId: "gemini-4-carbon",
        task: "code",
        quality: "good_enough",
        repeatedPrefixPercent: 50,
        batchablePercent: 40,
      },
    ],
    catalog,
  );

  expect(result.lines[0]?.plan).toMatchObject({
    kind: "replacement",
    allocations: [{ skuId: "claude-sonnet-5-5" }],
  });
  expect(result.lines[0]?.stages).toEqual({
    starting: "36",
    modelChange: "18",
    batch: "14.4",
    cache: "12.128",
  });
  expect(result.contributions).toEqual({
    replacement: "18",
    routing: "0",
    batch: "3.6",
    cache: "2.272",
  });
  expect(result.monthlySavings).toBe("23.872");
  expect(result.lines[0]?.monthlySavings).toBe("23.872");
  expect(result.lines[0]?.plan.reason).toContain("Sonnet 5.5");
});

test("attributes each lever against the previous stage and preserves a signed model change", () => {
  const models = selectModels("gemini-4-carbon", "claude-sonnet-5-5").map(
    (model) =>
      model.id === "gemini-4-carbon"
        ? ({ ...model, standard: { input: "1.50", output: "10" } } as const)
        : model,
  );
  const result = calculateWorkload(
    [
      {
        ...workload,
        skuId: "gemini-4-carbon",
        task: "code",
        quality: "good_enough",
        repeatedPrefixPercent: 50,
        batchablePercent: 100,
      },
    ],
    { models, tiers: MODEL_TIERS, version: "fixture" },
  );

  expect(result.stages).toEqual({
    starting: "16",
    modelChange: "18",
    batch: "9",
    cache: "7.58",
  });
  expect(result.lines[0]?.contributions).toEqual({
    replacement: "-2",
    routing: "0",
    batch: "9",
    cache: "1.42",
  });
  expect(result.monthlySavings).toBe("8.42");
});

test("defaults eligible frontier extraction to routing and conserves the fractional batch share", () => {
  const catalog = {
    models: selectModels("gemini-4-carbon", "claude-haiku-5-5"),
    tiers: MODEL_TIERS,
    version: "fixture",
  };
  const line: WorkloadLine = {
    skuId: "gemini-4-carbon",
    task: "classification",
    quality: "frontier",
    requestsPerMonth: 3,
    inputTokens: 800,
    outputTokens: 80,
    batchablePercent: 25,
  };

  const routed = calculateWorkload([line], catalog).lines[0];
  expect(routed?.stages).toEqual({
    starting: "0.0144",
    modelChange: "0.00738",
    batch: "0.0064575",
    cache: "0.0064575",
  });
  expect(routed?.plan).toMatchObject({
    kind: "routing",
    routing: { easySharePercent: 50 },
    allocations: [
      {
        branch: "easy",
        skuId: "claude-haiku-5-5",
        requests: "1.5",
        slices: [{ requests: "1.125" }, { requests: "0.375" }],
      },
      {
        branch: "hard",
        skuId: "gemini-4-carbon",
        requests: "1.5",
        slices: [{ requests: "1.125" }, { requests: "0.375" }],
      },
    ],
  });

  const strict = calculateWorkload(
    [{ ...line, includeRouting: false }],
    catalog,
  ).lines[0];
  expect(strict?.plan.kind).toBe("keep");
  expect(strict?.routingEligible).toBe(true);
  expect(strict?.stages.cache).toBe("0.0126");
});

test("routes hard traffic to a floor-qualified model when the incumbent lacks qualifying evidence", () => {
  const line: WorkloadLine = {
    ...workload,
    skuId: "incumbent",
    task: "classification",
    quality: "good_enough",
    inputTokens: 1_000,
    outputTokens: 0,
    includeRouting: true,
  };
  const models = [
    fixtureSku("incumbent", "10"),
    fixtureSku("hard", "2"),
    fixtureSku("easy", "1", { size: "economy" }),
    fixtureSku("unsupported-easy", "0.01", {
      size: "economy",
      capabilities: { structuredOutput: false, tools: false },
    }),
  ];
  const tiers = {
    ...MODEL_TIERS,
    classification: {
      hard: fit(),
      easy: fit("economy"),
      "unsupported-easy": fit("economy"),
    },
  };
  const catalog = { models, tiers, version: "fixture" };

  const routed = calculateWorkload([line], catalog);
  expect(routed.lines[0]?.plan).toMatchObject({
    kind: "routing",
    allocations: [
      { skuId: "easy", requests: "500" },
      { skuId: "hard", requests: "500" },
    ],
  });
  expect(routed.lines[0]?.incumbent).toMatchObject({
    skuId: "incumbent",
    monthlyCost: "10",
  });
  expect(routed.lines[0]?.replacements).toMatchObject([
    { skuId: "hard", monthlyCost: "2" },
  ]);
  expect(routed.contributions).toEqual({
    replacement: "0",
    routing: "8.5",
    batch: "0",
    cache: "0",
  });

  const cheapest = calculateWorkload(
    [{ ...line, quality: "cheapest" }],
    catalog,
  );
  expect(cheapest.lines[0]?.plan).toMatchObject({
    kind: "replacement",
    allocations: [{ skuId: "easy", requests: "1000" }],
  });
  expect(cheapest.contributions.routing).toBe("0");

  const noHard = calculateWorkload([line], {
    ...catalog,
    models: models.filter(({ id }) => id !== "hard"),
  });
  expect(noHard.lines[0]?.plan.kind).toBe("keep");
  expect(noHard.lines[0]?.routingEligible).toBe(false);
  expect(noHard.monthlySavings).toBe("0");
});

test("reconciles the aggregate waterfall exactly with routing and a recurring DeepSeek cache price", () => {
  const models = selectModels(
    "gemini-4-carbon",
    "claude-haiku-5-5",
    "deepseek-v4-pro",
  );
  const report = calculateWorkload(
    [
      {
        ...workload,
        skuId: "gemini-4-carbon",
        task: "classification",
        includeRouting: true,
        requestsPerMonth: 3,
        inputTokens: 800,
        outputTokens: 80,
        batchablePercent: 25,
      },
      {
        ...workload,
        skuId: "deepseek-v4-pro",
        task: "rag",
        repeatedPrefixPercent: 100,
      },
    ],
    { models, tiers: { ...MODEL_TIERS, rag: {} }, version: "fixture" },
  );
  const Exact = Decimal.clone({ precision: 90 });
  const contributions = Object.values(report.contributions).reduce(
    (sum, amount) => sum.plus(amount),
    new Exact(0),
  );

  expect(report.currentMonthly).toBe("5.5969");
  expect(report.contributions).toMatchObject({
    routing: "0.00702",
    batch: "0.0009225",
    replacement: "0",
  });
  expect(report.contributions.cache).toMatch(/^2\.4669333333333333/);
  expect(contributions.toFixed()).toBe(report.monthlySavings);
  expect(
    new Exact(report.currentMonthly)
      .minus(report.optimizedMonthly)
      .eq(contributions),
  ).toBe(true);
});
