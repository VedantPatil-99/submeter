# Pricing sources

Catalog version `2026-12-17.1`. This snapshot uses paid USD text-token list prices and billed output, including reasoning tokens where applicable. It holds model API call counts and tokens constant across plans.

The table records the rates shipped in [the catalog](src/data/models.ts). Check dates refer to the provider sources used for this snapshot. Cached input is priced by the exact billing SKU, so the hosted DeepSeek checkpoint uses DeepInfra's rates alongside the two direct DeepSeek entries.

## OpenAI

- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
  - Prompt caching: write $10.00 (30 minutes) / read $0.40 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
  - Batch: input $4.00 / output $20.00 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
  - Batch prompt caching: write $5.00 (30 minutes) / read $0.20 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
- GPT-6.3 Astra (`gpt-6.3-astra`) above 272,000 input tokens: input $16.00 / output $60.00 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6.3-astra> — checked 2026-12-17
  - Prompt caching: write $20.00 (30 minutes) / read $0.80 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6.3-astra> — checked 2026-12-17
  - Batch: input $8.00 / output $30.00 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6.3-astra> — checked 2026-12-17
  - Batch prompt caching: write $10.00 (30 minutes) / read $0.40 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6.3-astra> — checked 2026-12-17
- GPT-6.1 Terra (`gpt-6.1-terra`): input $1.00 / output $5.00 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
  - Prompt caching: write $1.25 (30 minutes) / read $0.05 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
  - Batch: input $0.50 / output $2.50 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
  - Batch prompt caching: write $0.625 (30 minutes) / read $0.025 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
- GPT-6.1 Terra (`gpt-6.1-terra`) above 272,000 input tokens: input $2.00 / output $7.50 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6.1-terra> — checked 2026-12-17
  - Prompt caching: write $2.50 (30 minutes) / read $0.10 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6.1-terra> — checked 2026-12-17
  - Batch: input $1.00 / output $3.75 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6.1-terra> — checked 2026-12-17
  - Batch prompt caching: write $1.25 (30 minutes) / read $0.05 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6.1-terra> — checked 2026-12-17
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
  - Prompt caching: write $0.125 (30 minutes) / read $0.01 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
  - Batch: input $0.05 / output $0.25 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
  - Batch prompt caching: write $0.0625 (30 minutes) / read $0.005 per 1M tokens — <https://developers.openai.com/api/docs/pricing> — checked 2026-12-17
- GPT-6 Luna (`gpt-6-luna`) above 272,000 input tokens: input $0.20 / output $0.75 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6-luna> — checked 2026-12-17
  - Prompt caching: write $0.25 (30 minutes) / read $0.02 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6-luna> — checked 2026-12-17
  - Batch: input $0.10 / output $0.375 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6-luna> — checked 2026-12-17
  - Batch prompt caching: write $0.125 (30 minutes) / read $0.01 per 1M tokens — <https://developers.openai.com/api/docs/models/gpt-6-luna> — checked 2026-12-17

Above 272,000 input tokens, OpenAI applies 2× input and cache prices and 1.5× output prices to the entire request. Exactly 272,000 uses the short band.

The cache uses an exact eligible prefix of at least 1,024 visible tokens. The modeled write term is the 30-minute tariff. The optional 12-hour write rate and other processing tiers sit outside this snapshot.

## Anthropic

- Claude Fable 5.2 (`claude-fable-5-2`): input $8.00 / output $40.00 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
  - Prompt caching: write $10.00 (5 minutes) / read $0.20 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
  - Batch: input $4.00 / output $20.00 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
  - Batch prompt caching: write $5.00 (5 minutes) / read $0.10 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2.00 / output $10.00 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
  - Prompt caching: write $2.50 (5 minutes) / read $0.10 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
  - Batch: input $1.00 / output $5.00 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
  - Batch prompt caching: write $1.25 (5 minutes) / read $0.05 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
- Claude Haiku 5.5 (`claude-haiku-5-5`): input $0.10 / output $0.50 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
  - Prompt caching: write $0.125 (5 minutes) / read $0.01 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
  - Batch: input $0.05 / output $0.25 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
  - Batch prompt caching: write $0.0625 (5 minutes) / read $0.005 per 1M tokens — <https://platform.claude.com/docs/en/about-claude/pricing> — checked 2026-12-17
- Claude Haiku 5.5 (`claude-haiku-5-5`) above 100,000 input tokens: input $0.50 / output $2.50 per 1M tokens — <https://platform.claude.com/docs/en/models/haiku-5-5/overview> — checked 2026-12-17
  - Prompt caching: write $0.625 (5 minutes) / read $0.05 per 1M tokens — <https://platform.claude.com/docs/en/models/haiku-5-5/overview> — checked 2026-12-17
  - Batch: input $0.25 / output $1.25 per 1M tokens — <https://platform.claude.com/docs/en/models/haiku-5-5/overview> — checked 2026-12-17
  - Batch prompt caching: write $0.3125 (5 minutes) / read $0.025 per 1M tokens — <https://platform.claude.com/docs/en/models/haiku-5-5/overview> — checked 2026-12-17

Fable 5.2 is the public flagship for this catalog. Mythos 5.2 has gated access. [Anthropic availability](https://www.anthropic.com/claude-fable-and-mythos-5-2)

For Haiku 5.5 only, prompts above 100,000 input tokens use the higher rate for the entire request. Fable and Sonnet use a single list rate through their full context window.

Use a 512-token minimum and the five-minute write tariff. The 50% Batch API discount applies to input, output, and cache prices. The one-hour write option sits outside this snapshot. [Anthropic cache guidance](https://platform.claude.com/docs/en/build-with-claude/prompt-caching#cache-limitations)

## Google

- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-4-carbon> — checked 2026-12-17
  - Prompt caching: write $4.00 (ordinary input on a miss) / read $0.20 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-4-carbon> — checked 2026-12-17
  - Batch: input $2.00 / output $10.00 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-4-carbon> — checked 2026-12-17
  - Batch prompt caching: write $2.00 (ordinary input on a miss) / read $0.10 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-4-carbon> — checked 2026-12-17
- Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-4-hydrogen> — checked 2026-12-17
  - Prompt caching: write $1.50 (ordinary input on a miss) / read $0.075 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-4-hydrogen> — checked 2026-12-17
  - Batch: input $0.75 / output $3.75 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-4-hydrogen> — checked 2026-12-17
  - Batch prompt caching: write $0.75 (ordinary input on a miss) / read $0.0375 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-4-hydrogen> — checked 2026-12-17
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite> — checked 2026-12-17
  - Prompt caching: write $0.30 (ordinary input on a miss) / read $0.03 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite> — checked 2026-12-17
  - Batch: input $0.15 / output $1.25 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite> — checked 2026-12-17
  - Batch prompt caching: write $0.15 (ordinary input on a miss) / read $0.015 per 1M tokens — <https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite> — checked 2026-12-17

Use the December implicit-cache rules. For Gemini 4, require at least 4,096 input and shared-prefix tokens and leave the last 2,050 input tokens uncached. The shared-prefix floor is the conservative interpretation for representative requests. The January 12, 2027 Gemini 4 write surcharge of 1.25× belongs to a later snapshot. [Google cache guidance](https://aistudio.google.com/docs/caching#gemini-4-caching-pricing-changes)

Flash-Lite uses the documented Gemini 3 4,096-token implicit floor with ordinary input pricing on cache misses. The paid read tariff is published on the model page. Explicit storage-backed caching sits outside this snapshot. [Google cache guidance](https://aistudio.google.com/docs/caching#troubleshooting)

Gemini 4 uses the 1,048,576-token combined window and the 65,536-token per-call output budget. Longer Interactions can span multiple billable hops and require a separate workload model. [Google long decode](https://aistudio.google.com/docs/long-decode)

## Mistral

- Mistral Large 4 (`mistral-large-4-0`): input $0.70 / output $2.10 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-17
  - Prompt caching: write $0.70 (ordinary input on a miss) / read $0.07 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-17
  - Batch: input $0.35 / output $1.05 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-17
  - Batch prompt caching: write $0.35 (ordinary input on a miss) / read $0.035 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-17
- Mistral Small 4 (`mistral-small-2603`): input $0.15 / output $0.60 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-17
  - Batch: input $0.075 / output $0.30 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-17
- Ministral 3 3B (`ministral-3b-2512`): input $0.10 / output $0.10 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-17
  - Batch: input $0.05 / output $0.05 per 1M tokens — <https://docs.mistral.ai/inference/pricing> — checked 2026-12-17

Use the Global Batch rate. Large 4 offers cache reads, modeled in whole blocks of 64 tokens. The combined read tariff is half the Standard cache rate under the Global Batch discount. Small 4 and Ministral 3 3B have no quoted read tariff and receive zero cache credit. [Mistral pricing](https://docs.mistral.ai/inference/pricing) · [Global Batch](https://docs.mistral.ai/inference/batch-processing)

## DeepSeek

- DeepSeek V4-Pro-0813 (direct) (`deepseek-v4-pro`) peak: input $1.32 / output $3.96 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-17
  - Prompt caching: write $1.32 (ordinary input on a miss) / read $0.044 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-17
- DeepSeek V4-Pro-0813 (direct) (`deepseek-v4-pro`) off-peak: input $0.66 / output $1.98 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-17
  - Prompt caching: write $0.66 (ordinary input on a miss) / read $0.022 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-17
- DeepSeek V4.1-Flash-1214 (direct) (`deepseek-flash`) peak: input $0.30 / output $1.20 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-17
  - Prompt caching: write $0.30 (ordinary input on a miss) / read $0.006 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-17
- DeepSeek V4.1-Flash-1214 (direct) (`deepseek-flash`) off-peak: input $0.15 / output $0.60 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-17
  - Prompt caching: write $0.15 (ordinary input on a miss) / read $0.003 per 1M tokens — <https://api-docs.deepseek.com/quick_start/pricing/> — checked 2026-12-17
- DeepSeek V4 Flash 0731 (DeepInfra) (`deepseek-ai/DeepSeek-V4-Flash-0731`): input $0.06 / output $0.18 per 1M tokens — <https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731> — checked 2026-12-17
  - Prompt caching: write $0.06 (ordinary input on a miss) / read $0.015 per 1M tokens — <https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731> — checked 2026-12-17
  - Batch: input $0.048 / output $0.144 per 1M tokens — <https://docs.deepinfra.com/batch/introduction> — checked 2026-12-17

Weekday peak is 01:00–04:00 and 06:00–10:00 UTC, Monday to Friday, excluding Chinese public holidays. The uniform 24×7 example blends 35/168 at peak and 133/168 at half peak for all direct input, output, and cache reads. It omits holiday adjustments. Automatic prefix reuse is best-effort. The current V4 guide gives no numeric cutoff or block size. The documented 64-token unit from V2 was left out of this V4 snapshot. Direct SKUs receive zero Batch API credit. Off-peak scheduling is a separate opportunity. [DeepSeek rates and times](https://api-docs.deepseek.com/quick_start/pricing/) · [Cache guidance](https://api-docs.deepseek.com/guides/kv_cache/)

The hosted 0731 checkpoint is billed by DeepInfra and uses its tariffs and async policy below. The legacy DeepSeek direct API name `deepseek-v4-flash` resolves to direct Flash 1214. [Direct SKU notes](https://api-docs.deepseek.com/quick_start/pricing/) · [Hosted 0731](https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731)

## DeepInfra

- Kimi K3.1 Pro (`moonshotai/Kimi-K3.1-Pro`): input $2.00 / output $10.00 per 1M tokens — <https://deepinfra.com/pricing> — checked 2026-12-17
  - Prompt caching: write $2.00 (ordinary input on a miss) / read $0.20 per 1M tokens — <https://deepinfra.com/pricing> — checked 2026-12-17
  - Batch: input $1.60 / output $8.00 per 1M tokens — <https://docs.deepinfra.com/batch/introduction> — checked 2026-12-17
- Qwen4-35B-A3B (`Qwen/Qwen4-35B-A3B`): input $0.06 / output $0.36 per 1M tokens — <https://deepinfra.com/Qwen/Qwen4-35B-A3B> — checked 2026-12-17
  - Prompt caching: write $0.06 (ordinary input on a miss) / read $0.003 per 1M tokens — <https://deepinfra.com/Qwen/Qwen4-35B-A3B> — checked 2026-12-17
  - Batch: input $0.048 / output $0.288 per 1M tokens — <https://docs.deepinfra.com/batch/introduction> — checked 2026-12-17
- Qwen3.5-9B (`Qwen/Qwen3.5-9B`): input $0.10 / output $0.15 per 1M tokens — <https://deepinfra.com/Qwen/Qwen3.5-9B> — checked 2026-12-17
  - Batch: input $0.08 / output $0.12 per 1M tokens — <https://docs.deepinfra.com/batch/introduction> — checked 2026-12-17

Kimi uses the stable list rates outside the temporary 5% promotion. The Async Batch API applies a 20% discount to applicable real-time input and output. The calculator budgets batch input as uncached since an async cache tariff is unverified for these SKUs and hosted DeepSeek 0731. DeepInfra Flex is a separate mode. [DeepInfra Batch API](https://docs.deepinfra.com/batch/introduction) · [Service modes](https://deepinfra.com/pricing)

The published read rates apply to opportunistic on-demand cache reuse on the supported rows. No numeric floor was found for these SKUs in the on-demand guide. Paid retention with model-specific block sizes is outside this scenario. Qwen3.5-9B has no published read tariff and receives zero cache credit. [DeepInfra cache](https://docs.deepinfra.com/chat/prompt-caching) · [Paid retention](https://docs.deepinfra.com/chat/prompt-cache-retention)

## Scenario assumptions

Cache pricing assumes four hits per five eligible calls within the reuse window. Each other eligible call pays the listed write tariff or ordinary input on a miss, depending on the SKU. The same 24-hour-tolerant share applies to both branches of a routed workload. The engine picks the least expensive supported service mode for each share of the winning plan. Provider caps, job shape, and actual cache hit rates still matter.

The Meterline scenario assumes 20% off all remaining modeled spend after self-serve optimization. This is a fictional commitment assumption from the assignment. It has no effect on plan ranking or CTA thresholds.
