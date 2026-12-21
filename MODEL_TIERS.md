# Model tiers

Catalog version `2026-12-17.1`. Evidence checked 2026-12-17. Each placement applies to the exact model and the named task. Frontier requires comparative evidence among leading systems, mid-tier supports broad use for the task, and economy covers a narrower documented fit.

The quality floors are frontier for Must stay frontier, mid-tier or higher for Good enough is fine, and any rated fit for Cheapest that works. Unrated pairs are excluded from automatic replacements. The incumbent remains a cost reference for every workload. Check billed tokens, task success, and retrieval or tool behavior on representative traffic before changing production.

[The tier registry](src/data/tiers.ts) supplies the placement, evidence URL, and trade-off shown with each eligible replacement. The billing catalog's flagship, mid, and economy sizes describe each provider's lineup. A task placement uses the evidence below, and candidates still need to meet the request's length and capability constraints.

## Chat

### Frontier

- `gpt-6.3-astra` — Text Arena overall human preference places Astra Max first in the checked snapshot. Match the tested effort for this quality signal. — <https://arena.ai/leaderboard/chat/text> — checked 2026-12-17
- `claude-fable-5-2` — Fable Max ranks sixth overall in Text Arena. The judgment applies to comparable chat settings. — <https://arena.ai/leaderboard/chat/text> — checked 2026-12-17
- `gemini-4-carbon` — Carbon High ranks second overall in Text Arena. Interactive preference is the comparison scope. — <https://arena.ai/leaderboard/chat/text> — checked 2026-12-17

### Mid-tier

- `gemini-4-hydrogen` — Hydrogen xHigh ranks seventh in the December 15 raw Text Arena snapshot. This supports broad chat use. Check preference at the production thinking level. — <https://arena.ai/leaderboard/chat/text?scoring=raw> — checked 2026-12-17

### Economy

- `gpt-6.1-terra` — OpenAI documents natural writing. This supports straightforward text assistance with a local check for conversation quality. — <https://developers.openai.com/api/docs/models/gpt-6.1-terra> — checked 2026-12-17
- `gemini-3.5-flash-lite` — Google documents low-thinking, latency-sensitive chat. Limit the judgment to straightforward turns. — <https://aistudio.google.com/docs/choosing-a-model> — checked 2026-12-17

### Unrated

`gpt-6-luna`, `claude-sonnet-5-5`, `claude-haiku-5-5`, `mistral-large-4-0`, `mistral-small-2603`, `ministral-3b-2512`, `deepseek-v4-pro`, `deepseek-flash`, `deepseek-ai/DeepSeek-V4-Flash-0731`, `moonshotai/Kimi-K3.1-Pro`, `Qwen/Qwen4-35B-A3B`, `Qwen/Qwen3.5-9B`.

## Classification/extraction

### Frontier

- `claude-fable-5-2` — Fable is among the leading systems in the same schema-guided scientific curation study. The judgment transfers cautiously to complex extraction and requires a ticket-specific check. — <https://storage.googleapis.com/deepmind-media/papers/google_deepmind_science_accurate_scientific_dataset_curation_with_gemini.pdf> — checked 2026-12-17
- `gemini-4-carbon` — Carbon is among the leading systems for field accuracy in Google’s scientific curation study, Figure 3A. The agent and task-specific skills can affect performance. — <https://storage.googleapis.com/deepmind-media/papers/google_deepmind_science_accurate_scientific_dataset_curation_with_gemini.pdf> — checked 2026-12-17

### Mid-tier

- `gpt-6.1-terra` — ExtractBench evaluates Codex with Terra on schema-guided document extraction. Results include field-value metrics and depend on the Codex pipeline. — <https://github.com/run-llama/ExtractBench#extractbench-pro-leaderboard> — checked 2026-12-17
- `claude-sonnet-5-5` — The ExtractBench Pro Claude Code entry reports 32% perfect documents and 73.62% value F1. Evaluate hard records using the target extraction pipeline. — <https://github.com/run-llama/ExtractBench#extractbench-pro-leaderboard> — checked 2026-12-17
- `gemini-4-hydrogen` — The ExtractBench Pro Gemini CLI entry reports 42% perfect documents and 63.88% value F1. This is evidence for document extraction with the evaluated harness. — <https://github.com/run-llama/ExtractBench#extractbench-pro-leaderboard> — checked 2026-12-17

### Economy

- `gpt-6-luna` — OpenAI lists field extraction and triage as bounded use cases. Test missing fields and ambiguous labels on local examples. — <https://developers.openai.com/api/docs/guides/model-selection> — checked 2026-12-17
- `claude-haiku-5-5` — Anthropic specifies high-volume classification and extraction. Economy is a judgment for clear labels and short schemas. — <https://platform.claude.com/docs/en/models/haiku-5-5/overview> — checked 2026-12-17
- `gemini-3.5-flash-lite` — The exact model card documents high-volume classification. Use for simple labels and verify field correctness on local examples. — <https://deepmind.google/models/model-cards/gemini-3-5-flash-lite/> — checked 2026-12-17
- `ministral-3b-2512` — Mistral’s 3B technical note names text classification and extraction. This supports simple cases with clear decision rules. — <https://legal.mistral.ai/documents/Ministral%203%20-%203B%20-%20Technical%20Documentation%20for%20Downstream%20Providers.pdf#page=6> — checked 2026-12-17

### Unrated

`gpt-6.3-astra`, `mistral-large-4-0`, `mistral-small-2603`, `deepseek-v4-pro`, `deepseek-flash`, `deepseek-ai/DeepSeek-V4-Flash-0731`, `moonshotai/Kimi-K3.1-Pro`, `Qwen/Qwen4-35B-A3B`, `Qwen/Qwen3.5-9B`.

## Summarisation

### Frontier

No checked placement at this tier.

### Mid-tier

No checked placement at this tier.

### Economy

- `gpt-6.1-terra` — OpenAI recommends Terra for concise summaries. Fidelity and coverage on long documents require a separate check. — <https://developers.openai.com/api/docs/guides/model-selection> — checked 2026-12-17
- `claude-sonnet-5-5` — Anthropic recommends Sonnet for well-scoped documents from a clear brief. Use for short, bounded synthesis with a fact check. — <https://claude.com/resources/articles/using-claude-opus-5-5-as-your-daily-driver-for-knowledge-work> — checked 2026-12-17
- `claude-haiku-5-5` — Anthropic documents high-volume summary writing. Limit this to short summaries with straightforward coverage requirements. — <https://claude.com/resources/articles/using-claude-opus-5-5-as-your-daily-driver-for-knowledge-work> — checked 2026-12-17
- `gemini-4-carbon` — Google lists low-thinking summarisation. This supports simple summaries pending exact-model fidelity and coverage evidence. — <https://aistudio.google.com/docs/choosing-a-model> — checked 2026-12-17
- `gemini-4-hydrogen` — Google lists low-thinking summarisation. Test attribution and omissions on longer documents. — <https://aistudio.google.com/docs/choosing-a-model> — checked 2026-12-17
- `gemini-3.5-flash-lite` — Google lists high-throughput summarisation at minimal thinking. Validate factual fidelity and coverage locally. — <https://aistudio.google.com/docs/choosing-a-model> — checked 2026-12-17

### Unrated

`gpt-6.3-astra`, `gpt-6-luna`, `claude-fable-5-2`, `mistral-large-4-0`, `mistral-small-2603`, `ministral-3b-2512`, `deepseek-v4-pro`, `deepseek-flash`, `deepseek-ai/DeepSeek-V4-Flash-0731`, `moonshotai/Kimi-K3.1-Pro`, `Qwen/Qwen4-35B-A3B`, `Qwen/Qwen3.5-9B`.

## Code generation

### Frontier

- `gpt-6.3-astra` — FrontierCode-AA 2.0 measured Codex at 45% with Max effort and 48% with persistent reasoning. The quality signal depends on the agent and effort. — <https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence> — checked 2026-12-17
- `claude-fable-5-2` — FrontierCode-AA 2.0 measured 49.1% at High with default fallback, using the Stirrup harness. Repository changes are the task proxy. — <https://artificialanalysis.ai/evaluations/frontiercode-2-0> — checked 2026-12-17

### Mid-tier

- `claude-sonnet-5-5` — Anthropic reports 70.6% on Terminal-Bench 4.0. Use for scoped repo coding and validate with the target harness. — <https://www.anthropic.com/claude-sonnet-5-5> — checked 2026-12-17
- `gemini-4-carbon` — The October model card reports 61.2% on FrontierSWE 2 and 65.2% on Terminal-Bench 4.0 (AA). Use for repo tasks and match the evaluation setup. — <https://deepmind.google/models/model-cards/gemini-4-carbon/> — checked 2026-12-17
- `gemini-4-hydrogen` — The November model card reports 13.5% on SWE-sweep and 57% on cheating-adjusted Terminal-Bench 4.1. These are agentic coding tests. — <https://deepmind.google/models/model-cards/gemini-4-hydrogen/> — checked 2026-12-17
- `gemini-3.5-flash-lite` — Google reports 54.2% on SWE-Bench Pro Public and 54% on Terminal-Bench 2.1 with Terminus-2. These July results support scoped coding tasks. — <https://deepmind.google/models/model-cards/gemini-3-5-flash-lite/> — checked 2026-12-17
- `mistral-large-4-0` — Mistral reports 61.7% on DeepSWE v1.1 and 59.4% on SWE-Atlas-QnA. Verify project-specific behavior on the target harness. — <https://mistral.ai/news/mistral-large-4/> — checked 2026-12-17
- `deepseek-v4-pro` — The exact 0813 checkpoint lists DeepSWE results. Use as a coding signal and rerun under the intended agent and reasoning effort. — <https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro-0813> — checked 2026-12-17
- `deepseek-flash` — 1214 scores 13.1 on SWE-sweep in DeepSeek's Claude Code evaluation. This applies to the direct 1214 checkpoint. — <https://api-docs.deepseek.com/updates/#deepseek-v41-flash-1214-update> — checked 2026-12-17
- `deepseek-ai/DeepSeek-V4-Flash-0731` — Hosted 0731 reports repository coding results with DeepSeek Harness minimal mode and Max effort. Retest using the intended endpoint and harness. — <https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731> — checked 2026-12-17
- `moonshotai/Kimi-K3.1-Pro` — Moonshot reports Terminal-Bench 4.0 with Claude Code at Max effort. Use comparable agent settings and confirm token consumption. — <https://www.kimi.ai/blog/kimi-k3-1-pro> — checked 2026-12-17
- `Qwen/Qwen4-35B-A3B` — DeepInfra reports 61.8 on DeepSWE v1.1 and 51.7 on NL2Repo. Check engineering task success with the production harness. — <https://deepinfra.com/Qwen/Qwen4-35B-A3B> — checked 2026-12-17

### Economy

- `gpt-6.1-terra` — OpenAI recommends Terra for focused fixes that can be verified. Treat broad repository changes as a separate evaluation. — <https://developers.openai.com/api/docs/guides/model-selection> — checked 2026-12-17
- `gpt-6-luna` — OpenAI recommends Luna for small edits to existing files. Verify the result with project tests. — <https://developers.openai.com/api/docs/guides/model-selection> — checked 2026-12-17
- `mistral-small-2603` — Mistral positions Small 4 for coding. Limit the judgment to well-specified, testable changes. — <https://docs.mistral.ai/models/mistral-small-4-0-26-03> — checked 2026-12-17
- `Qwen/Qwen3.5-9B` — The exact hosted checkpoint documents coding and includes code evaluation. Scope to small tasks checked by tests. — <https://deepinfra.com/Qwen/Qwen3.5-9B> — checked 2026-12-17

### Unrated

`claude-haiku-5-5`, `ministral-3b-2512`.

## RAG/Q&A

### Frontier

No checked placement at this tier.

### Mid-tier

- `claude-sonnet-5-5` — The model profile reports 82.7% on AA-LCR v1.1 at Max with default fallback. Document Q&A is a proxy and leaves retriever quality to a workload eval. — <https://artificialanalysis.ai/models/claude-sonnet-5-5> — checked 2026-12-17

### Economy

- `gemini-4-carbon` — Google's GraphWalks result supports narrow context lookup. Structured graph traversal leaves open-document grounding and retrieval accuracy untested. — <https://deepmind.google/models/model-cards/gemini-4-carbon/> — checked 2026-12-17
- `gemini-3.5-flash-lite` — Eight-needle MRCR v2 supports narrow context lookup and accuracy drops at the 1M point. Check answer grounding with retrieval held fixed. — <https://deepmind.google/models/model-cards/gemini-3-5-flash-lite/> — checked 2026-12-17
- `mistral-large-4-0` — SWE-Atlas-QnA supports code repository Q&A. The narrow tier reflects the domain. Check grounding with the deployed retriever. — <https://mistral.ai/news/mistral-large-4/> — checked 2026-12-17
- `ministral-3b-2512` — Mistral documents Document QnA support. Scope to straightforward lookup against supplied text. — <https://docs.mistral.ai/models/ministral-3-3b-25-12> — checked 2026-12-17
- `Qwen/Qwen4-35B-A3B` — The billing host documents long-context RAG as a use case. This is narrow fit pending grounding evals on fixed retrieval. — <https://deepinfra.com/blog/qwen4-api-pricing> — checked 2026-12-17

### Unrated

`gpt-6.3-astra`, `gpt-6.1-terra`, `gpt-6-luna`, `claude-fable-5-2`, `claude-haiku-5-5`, `gemini-4-hydrogen`, `mistral-small-2603`, `deepseek-v4-pro`, `deepseek-flash`, `deepseek-ai/DeepSeek-V4-Flash-0731`, `moonshotai/Kimi-K3.1-Pro`, `Qwen/Qwen3.5-9B`.

## Agentic/multi-step

### Frontier

- `gpt-6.3-astra` — AA reports 76% on AutomationBench-AA at Max effort, near the leading Gemini 4 Neon configuration. SaaS workflow completion is the evidence scope. — <https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence> — checked 2026-12-17
- `claude-fable-5-2` — Artificial Analysis reports 76.4% on AutomationBench-AA and 1,776 Elo on AA-Briefcase v1.1 for Fable at Max with default fallback. The results cover SaaS automation and broader agentic knowledge work. — <https://artificialanalysis.ai/models/claude-fable-5-2> — checked 2026-12-17
- `gemini-4-carbon` — Carbon High scores 77.8% on AutomationBench-AA, near the lead under the same workflow evaluation. — <https://artificialanalysis.ai/evaluations/automationbench-aa> — checked 2026-12-17

### Mid-tier

- `gpt-6.1-terra` — Google's comparison reports 60.2% on AutomationBench-AA and 74.2% on OSWorld-2.1 offline. Transfer from those tools needs validation. — <https://deepmind.google/models/model-cards/gemini-4-hydrogen/> — checked 2026-12-17
- `claude-sonnet-5-5` — AutomationBench-AA reports Sonnet at 71.8%. Anthropic positions Sonnet for scoped agent work. — <https://artificialanalysis.ai/evaluations/automationbench-aa> — checked 2026-12-17
- `gemini-4-hydrogen` — Artificial Analysis independently matches Google's 76.1% AutomationBench-AA result at Xhigh, and Hydrogen stays mid-tier because its 1,563 Elo on AA-Briefcase v1.1 trails the three frontier entries on broader agentic knowledge work. — <https://artificialanalysis.ai/models/gemini-4-hydrogen> — checked 2026-12-17
- `deepseek-flash` — DeepSeek reports 1214 improvements over 1017 on long-horizon agent tests. Keep the published harness and OSWorld offline subset in mind. — <https://api-docs.deepseek.com/updates/#deepseek-v41-flash-1214-update> — checked 2026-12-17
- `deepseek-ai/DeepSeek-V4-Flash-0731` — The hosted 0731 card reports agent benchmark results and evaluation settings specific to this checkpoint. Confirm results under the intended harness. — <https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731> — checked 2026-12-17
- `moonshotai/Kimi-K3.1-Pro` — Moonshot reports multi-step agent and coding evals, generally at Max effort. Tool choice and fallback policy can change results. — <https://www.kimi.ai/blog/kimi-k3-1-pro> — checked 2026-12-17
- `Qwen/Qwen4-35B-A3B` — The exact hosted checkpoint has long-horizon terminal and workflow results. Testing scope includes the harness and available tools. — <https://deepinfra.com/Qwen/Qwen4-35B-A3B> — checked 2026-12-17

### Economy

- `claude-haiku-5-5` — Anthropic documents bounded subagent work. Validate tool arguments and completion on short chains. — <https://platform.claude.com/docs/en/models/haiku-5-5/overview> — checked 2026-12-17
- `gemini-3.5-flash-lite` — Google documents high-volume agentic and subagent tasks with OSWorld-Verified evidence. Scope to short, observable chains. — <https://deepmind.google/models/model-cards/gemini-3-5-flash-lite/> — checked 2026-12-17

### Unrated

`gpt-6-luna`, `mistral-large-4-0`, `mistral-small-2603`, `ministral-3b-2512`, `deepseek-v4-pro`, `Qwen/Qwen3.5-9B`.

## Evidence limits and judgment

- **Chat.** Text Arena is a human preference comparison. Effort settings are recorded for the frontier placements. Provider positioning supports narrower placements where comparative chat scores were unavailable. [Text Arena methodology](https://arena.ai/leaderboard/methodology)
- **Classification and extraction.** Good syntax and correct field values are separate. Check both and inspect unknown-label and ambiguous-field cases. JSONSchemaBench covers constrained decoding and forms a methodology reference. Exact-model provider guidance supports the narrow placements. [JSONSchemaBench](https://arxiv.org/abs/2501.10868)
- **Summarisation.** The provider examples establish narrow fit. Equivalent factual-fidelity and document-coverage evidence for these exact SKUs was insufficient for mid-tier or frontier placement. Apply the same source documents, reference facts, and output budgets across candidates. [HELM Long Context](https://crfm.stanford.edu/2025/09/29/helm-long-context.html)
- **Code generation.** Compare results only under matching benchmark versions, effort, harness, and fallback settings. Repo and terminal benchmarks are proxies for code generation with tools and tests. [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0)
- **RAG/Q&A.** Document-answering tests cover the generation step. Hold the retriever, source documents, and chunk ordering fixed to evaluate grounding and correctness. [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning)
- **Agentic work.** Inspect task completion, malformed tool arguments, recovery, and reruns using the target harness. Measurements apply to the tested checkpoint and fallback policy. The direct DeepSeek 1214 results are specific to that checkpoint. [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa) · [DeepSeek release notes](https://api-docs.deepseek.com/updates/)
- **Confidence-gated routing.** The easy share uses a compatible economy-sized SKU with documented task fit. The hard share uses the incumbent when it clears the quality floor or the cheapest floor-qualified plan when it does not. The scenario assumes pre-inference selection using workload features and budgets no additional classifier call or fallback rerun. Evaluate the easy and hard slices separately before using the estimate in production.

## Results comparison when evidence is sparse

Summarisation has six economy placements. RAG/Q&A has one mid-tier placement, Claude Sonnet 5.5, and no frontier placements. When the evidence floor leaves the comparison empty, keep the current model visible and show “No full replacement met the evidence bar for this task/quality tier. Showing routing, caching, and batch savings instead.” Name only the levers that contribute to the result. If there are no savings, show the first sentence alone.
