export const CATALOG_CHECKED_ON = "2026-12-17";
export const CATALOG_VERSION = "2026-12-17.1";

export const MODEL_GROUP_NAMES = [
  "OpenAI",
  "Anthropic",
  "Google",
  "Mistral",
  "DeepSeek",
  "DeepInfra open weights",
] as const;

type ModelGroup = (typeof MODEL_GROUP_NAMES)[number];
type BillingHost = Exclude<ModelGroup, "DeepInfra open weights"> | "DeepInfra";
type Rate = `${number}`;

export interface TokenRates {
  readonly input: Rate;
  readonly output: Rate;
  readonly cacheRead?: Rate;
  readonly cacheWrite?: Rate;
}

export interface ModelSku {
  readonly id: string;
  readonly label: string;
  readonly group: ModelGroup;
  readonly billingHost: BillingHost;
  readonly size: "flagship" | "mid" | "economy";
  readonly aliases?: readonly string[];
  readonly limits: {
    readonly input?: number;
    readonly output?: number;
    readonly context?: number;
  };
  readonly capabilities: {
    readonly structuredOutput: boolean;
    readonly tools: boolean;
  };
  /** USD per million tokens. The short-context Standard band, or weekday peak. */
  readonly standard: TokenRates;
  readonly longContext?: {
    readonly aboveInputTokens: number;
    readonly inputAndCacheFactor: Rate;
    readonly outputFactor: Rate;
  };
  readonly timeOfWeek?: {
    readonly peakHours: number;
    readonly offPeakFactor: Rate;
  };
  readonly cache?: {
    readonly minInput?: number;
    readonly minPrefix?: number;
    readonly blockSize?: number;
    readonly uncachedTail?: number;
    readonly writeTtl?: "5 minutes" | "30 minutes";
    readonly source: string;
  };
  readonly batch?: {
    readonly factor: Rate;
    readonly supportsCache: boolean;
    readonly source: string;
  };
  readonly pricingSource: string;
  readonly modelSource: string;
}

export const HOURS_PER_WEEK = 168;
export const PRICING_SOURCES = {
  openAI: "https://developers.openai.com/api/docs/pricing",
  anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  google: "https://aistudio.google.com/docs/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepSeek: "https://api-docs.deepseek.com/quick_start/pricing/",
  deepInfra: "https://deepinfra.com/pricing",
} as const;

const textAndTools = { structuredOutput: true, tools: true };

const openAI = {
  group: "OpenAI",
  billingHost: "OpenAI",
  limits: { input: 922_000, output: 128_000, context: 1_050_000 },
  capabilities: textAndTools,
  longContext: {
    aboveInputTokens: 272_000,
    inputAndCacheFactor: "2",
    outputFactor: "1.5",
  },
  cache: {
    minPrefix: 1_024,
    writeTtl: "30 minutes",
    source: "https://developers.openai.com/api/docs/guides/prompt-caching",
  },
  batch: {
    factor: "0.5",
    supportsCache: true,
    source: "https://developers.openai.com/api/docs/guides/batch",
  },
  pricingSource: PRICING_SOURCES.openAI,
} as const;

const anthropic = {
  group: "Anthropic",
  billingHost: "Anthropic",
  limits: { output: 128_000, context: 1_000_000 },
  capabilities: textAndTools,
  cache: {
    minPrefix: 512,
    writeTtl: "5 minutes",
    source:
      "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
  },
  batch: {
    factor: "0.5",
    supportsCache: true,
    source: `${PRICING_SOURCES.anthropic}#batch-processing`,
  },
  pricingSource: PRICING_SOURCES.anthropic,
} as const;

const google = {
  group: "Google",
  billingHost: "Google",
  limits: { input: 1_048_576, output: 65_536 },
  capabilities: textAndTools,
  cache: {
    minInput: 4_096,
    minPrefix: 4_096,
    source: "https://aistudio.google.com/docs/caching",
  },
  batch: {
    factor: "0.5",
    supportsCache: true,
    source: "https://aistudio.google.com/docs/batch-api",
  },
} as const;

const gemini4 = {
  ...google,
  limits: { ...google.limits, context: 1_048_576 },
  cache: { ...google.cache, uncachedTail: 2_050 },
} as const;

const mistral = {
  group: "Mistral",
  billingHost: "Mistral",
  limits: { context: 256_000 },
  capabilities: textAndTools,
  batch: {
    factor: "0.5",
    supportsCache: false,
    source: "https://docs.mistral.ai/inference/batch-processing",
  },
  pricingSource: PRICING_SOURCES.mistral,
} as const;

// DeepSeek consolidates direct API model specs on its Models & Pricing page.
const deepSeek = {
  group: "DeepSeek",
  billingHost: "DeepSeek",
  limits: { output: 384_000, context: 1_000_000 },
  capabilities: textAndTools,
  timeOfWeek: { peakHours: 35, offPeakFactor: "0.5" },
  cache: { source: "https://api-docs.deepseek.com/guides/kv_cache/" },
  pricingSource: PRICING_SOURCES.deepSeek,
} as const;

const deepInfra = {
  group: "DeepInfra open weights",
  billingHost: "DeepInfra",
  limits: { context: 1_048_576 },
  capabilities: textAndTools,
  batch: {
    factor: "0.8",
    supportsCache: false,
    source: "https://docs.deepinfra.com/batch/introduction",
  },
  cache: { source: "https://docs.deepinfra.com/chat/prompt-caching" },
} as const;

export const MODEL_CATALOG = [
  {
    ...openAI,
    id: "gpt-6.3-astra",
    label: "GPT-6.3 Astra",
    size: "flagship",
    standard: { input: "8", output: "40", cacheRead: "0.40", cacheWrite: "10" },
    modelSource: "https://developers.openai.com/api/docs/models/gpt-6.3-astra",
  },
  {
    ...openAI,
    id: "gpt-6.1-terra",
    label: "GPT-6.1 Terra",
    size: "mid",
    limits: { context: 1_050_000, output: 128_000 },
    standard: {
      input: "1",
      output: "5",
      cacheRead: "0.05",
      cacheWrite: "1.25",
    },
    modelSource: "https://developers.openai.com/api/docs/models/gpt-6.1-terra",
  },
  {
    ...openAI,
    id: "gpt-6-luna",
    label: "GPT-6 Luna",
    size: "economy",
    limits: { context: 1_050_000, output: 128_000 },
    standard: {
      input: "0.10",
      output: "0.50",
      cacheRead: "0.01",
      cacheWrite: "0.125",
    },
    modelSource: "https://developers.openai.com/api/docs/models/gpt-6-luna",
  },
  {
    ...anthropic,
    id: "claude-fable-5-2",
    label: "Claude Fable 5.2",
    size: "flagship",
    standard: { input: "8", output: "40", cacheRead: "0.20", cacheWrite: "10" },
    modelSource:
      "https://platform.claude.com/docs/en/models/fable-5-2/overview",
  },
  {
    ...anthropic,
    id: "claude-sonnet-5-5",
    label: "Claude Sonnet 5.5",
    size: "mid",
    standard: {
      input: "2",
      output: "10",
      cacheRead: "0.10",
      cacheWrite: "2.50",
    },
    modelSource:
      "https://platform.claude.com/docs/en/models/sonnet-5-5/overview",
  },
  {
    ...anthropic,
    id: "claude-haiku-5-5",
    label: "Claude Haiku 5.5",
    size: "economy",
    standard: {
      input: "0.10",
      output: "0.50",
      cacheRead: "0.01",
      cacheWrite: "0.125",
    },
    longContext: {
      aboveInputTokens: 100_000,
      inputAndCacheFactor: "5",
      outputFactor: "5",
    },
    modelSource:
      "https://platform.claude.com/docs/en/models/haiku-5-5/overview",
  },
  {
    ...gemini4,
    id: "gemini-4-carbon",
    label: "Gemini 4 Carbon",
    size: "flagship",
    standard: { input: "4", output: "20", cacheRead: "0.20" },
    pricingSource: `${PRICING_SOURCES.google}#gemini-4-carbon`,
    modelSource: "https://aistudio.google.com/docs/models/gemini-4-carbon",
  },
  {
    ...gemini4,
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    size: "mid",
    standard: { input: "1.50", output: "7.50", cacheRead: "0.075" },
    pricingSource: `${PRICING_SOURCES.google}#gemini-4-hydrogen`,
    modelSource: "https://aistudio.google.com/docs/models/gemini-4-hydrogen",
  },
  {
    ...google,
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    size: "economy",
    standard: { input: "0.30", output: "2.50", cacheRead: "0.03" },
    pricingSource: `${PRICING_SOURCES.google}#gemini-3.5-flash-lite`,
    modelSource:
      "https://aistudio.google.com/docs/models/gemini-3.5-flash-lite",
  },
  {
    ...mistral,
    id: "mistral-large-4-0",
    label: "Mistral Large 4",
    size: "flagship",
    limits: { context: 1_000_000 },
    standard: { input: "0.70", output: "2.10", cacheRead: "0.07" },
    cache: {
      minPrefix: 64,
      blockSize: 64,
      source:
        "https://docs.mistral.ai/inference/conversations/advanced/prompt-caching",
    },
    batch: { ...mistral.batch, supportsCache: true },
    modelSource: "https://docs.mistral.ai/models/mistral-large-4-0",
  },
  {
    ...mistral,
    id: "mistral-small-2603",
    label: "Mistral Small 4",
    size: "mid",
    standard: { input: "0.15", output: "0.60" },
    modelSource: "https://docs.mistral.ai/models/mistral-small-4-0-26-03",
  },
  {
    ...mistral,
    id: "ministral-3b-2512",
    label: "Ministral 3 3B",
    size: "economy",
    standard: { input: "0.10", output: "0.10" },
    modelSource: "https://docs.mistral.ai/models/ministral-3-3b-25-12",
  },
  {
    ...deepSeek,
    id: "deepseek-v4-pro",
    label: "DeepSeek V4-Pro-0813 (direct)",
    size: "flagship",
    aliases: ["DeepSeek V4-Pro-0813", "DeepSeek-V4-Pro-0813"],
    standard: { input: "1.32", output: "3.96", cacheRead: "0.044" },
    modelSource: PRICING_SOURCES.deepSeek,
  },
  {
    ...deepSeek,
    id: "deepseek-flash",
    label: "DeepSeek V4.1-Flash-1214 (direct)",
    size: "mid",
    aliases: [
      "deepseek-v4-flash",
      "deepseek-v4-flash-vision-exp",
      "DeepSeek-V4.1-Flash-1214",
      "DeepSeek V4.1-Flash-1214",
    ],
    standard: { input: "0.30", output: "1.20", cacheRead: "0.006" },
    modelSource: PRICING_SOURCES.deepSeek,
  },
  {
    ...deepInfra,
    id: "deepseek-ai/DeepSeek-V4-Flash-0731",
    label: "DeepSeek V4 Flash 0731 (DeepInfra)",
    group: "DeepSeek",
    size: "economy",
    aliases: ["DeepSeek-V4-Flash-0731", "DeepSeek V4 Flash 0731"],
    standard: { input: "0.06", output: "0.18", cacheRead: "0.015" },
    pricingSource: "https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731",
    modelSource: "https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731",
  },
  {
    ...deepInfra,
    id: "moonshotai/Kimi-K3.1-Pro",
    label: "Kimi K3.1 Pro",
    size: "flagship",
    aliases: ["Kimi-K3.1-Pro"],
    standard: { input: "2", output: "10", cacheRead: "0.20" },
    pricingSource: PRICING_SOURCES.deepInfra,
    modelSource: "https://deepinfra.com/moonshotai/Kimi-K3.1-Pro",
  },
  {
    ...deepInfra,
    id: "Qwen/Qwen4-35B-A3B",
    label: "Qwen4-35B-A3B",
    size: "mid",
    standard: { input: "0.06", output: "0.36", cacheRead: "0.003" },
    pricingSource: "https://deepinfra.com/Qwen/Qwen4-35B-A3B",
    modelSource: "https://deepinfra.com/Qwen/Qwen4-35B-A3B",
  },
  {
    ...deepInfra,
    id: "Qwen/Qwen3.5-9B",
    label: "Qwen3.5-9B",
    size: "economy",
    limits: { context: 262_144 },
    standard: { input: "0.10", output: "0.15" },
    pricingSource: "https://deepinfra.com/Qwen/Qwen3.5-9B",
    modelSource: "https://deepinfra.com/Qwen/Qwen3.5-9B",
  },
] as const satisfies readonly ModelSku[];

export type SkuId = (typeof MODEL_CATALOG)[number]["id"];

/** Broad family names are deliberately absent. Resolve only an unambiguous SKU or label. */
export function resolveSku(input: string): ModelSku | undefined {
  const key = input.trim().toLowerCase();
  const catalog: readonly ModelSku[] = MODEL_CATALOG;
  const exact = catalog.find((model) => model.id.toLowerCase() === key);
  if (exact) return exact;

  const matches = catalog.filter((model) =>
    [model.label, ...(model.aliases ?? [])].some(
      (alias) => alias.toLowerCase() === key,
    ),
  );
  return matches.length === 1 ? matches[0] : undefined;
}
