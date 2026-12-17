import { MODEL_CATALOG, MODEL_GROUP_NAMES } from "../data/models";
import { TASKS, type QualityRequirement, type TaskType } from "../data/tiers";

export type { QualityRequirement, TaskType } from "../data/tiers";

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
}> = MODEL_GROUP_NAMES.map((group) => ({
  group,
  models: MODEL_CATALOG.filter((model) => model.group === group).map(
    (model) => ({
      skuId: model.id,
      label: model.label,
      providerGroup: group,
    }),
  ),
}));

export const TASK_PRESETS: ReadonlyArray<TaskPreset> = [
  {
    id: "chat",
    label: "Chat",
    inputTokens: 2000,
    outputTokens: 350,
    routingEasySharePercent: TASKS.chat.easySharePercent,
  },
  {
    id: "classification",
    label: "Classification / extraction",
    inputTokens: 800,
    outputTokens: 80,
    routingEasySharePercent: TASKS.classification.easySharePercent,
  },
  {
    id: "summarisation",
    label: "Summarisation",
    inputTokens: 4000,
    outputTokens: 400,
    routingEasySharePercent: TASKS.summarisation.easySharePercent,
  },
  {
    id: "code",
    label: "Code generation",
    inputTokens: 3000,
    outputTokens: 800,
    routingEasySharePercent: TASKS.code.easySharePercent,
  },
  {
    id: "rag",
    label: "RAG / Q&A",
    inputTokens: 4000,
    outputTokens: 400,
    routingEasySharePercent: TASKS.rag.easySharePercent,
  },
  {
    id: "agentic",
    label: "Agentic / multi-step",
    inputTokens: 6000,
    outputTokens: 800,
    routingEasySharePercent: TASKS.agentic.easySharePercent,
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
  routingEasySharePercent: TASKS.chat.easySharePercent,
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
