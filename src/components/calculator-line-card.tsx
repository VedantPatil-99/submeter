"use client";

import { useId } from "react";
import {
  ChevronRight,
  Cpu,
  Gauge,
  GitBranch,
  Trash2,
  Workflow,
} from "lucide-react";
import { FieldHelp } from "./field-help";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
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

const MODEL_SELECT_ITEMS = MODEL_GROUPS.flatMap((group) =>
  group.models.map((model) => ({
    label: model.label,
    value: model.skuId,
  })),
);

const TASK_SELECT_ITEMS = TASK_PRESETS.map((preset) => ({
  label: preset.label,
  value: preset.id,
}));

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
      <Badge
        variant="outline"
        className="h-auto rounded-full border-note-border bg-note-surface px-2 py-0.5 text-[11px] font-medium text-foreground"
      >
        Needs confirmation
      </Badge>
    );
  }
  if (inferred || estimated) {
    return (
      <Badge
        variant="outline"
        className="h-auto rounded-full border-signal/30 bg-signal-surface px-2 py-0.5 text-[11px] font-medium text-signal"
      >
        {estimated ? "Estimated" : "Inferred"}
      </Badge>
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
  const routingHintId = `${baseId}-routing-hint`;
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
    <div className="flex min-w-0 flex-col gap-4 border-t border-border px-4 py-4 sm:px-5">
      {line.needsReview.length || line.inferred.length || totalLines > 1 ? (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {line.needsReview.length > 0 ? (
            <Badge
              variant="outline"
              className="h-auto rounded-full border-note-border bg-note-surface px-2.5 py-0.5 text-xs font-medium text-foreground"
            >
              Confirm highlighted fields
            </Badge>
          ) : line.inferred.length > 0 ? (
            <Badge
              variant="outline"
              className="h-auto rounded-full border-signal/30 bg-signal-surface px-2.5 py-0.5 text-xs font-medium text-signal"
            >
              Contains inferred values
            </Badge>
          ) : null}
          {totalLines > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onRemove(line.id)}
              aria-label={`Remove Workload ${index + 1}`}
              className="touch-target h-auto rounded-full border-border bg-card px-3 py-1 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <Trash2
                aria-hidden="true"
                data-icon="inline-start"
                className="size-3.5"
              />
              Remove
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[1.13fr_1fr]">
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Current model */}
          <Field
            data-invalid={errors.skuId ? true : undefined}
            className="min-w-0 gap-1.5 sm:col-span-2"
          >
            <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
              <FieldLabel
                htmlFor={modelId}
                className="flex items-center gap-1.5 text-sm font-medium text-foreground"
              >
                <Cpu
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
                Current model <span aria-hidden="true">*</span>
              </FieldLabel>
              <FieldHelp label="current model">
                Choose the model and billing provider you pay today. Hosted
                versions can have different rates.
              </FieldHelp>
              <FieldProvenanceBadge
                needsReview={needsConfirm("skuId")}
                inferred={hasInferred("skuId")}
              />
            </div>
            <Select
              name={`skuId-${index}`}
              items={MODEL_SELECT_ITEMS}
              value={line.skuId || null}
              onValueChange={(nextValue) => {
                if (nextValue)
                  patchLine({ skuId: nextValue }, "skuId", "skuId");
              }}
              required
            >
              <SelectTrigger
                ref={(node) => registerRef(line.id, "skuId", node)}
                id={modelId}
                aria-invalid={errors.skuId ? "true" : undefined}
                aria-describedby={
                  errors.skuId
                    ? `${modelId}-error`
                    : selectedSkuSummary
                      ? `${modelId}-limits`
                      : undefined
                }
                className={`w-full min-w-0 ${
                  needsConfirm("skuId")
                    ? "border-note-border bg-note-surface"
                    : ""
                }`}
              >
                <SelectValue placeholder="Select current model…" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {MODEL_GROUPS.map((group) => (
                  <SelectGroup key={group.group}>
                    <SelectLabel>{group.group}</SelectLabel>
                    {group.models.map((model) => (
                      <SelectItem key={model.skuId} value={model.skuId}>
                        {model.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            {selectedSkuSummary ? (
              <FieldDescription
                id={`${modelId}-limits`}
                className="text-xs text-muted-foreground"
              >
                {selectedSkuSummary}
              </FieldDescription>
            ) : null}
            {errors.skuId ? (
              <FieldError
                id={`${modelId}-error`}
                className="text-xs font-medium text-destructive"
              >
                {errors.skuId}
              </FieldError>
            ) : null}
          </Field>

          {/* Requests per month */}
          <Field
            data-invalid={errors.requestsPerMonth ? true : undefined}
            className="min-w-0 gap-1.5"
          >
            <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
              <FieldLabel
                htmlFor={requestsId}
                className="text-sm font-medium text-foreground"
              >
                Requests per month <span aria-hidden="true">*</span>
              </FieldLabel>
              <FieldHelp label="requests per month">
                Count individual model API calls, including each call made
                inside a multi-step workflow.
              </FieldHelp>
              <FieldProvenanceBadge
                needsReview={needsConfirm("requestsPerMonth")}
                inferred={hasInferred("requests")}
              />
            </div>
            <InputGroup
              className={
                needsConfirm("requestsPerMonth")
                  ? "border-note-border bg-note-surface"
                  : undefined
              }
            >
              <InputGroupInput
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
                className="font-mono tabular-nums placeholder:font-sans"
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText className="text-xs">calls/mo</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
            <FieldDescription
              id={`${requestsId}-hint`}
              className="text-xs tabular-nums text-muted-foreground"
            >
              Count individual API calls.
            </FieldDescription>
            {errors.requestsPerMonth ? (
              <FieldError
                id={`${requestsId}-error`}
                className="text-xs font-medium text-destructive"
              >
                {errors.requestsPerMonth}
              </FieldError>
            ) : null}
          </Field>

          {/* Task */}
          <Field
            data-invalid={errors.task ? true : undefined}
            className="min-w-0 gap-1.5"
          >
            <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
              <FieldLabel
                htmlFor={taskId}
                className="flex items-center gap-1.5 text-sm font-medium text-foreground"
              >
                <Workflow
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
                Task category <span aria-hidden="true">*</span>
              </FieldLabel>
              <FieldHelp label="task category">
                Pick what this workload asks the model to do. Submeter uses the
                task to compare suitable alternatives.
              </FieldHelp>
              <FieldProvenanceBadge
                needsReview={needsConfirm("task")}
                inferred={hasInferred("task")}
              />
            </div>
            <Select
              name={`task-${index}`}
              items={TASK_SELECT_ITEMS}
              value={line.task || null}
              onValueChange={(nextValue) => {
                if (nextValue) handleTaskChange(nextValue as TaskType);
              }}
              required
            >
              <SelectTrigger
                ref={(node) => registerRef(line.id, "task", node)}
                id={taskId}
                aria-invalid={errors.task ? "true" : undefined}
                aria-describedby={errors.task ? `${taskId}-error` : undefined}
                className={`w-full min-w-0 ${
                  needsConfirm("task")
                    ? "border-note-border bg-note-surface"
                    : ""
                }`}
              >
                <SelectValue placeholder="Select task category…" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {TASK_PRESETS.map((preset) => (
                    <SelectItem key={preset.id} value={preset.id}>
                      {preset.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {errors.task ? (
              <FieldError
                id={`${taskId}-error`}
                className="text-xs font-medium text-destructive"
              >
                {errors.task}
              </FieldError>
            ) : null}
          </Field>
        </div>

        {/* Token counts + Estimate tokens helper */}
        <div className="flex min-w-0 flex-col gap-2.5 rounded-lg bg-surface-subtle p-3 sm:p-3.5">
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
              className="touch-target"
            >
              Estimate tokens
            </Button>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <Field
              data-invalid={errors.inputTokens ? true : undefined}
              className="min-w-0 gap-1.5"
            >
              <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
                <FieldLabel
                  htmlFor={inputTokensId}
                  className="text-sm font-medium text-foreground"
                >
                  Average input tokens <span aria-hidden="true">*</span>
                </FieldLabel>
                <FieldHelp label="input tokens">
                  Average tokens you send per API call, including system
                  prompts, chat history, and user input.
                </FieldHelp>
                <FieldProvenanceBadge
                  needsReview={needsConfirm("inputTokens")}
                  inferred={hasInferred("avgInputTokens")}
                  estimated={inputEstimated}
                />
              </div>
              <Input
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
                placeholder={
                  taskPreset ? String(taskPreset.inputTokens) : "2000"
                }
                className={`font-mono tabular-nums placeholder:font-sans ${
                  needsConfirm("inputTokens")
                    ? "border-note-border bg-note-surface"
                    : ""
                }`}
              />
              {errors.inputTokens ? (
                <FieldError
                  id={`${inputTokensId}-error`}
                  className="text-xs font-medium text-destructive"
                >
                  {errors.inputTokens}
                </FieldError>
              ) : null}
            </Field>

            <Field
              data-invalid={errors.outputTokens ? true : undefined}
              className="min-w-0 gap-1.5"
            >
              <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
                <FieldLabel
                  htmlFor={outputTokensId}
                  className="text-sm font-medium text-foreground"
                >
                  Billed output tokens <span aria-hidden="true">*</span>
                </FieldLabel>
                <FieldHelp label="output tokens">
                  Average tokens you pay for in the reply. Include hidden
                  reasoning tokens if your provider bills them.
                </FieldHelp>
                <FieldProvenanceBadge
                  needsReview={needsConfirm("outputTokens")}
                  inferred={hasInferred("avgOutputTokens")}
                  estimated={outputEstimated}
                />
              </div>
              <Input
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
                placeholder={
                  taskPreset ? String(taskPreset.outputTokens) : "350"
                }
                className={`font-mono tabular-nums placeholder:font-sans ${
                  needsConfirm("outputTokens")
                    ? "border-note-border bg-note-surface"
                    : ""
                }`}
              />
              {errors.outputTokens ? (
                <FieldError
                  id={`${outputTokensId}-error`}
                  className="text-xs font-medium text-destructive"
                >
                  {errors.outputTokens}
                </FieldError>
              ) : null}
            </Field>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            {inputEstimated || outputEstimated
              ? "Replace estimates with measured provider usage when available. "
              : null}
            Include reasoning tokens when billed.
          </p>
        </div>
      </div>

      {/* Quality requirement radio group */}
      <FieldSet className="gap-2.5">
        <FieldLegend
          id={qualityLabelId}
          variant="label"
          className="mb-2 w-full text-sm font-medium text-foreground"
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
        </FieldLegend>
        <RadioGroup
          name={`quality-${line.id}`}
          value={line.quality}
          onValueChange={(value) =>
            handleQualityChange(value as QualityRequirement)
          }
          aria-labelledby={qualityLabelId}
          aria-required="true"
          aria-invalid={errors.quality ? "true" : undefined}
          aria-describedby={qualityErrorId}
          required
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >
          {QUALITY_OPTIONS.map((option, optionIndex) => {
            const optionId = `${baseId}-quality-${option.id}`;
            const checked = line.quality === option.id;
            return (
              <FieldLabel
                key={option.id}
                htmlFor={optionId}
                className={`touch-target flex h-full w-full cursor-pointer items-start rounded-lg border px-2.5 py-2 text-sm transition-colors *:data-[slot=field]:p-0 ${
                  checked
                    ? "border-primary bg-accent text-accent-foreground"
                    : needsConfirm("quality")
                      ? "border-note-border bg-note-surface text-foreground hover:bg-surface-subtle"
                      : "border-border bg-card text-foreground hover:bg-surface-subtle"
                }`}
              >
                <Field orientation="horizontal" className="items-start gap-2">
                  <RadioGroupItem
                    ref={
                      optionIndex === 0
                        ? (node) => registerRef(line.id, "quality", node)
                        : undefined
                    }
                    id={optionId}
                    value={option.id}
                    aria-describedby={qualityErrorId}
                    className="mt-0.5 shrink-0"
                  />
                  <FieldContent className="min-w-0 gap-0.5">
                    <FieldTitle className="font-medium leading-snug">
                      {option.label}
                    </FieldTitle>
                    <FieldDescription className="text-xs leading-snug text-muted-foreground">
                      {option.hint}
                    </FieldDescription>
                  </FieldContent>
                </Field>
              </FieldLabel>
            );
          })}
        </RadioGroup>
        {errors.quality ? (
          <FieldError
            id={qualityErrorId}
            className="text-xs font-medium text-destructive"
          >
            {errors.quality}
          </FieldError>
        ) : null}
      </FieldSet>

      {/* Collapsed Caching & Batch disclosure */}
      <details className="submeter-disclosure border-y border-border">
        <summary className="touch-target flex flex-wrap items-center justify-between gap-2 px-1 py-2.5 text-sm font-medium text-foreground">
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
            <Badge
              variant="outline"
              className="h-auto rounded-full border-signal/30 bg-signal-surface px-2 py-0.5 text-[11px] font-medium text-signal"
            >
              Inferred
            </Badge>
          ) : null}
        </summary>

        <div className="grid grid-cols-1 gap-4 border-t border-border bg-card p-4 sm:grid-cols-2">
          <Field className="min-w-0 gap-2">
            <div className="flex items-center justify-between gap-2">
              <FieldLabel
                htmlFor={prefixNumberId}
                className="text-sm font-medium text-foreground"
              >
                Repeated prefix (%)
              </FieldLabel>
              <Input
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
                className="w-16 text-right font-mono tabular-nums"
              />
            </div>
            <Slider
              id={prefixRangeId}
              min={0}
              max={100}
              step={5}
              value={[line.repeatedPrefixPercent]}
              aria-label={`Workload ${index + 1} repeated prefix percentage slider`}
              onValueChange={(values) => {
                const next = Array.isArray(values) ? values[0] : values;
                if (typeof next === "number") {
                  patchLine(
                    { repeatedPrefixPercent: next },
                    undefined,
                    "repeatedPrefixPercent",
                  );
                }
              }}
            />
            <FieldDescription className="text-xs leading-relaxed text-muted-foreground">
              Only the repeating front of the prompt qualifies for prefix
              caching.
            </FieldDescription>
          </Field>

          <Field className="min-w-0 gap-2">
            <div className="flex items-center justify-between gap-2">
              <FieldLabel
                htmlFor={batchNumberId}
                className="text-sm font-medium text-foreground"
              >
                24-hour batchable (%)
              </FieldLabel>
              <Input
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
                className="w-16 text-right font-mono tabular-nums"
              />
            </div>
            <Slider
              id={batchRangeId}
              min={0}
              max={100}
              step={5}
              value={[line.batchablePercent]}
              aria-label={`Workload ${index + 1} 24-hour batchable traffic percentage slider`}
              onValueChange={(values) => {
                const next = Array.isArray(values) ? values[0] : values;
                if (typeof next === "number") {
                  patchLine(
                    { batchablePercent: next },
                    undefined,
                    "batchablePercent",
                  );
                }
              }}
            />
            <FieldDescription className="text-xs leading-relaxed text-muted-foreground">
              Share of requests that can run asynchronously within 24 hours.
            </FieldDescription>
          </Field>
        </div>
      </details>

      <div className="flex items-center justify-between gap-2">
        <Field
          orientation="horizontal"
          className="min-w-0 flex-1 items-center gap-2.5"
        >
          <FieldLabel
            htmlFor={routingId}
            className="touch-target flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 font-normal"
          >
            <GitBranch
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <FieldContent className="min-w-0 flex-1 gap-0.5">
              <FieldTitle>Route easy calls to a cheaper model</FieldTitle>
              <FieldDescription
                id={routingHintId}
                className="text-xs tabular-nums text-muted-foreground"
              >
                {routingEligible && taskPreset
                  ? `Assumes ${taskPreset.routingEasySharePercent}% of calls are easy`
                  : "Unavailable for this task or quality requirement"}
              </FieldDescription>
            </FieldContent>
          </FieldLabel>
          <Switch
            id={routingId}
            name={`includeRouting-${index}`}
            aria-describedby={routingHintId}
            checked={effectiveRoutingOn}
            disabled={!routingEligible}
            onCheckedChange={(checked) =>
              patchLine({ includeRouting: checked })
            }
            className="shrink-0"
          />
        </Field>
        <FieldHelp label="routing">
          This assumes you can identify easy requests before calling a model.
          Turn routing off to compare single-model plans at your chosen quality
          floor.
        </FieldHelp>
      </div>
    </div>
  );
}
