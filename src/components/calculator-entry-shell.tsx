"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronRight, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EXAMPLE_WORKLOAD_DESCRIPTION,
  MAX_DESCRIPTION_CHARS,
  MODEL_GROUPS,
  QUALITY_OPTIONS,
  TASK_PRESETS,
  getTaskPreset,
  isRoutingEligible,
  type QualityRequirement,
  type TaskType,
} from "@/lib/landing-presets";

interface ManualErrors {
  skuId?: string;
  requests?: string;
  inputTokens?: string;
  outputTokens?: string;
}

function parseWholeNumber(raw: string): number | null {
  const trimmed = raw.trim().replaceAll(",", "");
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value)) {
    return null;
  }
  return value;
}

function clampPercentage(raw: string): number {
  const parsed = parseWholeNumber(raw);
  if (parsed === null) {
    return 0;
  }
  return Math.min(100, Math.max(0, parsed));
}

export function CalculatorEntryShell() {
  const baseId = useId();
  const descHeadingId = `${baseId}-desc-heading`;
  const descInputId = `${baseId}-desc-input`;
  const descHintId = `${baseId}-desc-hint`;
  const descErrorId = `${baseId}-desc-error`;

  const manualHeadingId = `${baseId}-manual-heading`;
  const modelId = `${baseId}-model`;
  const requestsId = `${baseId}-requests`;
  const requestsErrorId = `${baseId}-requests-error`;
  const taskId = `${baseId}-task`;
  const inputTokensId = `${baseId}-input-tokens`;
  const inputTokensErrorId = `${baseId}-input-tokens-error`;
  const outputTokensId = `${baseId}-output-tokens`;
  const outputTokensErrorId = `${baseId}-output-tokens-error`;
  const prefixRangeId = `${baseId}-prefix-range`;
  const prefixNumberId = `${baseId}-prefix-number`;
  const batchRangeId = `${baseId}-batch-range`;
  const batchNumberId = `${baseId}-batch-number`;
  const routingId = `${baseId}-routing`;

  const descRef = useRef<HTMLTextAreaElement>(null);
  const modelRef = useRef<HTMLSelectElement>(null);
  const requestsRef = useRef<HTMLInputElement>(null);
  const inputTokensRef = useRef<HTMLInputElement>(null);
  const outputTokensRef = useRef<HTMLInputElement>(null);

  // Plain-English intake shell state
  const [description, setDescription] = useState("");
  const [descError, setDescError] = useState<string | null>(null);
  const [descStatus, setDescStatus] = useState<string | null>(null);

  // Manual starter workload state
  const [skuId, setSkuId] = useState("");
  const [requests, setRequests] = useState("");
  const [task, setTask] = useState<TaskType>("chat");
  const [inputTokens, setInputTokens] = useState("");
  const [outputTokens, setOutputTokens] = useState("");
  const [tokensEstimatedForTask, setTokensEstimatedForTask] =
    useState<TaskType | null>(null);
  const [quality, setQuality] = useState<QualityRequirement>("good_enough");
  const [prefixPercent, setPrefixPercent] = useState(0);
  const [batchPercent, setBatchPercent] = useState(0);
  const [routingEnabled, setRoutingEnabled] = useState(true);
  const [manualErrors, setManualErrors] = useState<ManualErrors>({});
  const [manualStatus, setManualStatus] = useState<string | null>(null);

  const taskPreset = getTaskPreset(task);
  const routingEligible = isRoutingEligible(task, quality);
  const effectiveRoutingOn = routingEligible && routingEnabled;

  function handleTaskChange(nextTask: TaskType) {
    setTask(nextTask);
    if (isRoutingEligible(nextTask, quality)) {
      setRoutingEnabled(true);
    }
    setManualStatus(null);
  }

  function handleQualityChange(nextQuality: QualityRequirement) {
    setQuality(nextQuality);
    if (isRoutingEligible(task, nextQuality)) {
      setRoutingEnabled(true);
    }
    setManualStatus(null);
  }

  function handleEstimateTokens() {
    setInputTokens(String(taskPreset.inputTokens));
    setOutputTokens(String(taskPreset.outputTokens));
    setTokensEstimatedForTask(task);
    setManualErrors((prev) => ({
      ...prev,
      inputTokens: undefined,
      outputTokens: undefined,
    }));
    setManualStatus(null);
  }

  function handleResetManual() {
    setSkuId("");
    setRequests("");
    setTask("chat");
    setInputTokens("");
    setOutputTokens("");
    setTokensEstimatedForTask(null);
    setQuality("good_enough");
    setPrefixPercent(0);
    setBatchPercent(0);
    setRoutingEnabled(true);
    setManualErrors({});
    setManualStatus(null);
  }

  function handleDescriptionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length === 0) {
      setDescError("Enter a short description of your LLM workload first.");
      setDescStatus(null);
      descRef.current?.focus();
      return;
    }
    setDescError(null);
    setDescStatus(
      "Draft preview noted — automated plain-English extraction connects in the next release. Use the manual workload form beside this box or inspect the synthetic sample report below.",
    );
  }

  function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: ManualErrors = {};

    if (!skuId) {
      nextErrors.skuId = "Select your current model to run a comparison.";
    }

    const parsedRequests = parseWholeNumber(requests);
    if (
      parsedRequests === null ||
      parsedRequests < 1 ||
      parsedRequests > 1_000_000_000
    ) {
      nextErrors.requests =
        "Enter a whole number of calls from 1 to 1,000,000,000.";
    }

    const parsedInput = parseWholeNumber(inputTokens);
    if (parsedInput === null) {
      nextErrors.inputTokens = "Enter a whole number (0 or higher).";
    }

    const parsedOutput = parseWholeNumber(outputTokens);
    if (parsedOutput === null) {
      nextErrors.outputTokens = "Enter a whole number (0 or higher).";
    } else if (parsedInput !== null && parsedInput + parsedOutput <= 0) {
      nextErrors.outputTokens =
        "Input plus output tokens must be greater than zero.";
    }

    setManualErrors(nextErrors);

    if (nextErrors.skuId) {
      setManualStatus(null);
      modelRef.current?.focus();
      return;
    }
    if (nextErrors.requests) {
      setManualStatus(null);
      requestsRef.current?.focus();
      return;
    }
    if (nextErrors.inputTokens) {
      setManualStatus(null);
      inputTokensRef.current?.focus();
      return;
    }
    if (nextErrors.outputTokens) {
      setManualStatus(null);
      outputTokensRef.current?.focus();
      return;
    }

    setManualStatus(
      `Workload 1 validated (${parsedRequests?.toLocaleString("en-US")} calls/mo, ${taskPreset.label}, caching ${prefixPercent}%, batch ${batchPercent}%). Live deterministic pricing and model comparisons ship in the next milestone — preview the reconciled format in the sample report below.`,
    );
  }

  return (
    <section
      id="calculator"
      aria-labelledby="calculator-section-heading"
      className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2
            id="calculator-section-heading"
            className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
          >
            Start with plain English or structured workload inputs
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Both paths feed the same workload editor. Pick whichever gets your
            numbers in fastest.
          </p>
        </div>
        <a
          href="#sample-report"
          className="touch-target inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
        >
          View sample report
          <ArrowRight aria-hidden="true" className="size-4 text-primary" />
        </a>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Path 1: Plain-English description */}
        <form
          onSubmit={handleDescriptionSubmit}
          aria-labelledby={descHeadingId}
          noValidate
          className="submeter-card flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3
                id={descHeadingId}
                className="text-lg font-semibold tracking-tight text-foreground"
              >
                Describe your workload
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Paste your stack, call volume, and prompt shape in plain words.
              </p>
            </div>
            <Sparkles
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-primary"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={descInputId}
                className="text-sm font-medium text-foreground"
              >
                Workload summary
              </label>
              <button
                type="button"
                onClick={() => {
                  setDescription(EXAMPLE_WORKLOAD_DESCRIPTION);
                  setDescError(null);
                  setDescStatus(null);
                }}
                className="text-xs font-medium text-primary underline underline-offset-4 hover:text-accent-foreground"
              >
                Insert example
              </button>
            </div>

            <p
              id={descHintId}
              className="text-xs leading-relaxed text-muted-foreground"
            >
              Include model family, monthly or daily volume, task, and whether
              the prompt prefix repeats or jobs can wait 24 hours.
            </p>

            <textarea
              ref={descRef}
              id={descInputId}
              name="description"
              rows={6}
              maxLength={MAX_DESCRIPTION_CHARS}
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                if (descError && event.target.value.trim().length > 0) {
                  setDescError(null);
                }
              }}
              aria-describedby={
                descError ? `${descHintId} ${descErrorId}` : descHintId
              }
              aria-invalid={descError ? "true" : undefined}
              placeholder="Example: We run a support bot on GPT-6.1 Terra (~40k chats/month, long system prompt) and a nightly ticket tagger at 200k calls/month."
              className="submeter-control min-h-36 w-full resize-y rounded-lg border border-input-border bg-input px-3.5 py-2.5 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/80 sm:text-sm"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {description.length.toLocaleString("en-US")} /{" "}
                {MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters
              </span>
              <span>Omit API keys, PII, and customer data</span>
            </div>

            {descError ? (
              <p
                id={descErrorId}
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {descError}
              </p>
            ) : null}
          </div>

          <div className="rounded-lg border border-border bg-surface-subtle px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            Plain-English descriptions stay in page memory only during preview.
            Manual entry alongside this box always works without AI.
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              size="lg"
              className="touch-target w-full sm:w-auto"
            >
              Draft from description
            </Button>
          </div>

          {descStatus ? (
            <p
              role="status"
              className="rounded-lg border border-primary/25 bg-accent px-3.5 py-2.5 text-xs leading-relaxed text-accent-foreground"
            >
              {descStatus}
            </p>
          ) : null}
        </form>

        {/* Path 2: Structured starter workload card */}
        <form
          onSubmit={handleManualSubmit}
          aria-labelledby={manualHeadingId}
          noValidate
          className="submeter-card flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h3
                id={manualHeadingId}
                className="text-lg font-semibold tracking-tight text-foreground"
              >
                Enter details manually
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                One starter workload line. Supports up to six lines once live
                calculation is enabled.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 font-mono text-xs font-medium text-foreground">
                Workload 1
              </span>
              <button
                type="button"
                onClick={handleResetManual}
                className="touch-target inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Current model */}
            <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
              <label
                htmlFor={modelId}
                className="text-sm font-medium text-foreground"
              >
                Current model <span aria-hidden="true">*</span>
              </label>
              <select
                ref={modelRef}
                id={modelId}
                name="skuId"
                required
                value={skuId}
                onChange={(event) => {
                  setSkuId(event.target.value);
                  if (manualErrors.skuId) {
                    setManualErrors((prev) => ({ ...prev, skuId: undefined }));
                  }
                  setManualStatus(null);
                }}
                aria-invalid={manualErrors.skuId ? "true" : undefined}
                aria-describedby={
                  manualErrors.skuId ? `${modelId}-error` : undefined
                }
                className="submeter-control h-11 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 text-base text-foreground sm:text-sm"
              >
                <option value="">Select current model…</option>
                {MODEL_GROUPS.map((group) => (
                  <optgroup key={group.group} label={group.group}>
                    {group.models.map((model) => (
                      <option key={model.skuId} value={model.skuId}>
                        {model.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {manualErrors.skuId ? (
                <p
                  id={`${modelId}-error`}
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {manualErrors.skuId}
                </p>
              ) : null}
            </div>

            {/* Requests per month */}
            <div className="flex min-w-0 flex-col gap-1.5">
              <label
                htmlFor={requestsId}
                className="text-sm font-medium text-foreground"
              >
                Requests per month <span aria-hidden="true">*</span>
              </label>
              <input
                ref={requestsRef}
                id={requestsId}
                name="requests"
                type="text"
                inputMode="numeric"
                required
                value={requests}
                onChange={(event) => {
                  setRequests(event.target.value);
                  if (manualErrors.requests) {
                    setManualErrors((prev) => ({
                      ...prev,
                      requests: undefined,
                    }));
                  }
                  setManualStatus(null);
                }}
                aria-describedby={
                  manualErrors.requests
                    ? `${requestsId}-hint ${requestsErrorId}`
                    : `${requestsId}-hint`
                }
                aria-invalid={manualErrors.requests ? "true" : undefined}
                placeholder="e.g. 40,000"
                className="submeter-control h-11 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 font-mono text-base tabular-nums text-foreground placeholder:font-sans placeholder:text-muted-foreground/80 sm:text-sm"
              />
              <span
                id={`${requestsId}-hint`}
                className="text-xs text-muted-foreground"
              >
                Model API calls per month (1 to 1,000,000,000).
              </span>
              {manualErrors.requests ? (
                <p
                  id={requestsErrorId}
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {manualErrors.requests}
                </p>
              ) : null}
            </div>

            {/* Task */}
            <div className="flex min-w-0 flex-col gap-1.5">
              <label
                htmlFor={taskId}
                className="text-sm font-medium text-foreground"
              >
                Task category <span aria-hidden="true">*</span>
              </label>
              <select
                id={taskId}
                name="task"
                required
                value={task}
                onChange={(event) =>
                  handleTaskChange(event.target.value as TaskType)
                }
                className="submeter-control h-11 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 text-base text-foreground sm:text-sm"
              >
                {TASK_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
              <span className="text-xs text-muted-foreground">
                Drives task quality tiers and routing eligibility.
              </span>
            </div>
          </div>

          {/* Token counts + Estimate tokens helper */}
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-subtle p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-foreground">
                Tokens per request
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleEstimateTokens}
                className="touch-target border-input-border bg-card text-foreground hover:bg-secondary"
              >
                Estimate tokens ({taskPreset.label})
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor={inputTokensId}
                  className="text-sm font-medium text-foreground"
                >
                  Average input tokens <span aria-hidden="true">*</span>
                </label>
                <input
                  ref={inputTokensRef}
                  id={inputTokensId}
                  name="avgInputTokens"
                  type="text"
                  inputMode="numeric"
                  required
                  value={inputTokens}
                  onChange={(event) => {
                    setInputTokens(event.target.value);
                    setTokensEstimatedForTask(null);
                    if (manualErrors.inputTokens) {
                      setManualErrors((prev) => ({
                        ...prev,
                        inputTokens: undefined,
                      }));
                    }
                    setManualStatus(null);
                  }}
                  aria-invalid={manualErrors.inputTokens ? "true" : undefined}
                  aria-describedby={
                    manualErrors.inputTokens ? inputTokensErrorId : undefined
                  }
                  placeholder={String(taskPreset.inputTokens)}
                  className="submeter-control h-11 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 font-mono text-base tabular-nums text-foreground placeholder:font-sans placeholder:text-muted-foreground/80 sm:text-sm"
                />
                {manualErrors.inputTokens ? (
                  <p
                    id={inputTokensErrorId}
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {manualErrors.inputTokens}
                  </p>
                ) : null}
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor={outputTokensId}
                  className="text-sm font-medium text-foreground"
                >
                  Billed output tokens <span aria-hidden="true">*</span>
                </label>
                <input
                  ref={outputTokensRef}
                  id={outputTokensId}
                  name="avgOutputTokens"
                  type="text"
                  inputMode="numeric"
                  required
                  value={outputTokens}
                  onChange={(event) => {
                    setOutputTokens(event.target.value);
                    setTokensEstimatedForTask(null);
                    if (manualErrors.outputTokens) {
                      setManualErrors((prev) => ({
                        ...prev,
                        outputTokens: undefined,
                      }));
                    }
                    setManualStatus(null);
                  }}
                  aria-invalid={manualErrors.outputTokens ? "true" : undefined}
                  aria-describedby={
                    manualErrors.outputTokens ? outputTokensErrorId : undefined
                  }
                  placeholder={String(taskPreset.outputTokens)}
                  className="submeter-control h-11 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 font-mono text-base tabular-nums text-foreground placeholder:font-sans placeholder:text-muted-foreground/80 sm:text-sm"
                />
                {manualErrors.outputTokens ? (
                  <p
                    id={outputTokensErrorId}
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {manualErrors.outputTokens}
                  </p>
                ) : null}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              {tokensEstimatedForTask
                ? `Estimated preset applied for ${getTaskPreset(tokensEstimatedForTask).label} — replace with measured averages from your provider logs if known.`
                : "Include reasoning tokens in billed output when reported by your provider."}
            </p>
          </div>

          {/* Quality requirement radio group */}
          <fieldset className="flex flex-col gap-2.5">
            <legend className="text-sm font-medium text-foreground">
              Quality requirement
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {QUALITY_OPTIONS.map((option) => {
                const optionId = `${baseId}-quality-${option.id}`;
                const checked = quality === option.id;
                return (
                  <label
                    key={option.id}
                    htmlFor={optionId}
                    className={`touch-target flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                      checked
                        ? "border-primary bg-accent text-accent-foreground"
                        : "border-border bg-card text-foreground hover:bg-surface-subtle"
                    }`}
                  >
                    <input
                      id={optionId}
                      type="radio"
                      name="quality"
                      value={option.id}
                      checked={checked}
                      onChange={() => handleQualityChange(option.id)}
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium leading-snug">
                        {option.label}
                      </span>
                      <span className="mt-0.5 text-xs leading-snug text-muted-foreground">
                        {option.hint}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Collapsed Caching & Batch disclosure */}
          <details className="submeter-disclosure rounded-lg border border-border bg-surface-subtle">
            <summary className="touch-target flex items-center gap-2 px-4 py-3 text-sm font-medium text-foreground">
              <ChevronRight
                aria-hidden="true"
                className="submeter-chevron size-4 shrink-0 text-primary"
              />
              <span className="tabular-nums">
                Caching: {prefixPercent}% · Batch: {batchPercent}% — Adjust
              </span>
            </summary>

            <div className="grid grid-cols-1 gap-4 border-t border-border bg-card p-4 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={prefixNumberId}
                    className="text-sm font-medium text-foreground"
                  >
                    Repeated prefix (%)
                  </label>
                  <input
                    id={prefixNumberId}
                    name="repeatedPrefixPercent"
                    type="text"
                    inputMode="numeric"
                    value={String(prefixPercent)}
                    onChange={(event) =>
                      setPrefixPercent(clampPercentage(event.target.value))
                    }
                    className="submeter-control h-9 w-16 rounded-md border border-input-border bg-input px-2 text-right font-mono text-base tabular-nums text-foreground sm:text-sm"
                  />
                </div>
                <input
                  id={prefixRangeId}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={prefixPercent}
                  aria-label="Repeated prefix percentage slider"
                  onChange={(event) =>
                    setPrefixPercent(Number(event.target.value))
                  }
                  className="w-full accent-primary"
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Only the repeating front of the prompt qualifies for prefix
                  caching.
                </p>
              </div>

              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={batchNumberId}
                    className="text-sm font-medium text-foreground"
                  >
                    24-hour batchable (%)
                  </label>
                  <input
                    id={batchNumberId}
                    name="batchablePercent"
                    type="text"
                    inputMode="numeric"
                    value={String(batchPercent)}
                    onChange={(event) =>
                      setBatchPercent(clampPercentage(event.target.value))
                    }
                    className="submeter-control h-9 w-16 rounded-md border border-input-border bg-input px-2 text-right font-mono text-base tabular-nums text-foreground sm:text-sm"
                  />
                </div>
                <input
                  id={batchRangeId}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={batchPercent}
                  aria-label="24-hour batchable traffic percentage slider"
                  onChange={(event) =>
                    setBatchPercent(Number(event.target.value))
                  }
                  className="w-full accent-primary"
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Share of requests that can run asynchronously within 24 hours.
                </p>
              </div>
            </div>
          </details>

          {/* Routing scenario switch */}
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <label
              htmlFor={routingId}
              className="touch-target flex cursor-pointer items-start gap-3"
            >
              <input
                id={routingId}
                name="includeRouting"
                type="checkbox"
                checked={effectiveRoutingOn}
                disabled={!routingEligible}
                onChange={(event) => {
                  setRoutingEnabled(event.target.checked);
                  setManualStatus(null);
                }}
                className="mt-1 size-4 shrink-0 accent-primary disabled:cursor-not-allowed"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">
                  Include partial routing scenario
                  {routingEligible
                    ? ` (${taskPreset.routingEasySharePercent}% assumed easy share)`
                    : " (not applicable for this task/quality)"}
                </span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {routingEligible
                    ? "On by default for eligible lines. Assumes easy requests can be routed before inference; uncheck for the strict single-model quality floor."
                    : quality === "cheapest"
                      ? "Cheapest that works already considers economy replacements directly."
                      : "Code generation and agentic workflows default to 0% split routing."}
                </span>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button
              type="submit"
              size="lg"
              className="touch-target w-full sm:w-auto"
            >
              Calculate
            </Button>
            <span className="text-xs text-muted-foreground">
              Free preview · no email or account needed
            </span>
          </div>

          {manualStatus ? (
            <p
              role="status"
              className="rounded-lg border border-primary/25 bg-accent px-3.5 py-2.5 text-xs leading-relaxed text-accent-foreground"
            >
              {manualStatus}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}
