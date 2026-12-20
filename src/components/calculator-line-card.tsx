"use client";

import { useId } from "react";
import {
  ChevronRight,
  Cpu,
  Gauge,
  Layers3,
  Trash2,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  clampPercentageValue,
  getCatalogSku,
  type EditableWorkloadLine,
  type InferredField,
  type LineErrorField,
  type LineValidationErrors,
  type ReviewField,
} from "@/lib/calculator-state";
import {
  MODEL_GROUPS,
  QUALITY_OPTIONS,
  TASK_PRESETS,
  getTaskPreset,
  isRoutingEligible,
  type QualityRequirement,
  type TaskType,
} from "@/lib/landing-presets";

export interface CalculatorLineCardProps {
  readonly line: EditableWorkloadLine;
  readonly index: number;
  readonly totalLines: number;
  readonly errors: LineValidationErrors;
  readonly onChange: (nextLine: EditableWorkloadLine) => void;
  readonly onRemove: (lineId: string) => void;
  readonly registerRef: (
    lineId: string,
    field: LineErrorField,
    node: HTMLElement | null,
  ) => void;
}

function FieldProvenanceBadge({
  needsReview,
  inferred,
  estimated,
}: {
  readonly needsReview: boolean;
  readonly inferred: boolean;
  readonly estimated?: boolean;
}) {
  if (needsReview) {
    return (
      <span className="inline-flex items-center rounded-full border border-note-border bg-note-surface px-2 py-0.5 text-[11px] font-medium text-foreground">
        Needs confirmation
      </span>
    );
  }
  if (inferred || estimated) {
    return (
      <span className="inline-flex items-center rounded-full border border-signal/30 bg-signal-surface px-2 py-0.5 text-[11px] font-medium text-signal">
        {estimated ? "Estimated" : "Inferred"}
      </span>
    );
  }
  return null;
}

function formatLimitLabel(skuId: string): string | null {
  const sku = getCatalogSku(skuId);
  if (!sku) return null;
  const parts: string[] = [];
  if (sku.limits.input !== undefined) {
    parts.push(`max input ${sku.limits.input.toLocaleString("en-US")}`);
  }
  if (sku.limits.output !== undefined) {
    parts.push(`max output ${sku.limits.output.toLocaleString("en-US")}`);
  }
  if (sku.limits.context !== undefined) {
    parts.push(`context ${sku.limits.context.toLocaleString("en-US")}`);
  }
  return parts.length > 0
    ? `${sku.billingHost} · ${parts.join(" · ")}`
    : sku.billingHost;
}

export function CalculatorLineCard({
  line,
  index,
  totalLines,
  errors,
  onChange,
  onRemove,
  registerRef,
}: CalculatorLineCardProps) {
  const baseId = useId();
  const modelId = `${baseId}-model`;
  const requestsId = `${baseId}-requests`;
  const taskId = `${baseId}-task`;
  const inputTokensId = `${baseId}-input-tokens`;
  const outputTokensId = `${baseId}-output-tokens`;
  const prefixRangeId = `${baseId}-prefix-range`;
  const prefixNumberId = `${baseId}-prefix-number`;
  const batchRangeId = `${baseId}-batch-range`;
  const batchNumberId = `${baseId}-batch-number`;
  const routingId = `${baseId}-routing`;
  const qualityLabelId = `${baseId}-quality-label`;
  const qualityErrorId = errors.quality ? `${baseId}-quality-error` : undefined;

  const hasInferred = (field: InferredField) => line.inferred.includes(field);
  const needsConfirm = (field: ReviewField) => line.needsReview.includes(field);

  const selectedSkuSummary = line.skuId ? formatLimitLabel(line.skuId) : null;
  const taskPreset = line.task ? getTaskPreset(line.task) : null;
  const inputEstimated = line.estimatedTokens.includes("inputTokens");
  const outputEstimated = line.estimatedTokens.includes("outputTokens");
  const estimateInput = inputEstimated || line.inputTokens.trim() === "";
  const estimateOutput = outputEstimated || line.outputTokens.trim() === "";
  const routingEligible =
    line.task !== "" &&
    line.quality !== "" &&
    isRoutingEligible(line.task, line.quality);
  const effectiveRoutingOn = routingEligible && line.includeRouting;

  function patchLine(
    updates: Partial<EditableWorkloadLine>,
    clearReview?: ReviewField,
    clearInferred?: InferredField,
  ) {
    onChange({
      ...line,
      ...updates,
      needsReview: clearReview
        ? line.needsReview.filter((item) => item !== clearReview)
        : line.needsReview,
      inferred: clearInferred
        ? line.inferred.filter((item) => item !== clearInferred)
        : line.inferred,
    });
  }

  function handleTaskChange(nextTask: TaskType) {
    const nextEligible =
      line.quality !== "" && isRoutingEligible(nextTask, line.quality);
    patchLine(
      {
        task: nextTask,
        includeRouting: nextEligible ? true : line.includeRouting,
      },
      "task",
      "task",
    );
  }

  function handleQualityChange(nextQuality: QualityRequirement) {
    const nextEligible =
      line.task !== "" && isRoutingEligible(line.task, nextQuality);
    patchLine(
      {
        quality: nextQuality,
        includeRouting: nextEligible ? true : line.includeRouting,
      },
      "quality",
      "quality",
    );
  }

  function handleEstimateTokens() {
    if (!taskPreset) return;
    onChange({
      ...line,
      inputTokens: estimateInput
        ? String(taskPreset.inputTokens)
        : line.inputTokens,
      outputTokens: estimateOutput
        ? String(taskPreset.outputTokens)
        : line.outputTokens,
      estimatedTokens: [
        ...(estimateInput ? ["inputTokens" as const] : []),
        ...(estimateOutput ? ["outputTokens" as const] : []),
      ],
      needsReview: line.needsReview.filter(
        (item) =>
          !(estimateInput && item === "inputTokens") &&
          !(estimateOutput && item === "outputTokens"),
      ),
      inferred: line.inferred.filter(
        (item) =>
          !(estimateInput && item === "avgInputTokens") &&
          !(estimateOutput && item === "avgOutputTokens"),
      ),
    });
  }

  return (
    <div className="submeter-card flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-2 text-sm font-semibold tabular-nums text-foreground">
            <span className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-surface-subtle">
              <Layers3
                aria-hidden="true"
                className="size-4 text-muted-foreground"
              />
            </span>
            Workload {index + 1}
          </span>
          {line.needsReview.length > 0 ? (
            <span className="rounded-full border border-note-border bg-note-surface px-2.5 py-0.5 text-xs font-medium text-foreground">
              Confirm highlighted fields
            </span>
          ) : line.inferred.length > 0 ? (
            <span className="rounded-full border border-signal/30 bg-signal-surface px-2.5 py-0.5 text-xs font-medium text-signal">
              Contains inferred values
            </span>
          ) : null}
        </div>

        {totalLines > 1 ? (
          <button
            type="button"
            onClick={() => onRemove(line.id)}
            aria-label={`Remove Workload ${index + 1}`}
            className="touch-target inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Trash2 aria-hidden="true" className="size-3.5" />
            Remove
          </button>
        ) : null}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Current model */}
        <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={modelId}
              className="flex items-center gap-1.5 text-sm font-medium text-foreground"
            >
              <Cpu
                aria-hidden="true"
                className="size-4 text-muted-foreground"
              />
              Current model <span aria-hidden="true">*</span>
            </label>
            <FieldProvenanceBadge
              needsReview={needsConfirm("skuId")}
              inferred={hasInferred("skuId")}
            />
          </div>
          <select
            ref={(node) => registerRef(line.id, "skuId", node)}
            id={modelId}
            name={`skuId-${index}`}
            required
            value={line.skuId}
            onChange={(event) =>
              patchLine({ skuId: event.target.value }, "skuId", "skuId")
            }
            aria-invalid={errors.skuId ? "true" : undefined}
            aria-describedby={
              errors.skuId
                ? `${modelId}-error`
                : selectedSkuSummary
                  ? `${modelId}-limits`
                  : undefined
            }
            className={`submeter-control h-11 w-full min-w-0 rounded-lg border px-3 text-base text-foreground sm:text-sm ${
              needsConfirm("skuId")
                ? "border-note-border bg-note-surface"
                : "border-input-border bg-input"
            }`}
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
          {selectedSkuSummary ? (
            <span
              id={`${modelId}-limits`}
              className="text-xs text-muted-foreground"
            >
              {selectedSkuSummary}
            </span>
          ) : null}
          {errors.skuId ? (
            <p
              id={`${modelId}-error`}
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.skuId}
            </p>
          ) : null}
        </div>

        {/* Requests per month */}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={requestsId}
              className="text-sm font-medium text-foreground"
            >
              Requests per month <span aria-hidden="true">*</span>
            </label>
            <FieldProvenanceBadge
              needsReview={needsConfirm("requestsPerMonth")}
              inferred={hasInferred("requests")}
            />
          </div>
          <div className="relative">
            <input
              ref={(node) => registerRef(line.id, "requestsPerMonth", node)}
              id={requestsId}
              name={`requests-${index}`}
              type="text"
              inputMode="numeric"
              required
              value={line.requestsPerMonth}
              onChange={(event) =>
                patchLine(
                  { requestsPerMonth: event.target.value },
                  "requestsPerMonth",
                  "requests",
                )
              }
              aria-describedby={
                errors.requestsPerMonth
                  ? `${requestsId}-hint ${requestsId}-error`
                  : `${requestsId}-hint`
              }
              aria-invalid={errors.requestsPerMonth ? "true" : undefined}
              placeholder="e.g. 40,000"
              className={`submeter-control h-11 w-full min-w-0 rounded-lg border pr-20 pl-3 font-mono text-base tabular-nums text-foreground placeholder:font-sans placeholder:text-muted-foreground sm:text-sm ${
                needsConfirm("requestsPerMonth")
                  ? "border-note-border bg-note-surface"
                  : "border-input-border bg-input"
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground"
            >
              calls/mo
            </span>
          </div>
          <span
            id={`${requestsId}-hint`}
            className="text-xs tabular-nums text-muted-foreground"
          >
            Model API calls per month (1 to 1,000,000,000).
          </span>
          {errors.requestsPerMonth ? (
            <p
              id={`${requestsId}-error`}
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.requestsPerMonth}
            </p>
          ) : null}
        </div>

        {/* Task */}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={taskId}
              className="flex items-center gap-1.5 text-sm font-medium text-foreground"
            >
              <Workflow
                aria-hidden="true"
                className="size-4 text-muted-foreground"
              />
              Task category <span aria-hidden="true">*</span>
            </label>
            <FieldProvenanceBadge
              needsReview={needsConfirm("task")}
              inferred={hasInferred("task")}
            />
          </div>
          <select
            ref={(node) => registerRef(line.id, "task", node)}
            id={taskId}
            name={`task-${index}`}
            required
            value={line.task}
            onChange={(event) =>
              handleTaskChange(event.target.value as TaskType)
            }
            aria-invalid={errors.task ? "true" : undefined}
            aria-describedby={errors.task ? `${taskId}-error` : undefined}
            className={`submeter-control h-11 w-full min-w-0 rounded-lg border px-3 text-base text-foreground sm:text-sm ${
              needsConfirm("task")
                ? "border-note-border bg-note-surface"
                : "border-input-border bg-input"
            }`}
          >
            {line.task === "" ? (
              <option value="">Select task category…</option>
            ) : null}
            {TASK_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          {errors.task ? (
            <p
              id={`${taskId}-error`}
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {errors.task}
            </p>
          ) : null}
        </div>
      </div>

      {/* Token counts + Estimate tokens helper */}
      <div className="flex min-w-0 flex-col gap-3 rounded-lg bg-surface-subtle p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
            <Gauge
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
            Tokens per request
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!taskPreset || (!estimateInput && !estimateOutput)}
            onClick={handleEstimateTokens}
            className="touch-target border-input-border bg-card text-foreground hover:bg-secondary"
          >
            Estimate tokens
          </Button>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={inputTokensId}
                className="text-sm font-medium text-foreground"
              >
                Average input tokens <span aria-hidden="true">*</span>
              </label>
              <FieldProvenanceBadge
                needsReview={needsConfirm("inputTokens")}
                inferred={hasInferred("avgInputTokens")}
                estimated={inputEstimated}
              />
            </div>
            <input
              ref={(node) => registerRef(line.id, "inputTokens", node)}
              id={inputTokensId}
              name={`avgInputTokens-${index}`}
              type="text"
              inputMode="numeric"
              required
              value={line.inputTokens}
              onChange={(event) =>
                patchLine(
                  {
                    inputTokens: event.target.value,
                    estimatedTokens: line.estimatedTokens.filter(
                      (field) => field !== "inputTokens",
                    ),
                  },
                  "inputTokens",
                  "avgInputTokens",
                )
              }
              aria-invalid={errors.inputTokens ? "true" : undefined}
              aria-describedby={
                errors.inputTokens ? `${inputTokensId}-error` : undefined
              }
              placeholder={taskPreset ? String(taskPreset.inputTokens) : "2000"}
              className={`submeter-control h-11 w-full min-w-0 rounded-lg border px-3 font-mono text-base tabular-nums text-foreground placeholder:font-sans placeholder:text-muted-foreground sm:text-sm ${
                needsConfirm("inputTokens")
                  ? "border-note-border bg-note-surface"
                  : "border-input-border bg-input"
              }`}
            />
            {errors.inputTokens ? (
              <p
                id={`${inputTokensId}-error`}
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {errors.inputTokens}
              </p>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={outputTokensId}
                className="text-sm font-medium text-foreground"
              >
                Billed output tokens <span aria-hidden="true">*</span>
              </label>
              <FieldProvenanceBadge
                needsReview={needsConfirm("outputTokens")}
                inferred={hasInferred("avgOutputTokens")}
                estimated={outputEstimated}
              />
            </div>
            <input
              ref={(node) => registerRef(line.id, "outputTokens", node)}
              id={outputTokensId}
              name={`avgOutputTokens-${index}`}
              type="text"
              inputMode="numeric"
              required
              value={line.outputTokens}
              onChange={(event) =>
                patchLine(
                  {
                    outputTokens: event.target.value,
                    estimatedTokens: line.estimatedTokens.filter(
                      (field) => field !== "outputTokens",
                    ),
                  },
                  "outputTokens",
                  "avgOutputTokens",
                )
              }
              aria-invalid={errors.outputTokens ? "true" : undefined}
              aria-describedby={
                errors.outputTokens ? `${outputTokensId}-error` : undefined
              }
              placeholder={taskPreset ? String(taskPreset.outputTokens) : "350"}
              className={`submeter-control h-11 w-full min-w-0 rounded-lg border px-3 font-mono text-base tabular-nums text-foreground placeholder:font-sans placeholder:text-muted-foreground sm:text-sm ${
                needsConfirm("outputTokens")
                  ? "border-note-border bg-note-surface"
                  : "border-input-border bg-input"
              }`}
            />
            {errors.outputTokens ? (
              <p
                id={`${outputTokensId}-error`}
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {errors.outputTokens}
              </p>
            ) : null}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {inputEstimated || outputEstimated
            ? "Replace estimates with measured provider usage when available. "
            : null}
          Include reasoning tokens when billed.
        </p>
      </div>

      {/* Quality requirement radio group */}
      <fieldset
        role="radiogroup"
        aria-labelledby={qualityLabelId}
        aria-required="true"
        aria-invalid={errors.quality ? "true" : undefined}
        aria-describedby={qualityErrorId}
        className="flex flex-col gap-2.5"
      >
        <legend
          id={qualityLabelId}
          className="mb-2.5 w-full text-sm font-medium text-foreground"
        >
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Quality requirement <span aria-hidden="true">*</span>
            </span>
            <FieldProvenanceBadge
              needsReview={needsConfirm("quality")}
              inferred={hasInferred("quality")}
            />
          </span>
        </legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {QUALITY_OPTIONS.map((option, optionIndex) => {
            const optionId = `${baseId}-quality-${option.id}`;
            const checked = line.quality === option.id;
            return (
              <label
                key={option.id}
                htmlFor={optionId}
                className={`touch-target flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-sm transition-colors ${
                  checked
                    ? "border-primary bg-accent text-accent-foreground"
                    : needsConfirm("quality")
                      ? "border-note-border bg-note-surface text-foreground hover:bg-surface-subtle"
                      : "border-border bg-card text-foreground hover:bg-surface-subtle"
                }`}
              >
                <input
                  ref={
                    optionIndex === 0
                      ? (node) => registerRef(line.id, "quality", node)
                      : undefined
                  }
                  id={optionId}
                  type="radio"
                  name={`quality-${line.id}`}
                  value={option.id}
                  checked={checked}
                  required
                  aria-describedby={qualityErrorId}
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
        {errors.quality ? (
          <p
            id={qualityErrorId}
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {errors.quality}
          </p>
        ) : null}
      </fieldset>

      {/* Collapsed Caching & Batch disclosure */}
      <details className="submeter-disclosure rounded-lg border border-border bg-surface-subtle">
        <summary className="touch-target flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-foreground">
          <span className="flex items-center gap-2">
            <ChevronRight
              aria-hidden="true"
              className="submeter-chevron size-4 shrink-0 text-primary"
            />
            <span className="tabular-nums">
              Caching: {line.repeatedPrefixPercent}% · Batch:{" "}
              {line.batchablePercent}% — Adjust
            </span>
          </span>
          {hasInferred("repeatedPrefixPercent") ||
          hasInferred("batchablePercent") ? (
            <span className="rounded-full border border-signal/30 bg-signal-surface px-2 py-0.5 text-[11px] font-medium text-signal">
              Inferred
            </span>
          ) : null}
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
                name={`repeatedPrefixPercent-${index}`}
                type="text"
                inputMode="numeric"
                value={String(line.repeatedPrefixPercent)}
                onChange={(event) =>
                  patchLine(
                    {
                      repeatedPrefixPercent: clampPercentageValue(
                        event.target.value,
                      ),
                    },
                    undefined,
                    "repeatedPrefixPercent",
                  )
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
              value={line.repeatedPrefixPercent}
              aria-label={`Workload ${index + 1} repeated prefix percentage slider`}
              onChange={(event) =>
                patchLine(
                  { repeatedPrefixPercent: Number(event.target.value) },
                  undefined,
                  "repeatedPrefixPercent",
                )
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
                name={`batchablePercent-${index}`}
                type="text"
                inputMode="numeric"
                value={String(line.batchablePercent)}
                onChange={(event) =>
                  patchLine(
                    {
                      batchablePercent: clampPercentageValue(
                        event.target.value,
                      ),
                    },
                    undefined,
                    "batchablePercent",
                  )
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
              value={line.batchablePercent}
              aria-label={`Workload ${index + 1} 24-hour batchable traffic percentage slider`}
              onChange={(event) =>
                patchLine(
                  { batchablePercent: Number(event.target.value) },
                  undefined,
                  "batchablePercent",
                )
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
      <div className="rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5">
        <label
          htmlFor={routingId}
          className="touch-target flex cursor-pointer items-start gap-3"
        >
          <input
            id={routingId}
            name={`includeRouting-${index}`}
            type="checkbox"
            checked={effectiveRoutingOn}
            disabled={!routingEligible}
            onChange={(event) =>
              patchLine({ includeRouting: event.target.checked })
            }
            className="mt-1 size-4 shrink-0 accent-primary disabled:cursor-not-allowed"
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-medium text-foreground">
              Include partial routing scenario
              {routingEligible && taskPreset
                ? ` (${taskPreset.routingEasySharePercent}% assumed easy share)`
                : " (not applicable for this task/quality)"}
            </span>
            <span className="text-xs leading-relaxed text-muted-foreground">
              {routingEligible
                ? "Assumes easy requests can be identified before inference. Turn off to compare single-model plans."
                : line.quality === "cheapest"
                  ? "Cheapest that works already evaluates economy replacements directly."
                  : "Eligibility depends on the task and quality requirement."}
            </span>
          </span>
        </label>
      </div>
    </div>
  );
}
