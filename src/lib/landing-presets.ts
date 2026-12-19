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
