import type { SkuId } from "./models";

export const TASKS = {
  chat: { label: "Chat", easySharePercent: 20 },
  classification: { label: "Classification/extraction", easySharePercent: 50 },
  summarisation: { label: "Summarisation", easySharePercent: 25 },
  code: { label: "Code generation", easySharePercent: 0 },
  rag: { label: "RAG/Q&A", easySharePercent: 20 },
  agentic: { label: "Agentic/multi-step", easySharePercent: 0 },
} as const;

export type TaskType = keyof typeof TASKS;

export const QUALITY_RANK = {
  unrated: 0,
  economy: 1,
  mid: 2,
  frontier: 3,
} as const;
export type QualityTier = keyof typeof QUALITY_RANK;

export const QUALITY_FLOOR = {
  frontier: "frontier",
  good_enough: "mid",
  cheapest: "economy",
} as const;
export type QualityRequirement = keyof typeof QUALITY_FLOOR;

export interface TierPlacement {
  readonly tier: Exclude<QualityTier, "unrated">;
  readonly source: string;
  readonly rationale: string;
}

export type TaskTiers = Readonly<
  Record<TaskType, Readonly<Partial<Record<string, TierPlacement>>>>
>;
type CatalogTiers = {
  readonly [Task in TaskType]: Readonly<Partial<Record<SkuId, TierPlacement>>>;
};

const textArena = "https://arena.ai/leaderboard/chat/text";
const openAISelection =
  "https://developers.openai.com/api/docs/guides/model-selection";
const haiku = "https://platform.claude.com/docs/en/models/haiku-5-5/overview";
const claudeKnowledgeWork =
  "https://claude.com/resources/articles/using-claude-opus-5-5-as-your-daily-driver-for-knowledge-work";
const geminiSelection = "https://aistudio.google.com/docs/choosing-a-model";
const hydrogen =
  "https://deepmind.google/models/model-cards/gemini-4-hydrogen/";
const carbon = "https://deepmind.google/models/model-cards/gemini-4-carbon/";
const flashLite =
  "https://deepmind.google/models/model-cards/gemini-3-5-flash-lite/";
const extraction =
  "https://github.com/run-llama/ExtractBench#extractbench-pro-leaderboard";
const scienceExtraction =
  "https://storage.googleapis.com/deepmind-media/papers/google_deepmind_science_accurate_scientific_dataset_curation_with_gemini.pdf";
const astraEval =
  "https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence";
const automationBench =
  "https://artificialanalysis.ai/evaluations/automationbench-aa";
const fableCode = "https://artificialanalysis.ai/evaluations/frontiercode-2-0";
const deepSeekUpdate =
  "https://api-docs.deepseek.com/updates/#deepseek-v41-flash-1214-update";
const deepSeekHosted =
  "https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731";
const kimi = "https://www.kimi.ai/blog/kimi-k3-1-pro";
const qwen4 = "https://deepinfra.com/Qwen/Qwen4-35B-A3B";
const qwen9B = "https://deepinfra.com/Qwen/Qwen3.5-9B";
const mistralLarge = "https://mistral.ai/news/mistral-large-4/";
const ministral =
  "https://legal.mistral.ai/documents/Ministral%203%20-%203B%20-%20Technical%20Documentation%20for%20Downstream%20Providers.pdf#page=6";

function placement(
  tier: TierPlacement["tier"],
  source: string,
  rationale: string,
): TierPlacement {
  return { tier, source, rationale };
}

/** The remaining catalog pairs are unrated and ineligible for new allocations. */
export const MODEL_TIERS = {
  chat: {
    "gpt-6.3-astra": placement(
      "frontier",
      textArena,
      "Text Arena overall human preference places Astra Max first in the checked snapshot. Match the tested effort for this quality signal.",
    ),
    "gemini-4-carbon": placement(
      "frontier",
      textArena,
      "Carbon High ranks second overall in Text Arena. Interactive preference is the comparison scope.",
    ),
    "claude-fable-5-2": placement(
      "frontier",
      textArena,
      "Fable Max ranks sixth overall in Text Arena. The judgment applies to comparable chat settings.",
    ),
    "gpt-6.1-terra": placement(
      "economy",
      "https://developers.openai.com/api/docs/models/gpt-6.1-terra",
      "OpenAI documents natural writing. This supports straightforward text assistance with a local check for conversation quality.",
    ),
    "gemini-4-hydrogen": placement(
      "mid",
      "https://arena.ai/leaderboard/chat/text?scoring=raw",
      "Hydrogen xHigh ranks seventh in the December 15 raw Text Arena snapshot. This supports broad chat use. Check preference at the production thinking level.",
    ),
    "gemini-3.5-flash-lite": placement(
      "economy",
      geminiSelection,
      "Google documents low-thinking, latency-sensitive chat. Limit the judgment to straightforward turns.",
    ),
  },
  classification: {
    "gemini-4-carbon": placement(
      "frontier",
      scienceExtraction,
      "Carbon is among the leading systems for field accuracy in Google’s scientific curation study, Figure 3A. The agent and task-specific skills can affect performance.",
    ),
    "claude-fable-5-2": placement(
      "frontier",
      scienceExtraction,
      "Fable is among the leading systems in the same schema-guided scientific curation study. The judgment transfers cautiously to complex extraction and requires a ticket-specific check.",
    ),
    "gpt-6.1-terra": placement(
      "mid",
      extraction,
      "ExtractBench evaluates Codex with Terra on schema-guided document extraction. Results include field-value metrics and depend on the Codex pipeline.",
    ),
    "gemini-4-hydrogen": placement(
      "mid",
      extraction,
      "The ExtractBench Pro Gemini CLI entry reports 42% perfect documents and 63.88% value F1. This is evidence for document extraction with the evaluated harness.",
    ),
    "claude-sonnet-5-5": placement(
      "mid",
      extraction,
      "The ExtractBench Pro Claude Code entry reports 32% perfect documents and 73.62% value F1. Evaluate hard records using the target extraction pipeline.",
    ),
    "claude-haiku-5-5": placement(
      "economy",
      haiku,
      "Anthropic specifies high-volume classification and extraction. Economy is a judgment for clear labels and short schemas.",
    ),
    "gemini-3.5-flash-lite": placement(
      "economy",
      flashLite,
      "The exact model card documents high-volume classification. Use for simple labels and verify field correctness on local examples.",
    ),
    "gpt-6-luna": placement(
      "economy",
      openAISelection,
      "OpenAI lists field extraction and triage as bounded use cases. Test missing fields and ambiguous labels on local examples.",
    ),
    "ministral-3b-2512": placement(
      "economy",
      ministral,
      "Mistral’s 3B technical note names text classification and extraction. This supports simple cases with clear decision rules.",
    ),
  },
  summarisation: {
    "gpt-6.1-terra": placement(
      "economy",
      openAISelection,
      "OpenAI recommends Terra for concise summaries. Fidelity and coverage on long documents require a separate check.",
    ),
    "claude-sonnet-5-5": placement(
      "economy",
      claudeKnowledgeWork,
      "Anthropic recommends Sonnet for well-scoped documents from a clear brief. Use for short, bounded synthesis with a fact check.",
    ),
    "claude-haiku-5-5": placement(
      "economy",
      claudeKnowledgeWork,
      "Anthropic documents high-volume summary writing. Limit this to short summaries with straightforward coverage requirements.",
    ),
    "gemini-4-carbon": placement(
      "economy",
      geminiSelection,
      "Google lists low-thinking summarisation. This supports simple summaries pending exact-model fidelity and coverage evidence.",
    ),
    "gemini-4-hydrogen": placement(
      "economy",
      geminiSelection,
      "Google lists low-thinking summarisation. Test attribution and omissions on longer documents.",
    ),
    "gemini-3.5-flash-lite": placement(
      "economy",
      geminiSelection,
      "Google lists high-throughput summarisation at minimal thinking. Validate factual fidelity and coverage locally.",
    ),
  },
  code: {
    "gpt-6.3-astra": placement(
      "frontier",
      astraEval,
      "FrontierCode-AA 2.0 measured Codex at 45% with Max effort and 48% with persistent reasoning. The quality signal depends on the agent and effort.",
    ),
    "claude-fable-5-2": placement(
      "frontier",
      fableCode,
      "FrontierCode-AA 2.0 measured 49.1% at High with default fallback, using the Stirrup harness. Repository changes are the task proxy.",
    ),
    "gemini-4-carbon": placement(
      "mid",
      carbon,
      "The October model card reports 61.2% on FrontierSWE 2 and 65.2% on Terminal-Bench 4.0 (AA). Use for repo tasks and match the evaluation setup.",
    ),
    "gemini-4-hydrogen": placement(
      "mid",
      hydrogen,
      "The November model card reports 13.5% on SWE-sweep and 57% on cheating-adjusted Terminal-Bench 4.1. These are agentic coding tests.",
    ),
    "claude-sonnet-5-5": placement(
      "mid",
      "https://www.anthropic.com/claude-sonnet-5-5",
      "Anthropic reports 70.6% on Terminal-Bench 4.0. Use for scoped repo coding and validate with the target harness.",
    ),
    "gpt-6.1-terra": placement(
      "economy",
      openAISelection,
      "OpenAI recommends Terra for focused fixes that can be verified. Treat broad repository changes as a separate evaluation.",
    ),
    "gpt-6-luna": placement(
      "economy",
      openAISelection,
      "OpenAI recommends Luna for small edits to existing files. Verify the result with project tests.",
    ),
    "gemini-3.5-flash-lite": placement(
      "mid",
      flashLite,
      "Google reports 54.2% on SWE-Bench Pro Public and 54% on Terminal-Bench 2.1 with Terminus-2. These July results support scoped coding tasks.",
    ),
    "mistral-large-4-0": placement(
      "mid",
      mistralLarge,
      "Mistral reports 61.7% on DeepSWE v1.1 and 59.4% on SWE-Atlas-QnA. Verify project-specific behavior on the target harness.",
    ),
    "mistral-small-2603": placement(
      "economy",
      "https://docs.mistral.ai/models/mistral-small-4-0-26-03",
      "Mistral positions Small 4 for coding. Limit the judgment to well-specified, testable changes.",
    ),
    "deepseek-v4-pro": placement(
      "mid",
      "https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro-0813",
      "The exact 0813 checkpoint lists DeepSWE results. Use as a coding signal and rerun under the intended agent and reasoning effort.",
    ),
    "deepseek-flash": placement(
      "mid",
      deepSeekUpdate,
      "1214 scores 13.1 on SWE-sweep in DeepSeek's Claude Code evaluation. This applies to the direct 1214 checkpoint.",
    ),
    "deepseek-ai/DeepSeek-V4-Flash-0731": placement(
      "mid",
      deepSeekHosted,
      "Hosted 0731 reports repository coding results with DeepSeek Harness minimal mode and Max effort. Retest using the intended endpoint and harness.",
    ),
    "moonshotai/Kimi-K3.1-Pro": placement(
      "mid",
      kimi,
      "Moonshot reports Terminal-Bench 4.0 with Claude Code at Max effort. Use comparable agent settings and confirm token consumption.",
    ),
    "Qwen/Qwen4-35B-A3B": placement(
      "mid",
      qwen4,
      "DeepInfra reports 61.8 on DeepSWE v1.1 and 51.7 on NL2Repo. Check engineering task success with the production harness.",
    ),
    "Qwen/Qwen3.5-9B": placement(
      "economy",
      qwen9B,
      "The exact hosted checkpoint documents coding and includes code evaluation. Scope to small tasks checked by tests.",
    ),
  },
  rag: {
    "claude-sonnet-5-5": placement(
      "mid",
      "https://artificialanalysis.ai/models/claude-sonnet-5-5",
      "The model profile reports 82.7% on AA-LCR v1.1 at Max with default fallback. Document Q&A is a proxy and leaves retriever quality to a workload eval.",
    ),
    "gemini-4-carbon": placement(
      "economy",
      carbon,
      "Google's GraphWalks result supports narrow context lookup. Structured graph traversal leaves open-document grounding and retrieval accuracy untested.",
    ),
    "gemini-3.5-flash-lite": placement(
      "economy",
      flashLite,
      "Eight-needle MRCR v2 supports narrow context lookup and accuracy drops at the 1M point. Check answer grounding with retrieval held fixed.",
    ),
    "mistral-large-4-0": placement(
      "economy",
      mistralLarge,
      "SWE-Atlas-QnA supports code repository Q&A. The narrow tier reflects the domain. Check grounding with the deployed retriever.",
    ),
    "ministral-3b-2512": placement(
      "economy",
      "https://docs.mistral.ai/models/ministral-3-3b-25-12",
      "Mistral documents Document QnA support. Scope to straightforward lookup against supplied text.",
    ),
    "Qwen/Qwen4-35B-A3B": placement(
      "economy",
      "https://deepinfra.com/blog/qwen4-api-pricing",
      "The billing host documents long-context RAG as a use case. This is narrow fit pending grounding evals on fixed retrieval.",
    ),
  },
  agentic: {
    "gpt-6.3-astra": placement(
      "frontier",
      astraEval,
      "AA reports 76% on AutomationBench-AA at Max effort, near the leading Gemini 4 Neon configuration. SaaS workflow completion is the evidence scope.",
    ),
    "gemini-4-carbon": placement(
      "frontier",
      automationBench,
      "Carbon High scores 77.8% on AutomationBench-AA, near the lead under the same workflow evaluation.",
    ),
    "claude-fable-5-2": placement(
      "frontier",
      "https://artificialanalysis.ai/models/claude-fable-5-2",
      "Artificial Analysis reports 76.4% on AutomationBench-AA and 1,776 Elo on AA-Briefcase v1.1 for Fable at Max with default fallback. The results cover SaaS automation and broader agentic knowledge work.",
    ),
    "gemini-4-hydrogen": placement(
      "mid",
      "https://artificialanalysis.ai/models/gemini-4-hydrogen",
      "Artificial Analysis independently matches Google's 76.1% AutomationBench-AA result at Xhigh, and Hydrogen stays mid-tier because its 1,563 Elo on AA-Briefcase v1.1 trails the three frontier entries on broader agentic knowledge work.",
    ),
    "claude-sonnet-5-5": placement(
      "mid",
      hydrogen,
      "Google's comparison reports Sonnet at 71.8% on AutomationBench-AA. Anthropic positions Sonnet for scoped agent work.",
    ),
    "gpt-6.1-terra": placement(
      "mid",
      hydrogen,
      "Google's comparison reports 60.2% on AutomationBench-AA and 74.2% on OSWorld-2.1 offline. Transfer from those tools needs validation.",
    ),
    "claude-haiku-5-5": placement(
      "economy",
      haiku,
      "Anthropic documents bounded subagent work. Validate tool arguments and completion on short chains.",
    ),
    "gemini-3.5-flash-lite": placement(
      "economy",
      flashLite,
      "Google documents high-volume agentic and subagent tasks with OSWorld-Verified evidence. Scope to short, observable chains.",
    ),
    "deepseek-flash": placement(
      "mid",
      deepSeekUpdate,
      "DeepSeek reports 1214 improvements over 1017 on long-horizon agent tests. Keep the published harness and OSWorld offline subset in mind.",
    ),
    "deepseek-ai/DeepSeek-V4-Flash-0731": placement(
      "mid",
      deepSeekHosted,
      "The hosted 0731 card reports agent benchmark results and evaluation settings specific to this checkpoint. Confirm results under the intended harness.",
    ),
    "moonshotai/Kimi-K3.1-Pro": placement(
      "mid",
      kimi,
      "Moonshot reports multi-step agent and coding evals, generally at Max effort. Tool choice and fallback policy can change results.",
    ),
    "Qwen/Qwen4-35B-A3B": placement(
      "mid",
      qwen4,
      "The exact hosted checkpoint has long-horizon terminal and workflow results. Testing scope includes the harness and available tools.",
    ),
  },
} satisfies CatalogTiers;
