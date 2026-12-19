import { CATALOG_VERSION, MODEL_CATALOG, type ModelSku } from "../data/models";
import {
  QUALITY_FLOOR,
  TASKS,
  type QualityRequirement,
  type TaskType,
} from "../data/tiers";
import { COST_ENGINE_VERSION } from "./cost-engine";
import {
  WORKLOAD_SCHEMA_VERSION,
  workloadLineSchema,
  workloadSchema,
} from "./workload-schema";

export const MAX_WORKLOAD_LINES = 6;
export const DRAFT_STORAGE_KEY = "submeter:draft:v1";

export const INFERRED_FIELDS = [
  "skuId",
  "requests",
  "avgInputTokens",
  "avgOutputTokens",
  "task",
  "quality",
  "repeatedPrefixPercent",
  "batchablePercent",
] as const;

export type InferredField = (typeof INFERRED_FIELDS)[number];
export type TokenField = "inputTokens" | "outputTokens";

export type ReviewField =
  | "skuId"
  | "requestsPerMonth"
  | "inputTokens"
  | "outputTokens"
  | "task"
  | "quality";

export interface EditableWorkloadLine {
  readonly id: string;
  readonly skuId: string;
  readonly requestsPerMonth: string;
  readonly inputTokens: string;
  readonly outputTokens: string;
  readonly task: TaskType | "";
  readonly quality: QualityRequirement | "";
  readonly repeatedPrefixPercent: number;
  readonly batchablePercent: number;
  readonly includeRouting: boolean;
  readonly inferred: readonly InferredField[];
  readonly needsReview: readonly ReviewField[];
  readonly estimatedTokens: readonly TokenField[];
}

export interface LineValidationErrors {
  skuId?: string;
  requestsPerMonth?: string;
  inputTokens?: string;
  outputTokens?: string;
  task?: string;
  quality?: string;
}

export type LineErrorField = keyof LineValidationErrors;

export interface ValidatedWorkloadLine {
  readonly skuId: string;
  readonly requestsPerMonth: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly task: TaskType;
  readonly quality: QualityRequirement;
  readonly repeatedPrefixPercent: number;
  readonly batchablePercent: number;
  readonly includeRouting: boolean;
}

export interface IntakeApiLine {
  readonly skuId: string | null;
  readonly requestsPerMonth: number | null;
  readonly avgInputTokens: number | null;
  readonly avgOutputTokens: number | null;
  readonly task: TaskType | null;
  readonly quality: QualityRequirement | null;
  readonly repeatedPrefixPercent: number | null;
  readonly batchablePercent: number | null;
  readonly inferred: readonly InferredField[];
}

export interface ExamplePreset {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
  readonly badge: string;
  readonly lines: readonly ValidatedWorkloadLine[];
}

export const SUPPORT_TRIAGE_PRESET = {
  id: "support-triage",
  name: "Support + Triage Mix",
  badge: "Routing + Batch + Cache",
  summary:
    "40k GPT-6.1 Terra support chats plus 200k Gemini 4 Carbon nightly ticket classifications.",
  lines: [
    {
      skuId: "gpt-6.1-terra",
      requestsPerMonth: 40_000,
      inputTokens: 2_400,
      outputTokens: 350,
      task: "chat",
      quality: "good_enough",
      repeatedPrefixPercent: 50,
      batchablePercent: 0,
      includeRouting: true,
    },
    {
      skuId: "gemini-4-carbon",
      requestsPerMonth: 200_000,
      inputTokens: 800,
      outputTokens: 80,
      task: "classification",
      quality: "frontier",
      repeatedPrefixPercent: 0,
      batchablePercent: 80,
      includeRouting: true,
    },
  ],
} satisfies ExamplePreset;

export const EXAMPLE_PRESETS: readonly ExamplePreset[] = [
  SUPPORT_TRIAGE_PRESET,
  {
    id: "high-spend-agentic",
    name: "High-Spend Agentic Copilot",
    badge: ">$1,000/mo savings",
    summary:
      "250k GPT-6.3 Astra multi-step workflow calls with a 60% shared system prefix.",
    lines: [
      {
        skuId: "gpt-6.3-astra",
        requestsPerMonth: 250_000,
        inputTokens: 6_000,
        outputTokens: 800,
        task: "agentic",
        quality: "good_enough",
        repeatedPrefixPercent: 60,
        batchablePercent: 20,
        includeRouting: true,
      },
    ],
  },
  {
    id: "lean-incumbent",
    name: "Lean Economy Classifier",
    badge: "$0.00 baseline check",
    summary:
      "500k Ministral 3 3B on-demand classifications already at the lowest rated rate.",
    lines: [
      {
        skuId: "ministral-3b-2512",
        requestsPerMonth: 500_000,
        inputTokens: 400,
        outputTokens: 100,
        task: "classification",
        quality: "cheapest",
        repeatedPrefixPercent: 0,
        batchablePercent: 0,
        includeRouting: true,
      },
    ],
  },
];

let fallbackCounter = 0;

export function createClientId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  fallbackCounter += 1;
  return `line-${fallbackCounter}-${Date.now().toString(36)}`;
}

export function createBlankEditableLine(
  id: string = createClientId(),
): EditableWorkloadLine {
  return {
    id,
    skuId: "",
    requestsPerMonth: "",
    inputTokens: "",
    outputTokens: "",
    task: "chat",
    quality: "good_enough",
    repeatedPrefixPercent: 0,
    batchablePercent: 0,
    includeRouting: true,
    inferred: [],
    needsReview: [],
    estimatedTokens: [],
  };
}

export function isBlankEditableLine(line: EditableWorkloadLine): boolean {
  return (
    line.skuId === "" &&
    line.requestsPerMonth.trim() === "" &&
    line.inputTokens.trim() === "" &&
    line.outputTokens.trim() === "" &&
    line.task === "chat" &&
    line.quality === "good_enough" &&
    line.repeatedPrefixPercent === 0 &&
    line.batchablePercent === 0 &&
    line.includeRouting === true &&
    line.inferred.length === 0 &&
    line.needsReview.length === 0
  );
}

export function editableLineFromValidated(
  line: ValidatedWorkloadLine,
  id: string = createClientId(),
): EditableWorkloadLine {
  return {
    id,
    skuId: line.skuId,
    requestsPerMonth: String(line.requestsPerMonth),
    inputTokens: String(line.inputTokens),
    outputTokens: String(line.outputTokens),
    task: line.task,
    quality: line.quality,
    repeatedPrefixPercent: line.repeatedPrefixPercent,
    batchablePercent: line.batchablePercent,
    includeRouting: line.includeRouting,
    inferred: [],
    needsReview: [],
    estimatedTokens: [],
  };
}

export function editableLinesFromIntake(
  intakeLines: readonly IntakeApiLine[],
): EditableWorkloadLine[] {
  return intakeLines.slice(0, MAX_WORKLOAD_LINES).map((line) => {
    const needsReview: ReviewField[] = [];
    if (line.skuId === null) needsReview.push("skuId");
    if (line.requestsPerMonth === null) needsReview.push("requestsPerMonth");
    if (line.avgInputTokens === null) needsReview.push("inputTokens");
    if (line.avgOutputTokens === null) needsReview.push("outputTokens");
    if (line.task === null) needsReview.push("task");
    if (line.quality === null) needsReview.push("quality");

    return {
      id: createClientId(),
      skuId: line.skuId ?? "",
      requestsPerMonth:
        line.requestsPerMonth !== null ? String(line.requestsPerMonth) : "",
      inputTokens:
        line.avgInputTokens !== null ? String(line.avgInputTokens) : "",
      outputTokens:
        line.avgOutputTokens !== null ? String(line.avgOutputTokens) : "",
      task: line.task ?? "",
      quality: line.quality ?? "",
      repeatedPrefixPercent: line.repeatedPrefixPercent ?? 0,
      batchablePercent: line.batchablePercent ?? 0,
      includeRouting: true,
      inferred: line.inferred,
      needsReview,
      estimatedTokens: [],
    };
  });
}

export function mergeIntakeDraftLines(
  existing: readonly EditableWorkloadLine[],
  incoming: readonly EditableWorkloadLine[],
  mode: "replace" | "add",
): {
  lines: EditableWorkloadLine[];
  addedCount: number;
  droppedCount: number;
} {
  if (mode === "replace") {
    const next = incoming.slice(0, MAX_WORKLOAD_LINES);
    return {
      lines: next.length > 0 ? next : [createBlankEditableLine()],
      addedCount: next.length,
      droppedCount: Math.max(0, incoming.length - MAX_WORKLOAD_LINES),
    };
  }

  const remainingSlots = Math.max(0, MAX_WORKLOAD_LINES - existing.length);
  const appended = incoming.slice(0, remainingSlots);
  return {
    lines: [...existing, ...appended],
    addedCount: appended.length,
    droppedCount: Math.max(0, incoming.length - remainingSlots),
  };
}

export function clearFieldMarkers(
  line: EditableWorkloadLine,
  reviewField: ReviewField | null,
  inferredField: InferredField | null,
): EditableWorkloadLine {
  return {
    ...line,
    needsReview:
      reviewField === null
        ? line.needsReview
        : line.needsReview.filter((field) => field !== reviewField),
    inferred:
      inferredField === null
        ? line.inferred
        : line.inferred.filter((field) => field !== inferredField),
  };
}

export function parseWholeNumberInput(raw: string): number | null {
  const normalized = raw.trim().replaceAll(",", "").replaceAll("_", "");
  if (!/^\d+$/.test(normalized)) {
    return null;
  }
  const value = Number(normalized);
  if (!Number.isSafeInteger(value)) {
    return null;
  }
  return value;
}

export function clampPercentageValue(raw: string): number {
  const parsed = parseWholeNumberInput(raw);
  if (parsed === null) {
    return 0;
  }
  return Math.min(100, Math.max(0, parsed));
}

export function getCatalogSku(skuId: string): ModelSku | undefined {
  return (MODEL_CATALOG as readonly ModelSku[]).find((m) => m.id === skuId);
}

export function validateEditableLines(lines: readonly EditableWorkloadLine[]):
  | { ok: true; lines: ValidatedWorkloadLine[] }
  | {
      ok: false;
      errorsById: Record<string, LineValidationErrors>;
      firstError: { lineId: string; field: LineErrorField } | null;
    } {
  const errorsById: Record<string, LineValidationErrors> = {};
  const validated: ValidatedWorkloadLine[] = [];
  let firstError: { lineId: string; field: LineErrorField } | null = null;

  const setErr = (
    lineId: string,
    field: LineErrorField,
    message: string,
    target: LineValidationErrors,
  ) => {
    target[field] = message;
    if (!firstError) {
      firstError = { lineId, field };
    }
  };

  for (const line of lines.slice(0, MAX_WORKLOAD_LINES)) {
    const errors: LineValidationErrors = {};
    const sku = line.skuId ? getCatalogSku(line.skuId) : undefined;

    if (!sku) {
      setErr(
        line.id,
        "skuId",
        "Select your current model to run the comparison.",
        errors,
      );
    }

    const parsedRequests = parseWholeNumberInput(line.requestsPerMonth);
    if (
      parsedRequests === null ||
      parsedRequests < 1 ||
      parsedRequests > 1_000_000_000
    ) {
      setErr(
        line.id,
        "requestsPerMonth",
        "Enter a whole number of calls from 1 to 1,000,000,000.",
        errors,
      );
    }

    if (!line.task || !Object.hasOwn(TASKS, line.task)) {
      setErr(line.id, "task", "Confirm a task category.", errors);
    }

    if (!line.quality || !Object.hasOwn(QUALITY_FLOOR, line.quality)) {
      setErr(line.id, "quality", "Confirm a quality requirement.", errors);
    }

    const parsedInput = parseWholeNumberInput(line.inputTokens);
    if (parsedInput === null) {
      setErr(
        line.id,
        "inputTokens",
        "Enter a whole number of input tokens (0 or higher).",
        errors,
      );
    } else if (
      sku?.limits.input !== undefined &&
      parsedInput > sku.limits.input
    ) {
      setErr(
        line.id,
        "inputTokens",
        `${sku.label} allows up to ${sku.limits.input.toLocaleString("en-US")} input tokens per call.`,
        errors,
      );
    }

    const parsedOutput = parseWholeNumberInput(line.outputTokens);
    if (parsedOutput === null) {
      setErr(
        line.id,
        "outputTokens",
        "Enter a whole number of output tokens (0 or higher).",
        errors,
      );
    } else if (
      sku?.limits.output !== undefined &&
      parsedOutput > sku.limits.output
    ) {
      setErr(
        line.id,
        "outputTokens",
        `${sku.label} allows up to ${sku.limits.output.toLocaleString("en-US")} output tokens per call.`,
        errors,
      );
    }

    if (
      parsedInput !== null &&
      parsedOutput !== null &&
      parsedInput + parsedOutput === 0
    ) {
      setErr(
        line.id,
        "outputTokens",
        "Input plus output tokens must be greater than zero.",
        errors,
      );
    } else if (
      sku?.limits.context !== undefined &&
      parsedInput !== null &&
      parsedOutput !== null &&
      parsedInput + parsedOutput > sku.limits.context
    ) {
      setErr(
        line.id,
        "inputTokens",
        `Combined tokens (${(parsedInput + parsedOutput).toLocaleString("en-US")}) exceed ${sku.label}'s ${sku.limits.context.toLocaleString("en-US")}-token context window.`,
        errors,
      );
    }

    if (Object.keys(errors).length > 0) {
      errorsById[line.id] = errors;
      continue;
    }

    const candidate = workloadLineSchema.safeParse({
      skuId: line.skuId,
      requestsPerMonth: parsedRequests,
      inputTokens: parsedInput,
      outputTokens: parsedOutput,
      task: line.task,
      quality: line.quality,
      repeatedPrefixPercent: line.repeatedPrefixPercent,
      batchablePercent: line.batchablePercent,
      includeRouting: line.includeRouting,
    });

    if (!candidate.success) {
      setErr(
        line.id,
        "inputTokens",
        "Check that all numeric fields fit catalog limits.",
        errors,
      );
      errorsById[line.id] = errors;
      continue;
    }

    validated.push(candidate.data);
  }

  if (firstError !== null || validated.length === 0) {
    return { ok: false, errorsById, firstError };
  }

  const parsedList = workloadSchema.safeParse(validated);
  if (!parsedList.success) {
    return { ok: false, errorsById, firstError: null };
  }

  return { ok: true, lines: parsedList.data };
}

export function createPublishPayload(lines: readonly ValidatedWorkloadLine[]) {
  return {
    schemaVersion: WORKLOAD_SCHEMA_VERSION,
    engineVersion: COST_ENGINE_VERSION,
    catalogVersion: CATALOG_VERSION,
    lines: lines.map((line) => ({
      skuId: line.skuId,
      requestsPerMonth: line.requestsPerMonth,
      inputTokens: line.inputTokens,
      outputTokens: line.outputTokens,
      task: line.task,
      quality: line.quality,
      repeatedPrefixPercent: line.repeatedPrefixPercent,
      batchablePercent: line.batchablePercent,
      includeRouting: line.includeRouting,
    })),
  };
}

export function computeDraftFingerprint(
  lines: readonly ValidatedWorkloadLine[],
): string {
  return JSON.stringify(createPublishPayload(lines));
}

interface StoredBrowserDraft {
  readonly v: 1;
  readonly lines: readonly {
    skuId: string;
    requestsPerMonth: string;
    inputTokens: string;
    outputTokens: string;
    task: TaskType | "";
    quality: QualityRequirement | "";
    repeatedPrefixPercent: number;
    batchablePercent: number;
    includeRouting: boolean;
    inferred: readonly InferredField[];
    needsReview: readonly ReviewField[];
    estimatedTokens: readonly TokenField[];
  }[];
}

function isValidTaskOrEmpty(value: unknown): value is TaskType | "" {
  return (
    value === "" || (typeof value === "string" && Object.hasOwn(TASKS, value))
  );
}

function isValidQualityOrEmpty(
  value: unknown,
): value is QualityRequirement | "" {
  return (
    value === "" ||
    (typeof value === "string" && Object.hasOwn(QUALITY_FLOOR, value))
  );
}

export function serializeBrowserDraft(
  lines: readonly EditableWorkloadLine[],
): string {
  const payload: StoredBrowserDraft = {
    v: 1,
    lines: lines.slice(0, MAX_WORKLOAD_LINES).map((line) => ({
      skuId: line.skuId,
      requestsPerMonth: line.requestsPerMonth,
      inputTokens: line.inputTokens,
      outputTokens: line.outputTokens,
      task: line.task,
      quality: line.quality,
      repeatedPrefixPercent: line.repeatedPrefixPercent,
      batchablePercent: line.batchablePercent,
      includeRouting: line.includeRouting,
      inferred: line.inferred,
      needsReview: line.needsReview,
      estimatedTokens: line.estimatedTokens,
    })),
  };
  return JSON.stringify(payload);
}

export function parseBrowserDraft(raw: string): EditableWorkloadLine[] | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("v" in parsed) ||
      parsed.v !== 1 ||
      !("lines" in parsed) ||
      !Array.isArray(parsed.lines) ||
      parsed.lines.length === 0
    ) {
      return null;
    }

    const validInferred = new Set<string>(INFERRED_FIELDS);
    const validReview = new Set<string>([
      "skuId",
      "requestsPerMonth",
      "inputTokens",
      "outputTokens",
      "task",
      "quality",
    ]);

    const restored: EditableWorkloadLine[] = [];
    for (const item of parsed.lines.slice(0, MAX_WORKLOAD_LINES)) {
      if (typeof item !== "object" || item === null) return null;
      const entry = item as Record<string, unknown>;
      if (
        typeof entry.skuId !== "string" ||
        typeof entry.requestsPerMonth !== "string" ||
        typeof entry.inputTokens !== "string" ||
        typeof entry.outputTokens !== "string" ||
        !isValidTaskOrEmpty(entry.task) ||
        !isValidQualityOrEmpty(entry.quality) ||
        typeof entry.repeatedPrefixPercent !== "number" ||
        typeof entry.batchablePercent !== "number" ||
        typeof entry.includeRouting !== "boolean"
      ) {
        return null;
      }

      const inferred = Array.isArray(entry.inferred)
        ? entry.inferred.filter(
            (field): field is InferredField =>
              typeof field === "string" && validInferred.has(field),
          )
        : [];

      const needsReview = Array.isArray(entry.needsReview)
        ? entry.needsReview.filter(
            (field): field is ReviewField =>
              typeof field === "string" && validReview.has(field),
          )
        : [];

      // Earlier v1 drafts marked both token fields together.
      const estimatedTokens: TokenField[] = Array.isArray(entry.estimatedTokens)
        ? entry.estimatedTokens.filter(
            (field): field is TokenField =>
              field === "inputTokens" || field === "outputTokens",
          )
        : typeof entry.tokensEstimatedForTask === "string" &&
            Object.hasOwn(TASKS, entry.tokensEstimatedForTask)
          ? ["inputTokens", "outputTokens"]
          : [];

      restored.push({
        id: createClientId(),
        skuId: entry.skuId,
        requestsPerMonth: entry.requestsPerMonth,
        inputTokens: entry.inputTokens,
        outputTokens: entry.outputTokens,
        task: entry.task,
        quality: entry.quality,
        repeatedPrefixPercent: Math.min(
          100,
          Math.max(0, Math.round(entry.repeatedPrefixPercent)),
        ),
        batchablePercent: Math.min(
          100,
          Math.max(0, Math.round(entry.batchablePercent)),
        ),
        includeRouting: entry.includeRouting,
        inferred,
        needsReview,
        estimatedTokens,
      });
    }

    return restored.length > 0 ? restored : null;
  } catch {
    return null;
  }
}

export function loadBrowserDraftFromStorage(
  storage?: Pick<Storage, "getItem">,
): EditableWorkloadLine[] | null {
  try {
    const target =
      storage ??
      (typeof window === "undefined" ? undefined : window.localStorage);
    const raw = target?.getItem(DRAFT_STORAGE_KEY);
    return raw ? parseBrowserDraft(raw) : null;
  } catch {
    return null;
  }
}

export function saveBrowserDraftToStorage(
  lines: readonly EditableWorkloadLine[],
  storage?: Pick<Storage, "setItem">,
): boolean {
  try {
    const target =
      storage ??
      (typeof window === "undefined" ? undefined : window.localStorage);
    if (!target) return false;
    target.setItem(DRAFT_STORAGE_KEY, serializeBrowserDraft(lines));
    return true;
  } catch {
    return false;
  }
}

export function saveClonedWorkloadDraft(
  lines: readonly ValidatedWorkloadLine[],
  storage?: Pick<Storage, "setItem">,
): boolean {
  const editable = lines
    .slice(0, MAX_WORKLOAD_LINES)
    .map((line) => editableLineFromValidated(line));
  return saveBrowserDraftToStorage(editable, storage);
}
