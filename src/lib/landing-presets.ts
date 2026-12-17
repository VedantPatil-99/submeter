export type TaskType =
  "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

export interface CatalogModelOption {
  skuId: string;
  label: string;
  providerGroup: string;
}

export interface TaskPreset {
  id: TaskType;
  label: string;
  inputTokens: number;
  outputTokens: number;
  routingEasySharePercent: number;
}

export const MODEL_GROUPS: ReadonlyArray<{
  group: string;
  models: ReadonlyArray<CatalogModelOption>;
}> = [
  {
    group: "OpenAI",
    models: [
      {
        skuId: "gpt-6.3-astra",
        label: "GPT-6.3 Astra",
        providerGroup: "OpenAI",
      },
      {
        skuId: "gpt-6.1-terra",
        label: "GPT-6.1 Terra",
        providerGroup: "OpenAI",
      },
      { skuId: "gpt-6-luna", label: "GPT-6 Luna", providerGroup: "OpenAI" },
    ],
  },
  {
    group: "Anthropic",
    models: [
      {
        skuId: "claude-fable-5-2",
        label: "Claude Fable 5.2",
        providerGroup: "Anthropic",
      },
      {
        skuId: "claude-sonnet-5-5",
        label: "Claude Sonnet 5.5",
        providerGroup: "Anthropic",
      },
      {
        skuId: "claude-haiku-5-5",
        label: "Claude Haiku 5.5",
        providerGroup: "Anthropic",
      },
    ],
  },
  {
    group: "Google",
    models: [
      {
        skuId: "gemini-4-carbon",
        label: "Gemini 4 Carbon",
        providerGroup: "Google",
      },
      {
        skuId: "gemini-4-hydrogen",
        label: "Gemini 4 Hydrogen",
        providerGroup: "Google",
      },
      {
        skuId: "gemini-3.5-flash-lite",
        label: "Gemini 3.5 Flash-Lite",
        providerGroup: "Google",
      },
    ],
  },
  {
    group: "Mistral",
    models: [
      {
        skuId: "mistral-large-4-0",
        label: "Mistral Large 4",
        providerGroup: "Mistral",
      },
      {
        skuId: "mistral-small-2603",
        label: "Mistral Small 4",
        providerGroup: "Mistral",
      },
      {
        skuId: "ministral-3b-2512",
        label: "Ministral 3 3B",
        providerGroup: "Mistral",
      },
    ],
  },
  {
    group: "DeepSeek",
    models: [
      {
        skuId: "deepseek-v4-pro",
        label: "DeepSeek V4-Pro-0813 (direct)",
        providerGroup: "DeepSeek",
      },
      {
        skuId: "deepseek-flash",
        label: "DeepSeek V4.1-Flash-1214 (direct)",
        providerGroup: "DeepSeek",
      },
      {
        skuId: "deepseek-ai/DeepSeek-V4-Flash-0731",
        label: "DeepSeek V4 Flash 0731 (DeepInfra)",
        providerGroup: "DeepSeek",
      },
    ],
  },
  {
    group: "DeepInfra open weights",
    models: [
      {
        skuId: "moonshotai/Kimi-K3.1-Pro",
        label: "Kimi K3.1 Pro",
        providerGroup: "DeepInfra open weights",
      },
      {
        skuId: "Qwen/Qwen4-35B-A3B",
        label: "Qwen4-35B-A3B",
        providerGroup: "DeepInfra open weights",
      },
      {
        skuId: "Qwen/Qwen3.5-9B",
        label: "Qwen3.5-9B",
        providerGroup: "DeepInfra open weights",
      },
    ],
  },
];

export const TASK_PRESETS: ReadonlyArray<TaskPreset> = [
  {
    id: "chat",
    label: "Chat",
    inputTokens: 2000,
    outputTokens: 350,
    routingEasySharePercent: 20,
  },
  {
    id: "classification",
    label: "Classification / extraction",
    inputTokens: 800,
    outputTokens: 80,
    routingEasySharePercent: 50,
  },
  {
    id: "summarisation",
    label: "Summarisation",
    inputTokens: 4000,
    outputTokens: 400,
    routingEasySharePercent: 25,
  },
  {
    id: "code",
    label: "Code generation",
    inputTokens: 3000,
    outputTokens: 800,
    routingEasySharePercent: 0,
  },
  {
    id: "rag",
    label: "RAG / Q&A",
    inputTokens: 4000,
    outputTokens: 400,
    routingEasySharePercent: 20,
  },
  {
    id: "agentic",
    label: "Agentic / multi-step",
    inputTokens: 6000,
    outputTokens: 800,
    routingEasySharePercent: 0,
  },
];

export const QUALITY_OPTIONS: ReadonlyArray<{
  id: QualityRequirement;
  label: string;
  hint: string;
}> = [
  {
    id: "frontier",
    label: "Must stay frontier",
    hint: "Frontier-benchmarked models only",
  },
  {
    id: "good_enough",
    label: "Good enough is fine",
    hint: "Mid-tier or frontier models with task evidence",
  },
  {
    id: "cheapest",
    label: "Cheapest that works",
    hint: "Any model with documented fit for the task",
  },
];

export const EXAMPLE_WORKLOAD_DESCRIPTION =
  "We run a support chat assistant on GPT-6.1 Terra (~40k chats/month, long repeated system prompt) plus a nightly job that classifies 200k support tickets.";

export const MAX_DESCRIPTION_CHARS = 3000;

const DEFAULT_TASK_PRESET: TaskPreset = {
  id: "chat",
  label: "Chat",
  inputTokens: 2000,
  outputTokens: 350,
  routingEasySharePercent: 20,
};

/**
 * Finds the documented token preset and routing share for a task type.
 */
export function getTaskPreset(task: TaskType): TaskPreset {
  return (
    TASK_PRESETS.find((preset) => preset.id === task) ?? DEFAULT_TASK_PRESET
  );
}

/**
 * Returns whether partial routing offers a distinct scenario for a task and
 * quality floor. Cheapest-that-works already allows economy replacements.
 */
export function isRoutingEligible(
  task: TaskType,
  quality: QualityRequirement,
): boolean {
  if (quality === "cheapest") {
    return false;
  }
  return getTaskPreset(task).routingEasySharePercent > 0;
}

export interface SampleWaterfallStage {
  id: string;
  stageCode: string;
  label: string;
  deltaMicroCents: number;
  runningMicroCents: number;
  detail: string;
}

/**
 * Synthetic reconciliation example from the Submeter specification:
 * 1,000 calls/mo, 4,000 input / 1,000 output tokens, 50% prefix, 40% batchable,
 * comparing Gemini 4 Carbon Standard against Claude Sonnet 5.5.
 */
export const SYNTHETIC_SAMPLE_REPORT = {
  workloadSummary:
    "Synthetic workload: 1,000 summarisation calls/mo · 4,000 input / 1,000 output tokens · 50% repeated prefix · 40% 24h batchable",
  incumbentModel: "Gemini 4 Carbon (Standard)",
  recommendedModel: "Claude Sonnet 5.5",
  baselineMonthly: "$36.00",
  optimizedMonthly: "$12.13",
  monthlySavings: "$23.87",
  annualSavings: "$286.46",
  meterlineAdditionalMonthlySavings: "$2.43",
  meterlineMonthlyTotal: "$9.70",
  catalogSnapshotLabel: "Pricing snapshot checked Dec 16, 2026",
  stages: [
    {
      id: "c0",
      stageCode: "C0",
      label: "Current on-demand baseline",
      deltaMicroCents: 36000,
      runningMicroCents: 36000,
      detail: "All 1,000 calls priced at Gemini 4 Carbon Standard list rates.",
    },
    {
      id: "c1",
      stageCode: "C1",
      label: "Model replacement (Claude Sonnet 5.5)",
      deltaMicroCents: -18000,
      runningMicroCents: 18000,
      detail: "Full replacement chosen before service-mode discounts.",
    },
    {
      id: "c2",
      stageCode: "C2",
      label: "24h batch pricing (40% share)",
      deltaMicroCents: -3600,
      runningMicroCents: 14400,
      detail:
        "Batch discount applied only to the 40% deferrable slice on the chosen model.",
    },
    {
      id: "c3",
      stageCode: "C3",
      label: "Prompt prefix cache (50% prefix)",
      deltaMicroCents: -2272,
      runningMicroCents: 12128,
      detail:
        "Cache reads and 5-minute writes priced after model and batch selection.",
    },
  ] satisfies ReadonlyArray<SampleWaterfallStage>,
} as const;
