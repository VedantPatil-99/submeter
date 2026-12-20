"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  Calculator,
  ChevronRight,
  Layers3,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { WorkloadToaster, workloadToast } from "@/components/ui/toast";
import { postIntakeRequest, type PublishedReportRef } from "@/lib/api-client";
import {
  DRAFT_STORAGE_KEY,
  EXAMPLE_PRESETS,
  MAX_WORKLOAD_LINES,
  computeDraftFingerprint,
  createBlankEditableLine,
  createClientId,
  editableLineFromValidated,
  editableLinesFromIntake,
  getCatalogSku,
  isBlankEditableLine,
  loadBrowserDraftFromStorage,
  mergeIntakeDraftLines,
  saveBrowserDraftToStorage,
  serializeBrowserDraft,
  validateEditableLines,
  type EditableWorkloadLine,
  type LineErrorField,
  type LineValidationErrors,
  type ValidatedWorkloadLine,
} from "@/lib/calculator-state";
import { calculateWorkload } from "@/lib/cost-engine";
import {
  EXAMPLE_WORKLOAD_DESCRIPTION,
  MAX_DESCRIPTION_CHARS,
} from "@/lib/landing-presets";
import {
  estimateToReportViewData,
  type ReportViewData,
} from "@/lib/report-view";
import { CalculatorLineCard } from "./calculator-line-card";
import { ReportActionsPanel } from "./report-actions-panel";
import { ReportResultsView } from "./report-results-view";

export interface IntakeDisclosureInfo {
  readonly tier: "free" | "paid";
  readonly text: string;
}

interface CalculatedState {
  readonly view: ReportViewData;
  readonly validatedLines: readonly ValidatedWorkloadLine[];
  readonly fingerprint: string;
  readonly publishKey: string;
}

const INITIAL_LINES: EditableWorkloadLine[] = [
  createBlankEditableLine("initial-line-1"),
];

const NOOP_SUBSCRIBE = () => () => {};

function formatRetrySuffix(retryAfter?: number): string {
  if (!retryAfter || retryAfter <= 0) return "";
  if (retryAfter >= 60) {
    const mins = Math.ceil(retryAfter / 60);
    return ` Retry in about ${mins} ${mins === 1 ? "minute" : "minutes"}.`;
  }
  return ` Retry in ${retryAfter}s.`;
}

export function CalculatorEntryShell({
  initialDisclosure = null,
}: {
  readonly initialDisclosure?: IntakeDisclosureInfo | null;
}) {
  const baseId = useId();
  const descHeadingId = `${baseId}-desc-heading`;
  const descInputId = `${baseId}-desc-input`;
  const descHintId = `${baseId}-desc-hint`;
  const descErrorId = `${baseId}-desc-error`;
  const manualHeadingId = `${baseId}-manual-heading`;

  const descRef = useRef<HTMLTextAreaElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const fieldRefs = useRef<Map<string, HTMLElement>>(new Map());
  const isClient = useSyncExternalStore(
    NOOP_SUBSCRIBE,
    () => true,
    () => false,
  );

  // Plain-English intake state (description kept in page memory only)
  const [description, setDescription] = useState("");
  const [descError, setDescError] = useState<string | null>(null);
  const [intakeBusy, setIntakeBusy] = useState(false);
  const [pendingIntakeLines, setPendingIntakeLines] = useState<
    EditableWorkloadLine[] | null
  >(null);

  // Multi-line workload draft (1-6 lines), restored cleanly from browser storage after hydration
  const initialStoredDraft = useMemo(
    () => (isClient ? loadBrowserDraftFromStorage() : null),
    [isClient],
  );
  const [draftLines, setDraftLines] = useState<EditableWorkloadLine[] | null>(
    null,
  );
  const lines = draftLines ?? initialStoredDraft ?? INITIAL_LINES;
  const latestLines = useRef(lines);
  useLayoutEffect(() => {
    latestLines.current = lines;
  }, [lines]);
  const restoredBanner =
    draftLines === null &&
    initialStoredDraft !== null &&
    initialStoredDraft.length > 0 &&
    !initialStoredDraft.every(isBlankEditableLine);

  const [confirmingReset, setConfirmingReset] = useState(false);
  const [errorsById, setErrorsById] = useState<
    Record<string, LineValidationErrors>
  >({});
  const [editorStatus, setEditorStatus] = useState<string | null>(null);

  // Deterministic results & share publication state
  const [calculated, setCalculated] = useState<CalculatedState | null>(null);
  const [isStale, setIsStale] = useState(false);
  const currentPublicationKey = useRef<string | null>(null);
  const [publishedReport, setPublishedReport] = useState<{
    readonly key: string;
    readonly report: PublishedReportRef;
  } | null>(null);

  useEffect(() => {
    if (!isClient) return;
    const handleStorageSync = (event: Event) => {
      if (event instanceof StorageEvent && event.key !== DRAFT_STORAGE_KEY)
        return;
      const latest = loadBrowserDraftFromStorage();
      if (
        latest &&
        serializeBrowserDraft(latest) !==
          serializeBrowserDraft(latestLines.current)
      ) {
        setDraftLines(latest);
        setErrorsById({});
        setConfirmingReset(false);
        setIsStale(true);
      }
    };
    window.addEventListener("storage", handleStorageSync);
    window.addEventListener("submeter-draft-clone", handleStorageSync);
    return () => {
      window.removeEventListener("storage", handleStorageSync);
      window.removeEventListener("submeter-draft-clone", handleStorageSync);
    };
  }, [isClient]);

  useEffect(() => {
    if (!isClient) return;
    saveBrowserDraftToStorage(lines);
  }, [isClient, lines]);

  function registerFieldRef(
    lineId: string,
    field: LineErrorField,
    node: HTMLElement | null,
  ) {
    const key = `${lineId}:${field}`;
    if (node) {
      fieldRefs.current.set(key, node);
    } else {
      fieldRefs.current.delete(key);
    }
  }

  function focusManualField(lineId: string, field: LineErrorField) {
    const control = fieldRefs.current.get(`${lineId}:${field}`);
    const panel = control?.closest<HTMLDetailsElement>(
      "details[data-workload]",
    );
    if (panel) panel.open = true;
    control?.focus();
  }

  function focusFirstLine() {
    const first = lines[0];
    if (first) {
      focusManualField(first.id, "skuId");
    }
  }

  function runCalculationForLines(
    targetLines: readonly EditableWorkloadLine[],
    options: { focusResults?: boolean; statusText?: string } = {},
  ): boolean {
    const check = validateEditableLines(targetLines);
    if (!check.ok) {
      setErrorsById(check.errorsById);
      setEditorStatus(null);
      if (check.firstError) {
        focusManualField(check.firstError.lineId, check.firstError.field);
      }
      return false;
    }

    const estimate = calculateWorkload(check.lines);
    const view = estimateToReportViewData(check.lines, estimate);
    const fingerprint = computeDraftFingerprint(check.lines);
    const publishKey =
      calculated?.fingerprint === fingerprint
        ? calculated.publishKey
        : createClientId();
    currentPublicationKey.current = publishKey;

    setErrorsById({});
    setCalculated({
      view,
      validatedLines: check.lines,
      fingerprint,
      publishKey,
    });
    setIsStale(false);
    if (options.statusText) {
      setEditorStatus(options.statusText);
    } else {
      setEditorStatus(null);
    }

    if (options.focusResults) {
      requestAnimationFrame(() => {
        resultsHeadingRef.current?.focus({ preventScroll: true });
        resultsHeadingRef.current?.scrollIntoView({
          behavior: "auto",
          block: "start",
        });
      });
    }
    return true;
  }

  function markDraftDirty() {
    setConfirmingReset(false);
    if (calculated !== null) {
      setIsStale(true);
    }
  }

  function handleLineChange(nextLine: EditableWorkloadLine) {
    setDraftLines(
      lines.map((item) => (item.id === nextLine.id ? nextLine : item)),
    );
    if (errorsById[nextLine.id]) {
      setErrorsById((prev) => {
        const copy = { ...prev };
        delete copy[nextLine.id];
        return copy;
      });
    }
    setEditorStatus(null);
    markDraftDirty();
  }

  function handleAddLine() {
    if (lines.length >= MAX_WORKLOAD_LINES) return;
    const newLine = createBlankEditableLine();
    setDraftLines([...lines, newLine]);
    setEditorStatus(null);
    markDraftDirty();
    requestAnimationFrame(() => focusManualField(newLine.id, "skuId"));
  }

  function handleRemoveLine(lineId: string) {
    if (lines.length <= 1) return;
    setDraftLines(lines.filter((item) => item.id !== lineId));
    setErrorsById((prev) => {
      const copy = { ...prev };
      delete copy[lineId];
      return copy;
    });
    setEditorStatus(null);
    markDraftDirty();
  }

  function handleApplyPreset(presetId: string) {
    const preset = EXAMPLE_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    const nextLines = preset.lines.map((line) =>
      editableLineFromValidated(line),
    );
    setDraftLines(nextLines);
    setPendingIntakeLines(null);
    setConfirmingReset(false);
    runCalculationForLines(nextLines, {
      focusResults: true,
      statusText: `Loaded preset "${preset.name}" (${nextLines.length} ${nextLines.length === 1 ? "line" : "lines"}) and calculated estimated spend.`,
    });
  }

  function performResetConfirmed() {
    const blank = [createBlankEditableLine()];
    setDraftLines(blank);
    setErrorsById({});
    setPendingIntakeLines(null);
    setConfirmingReset(false);
    setCalculated(null);
    setIsStale(false);
    setPublishedReport(null);
    currentPublicationKey.current = null;
    setEditorStatus("Cleared workload draft back to a blank line.");
  }

  function handleResetRequest() {
    const hasWork =
      lines.length > 1 || (lines[0] && !isBlankEditableLine(lines[0]));
    if (!hasWork) {
      performResetConfirmed();
      return;
    }
    setConfirmingReset(true);
  }

  function handleToggleRoutingInResults(lineIndex: number, enabled: boolean) {
    const target = lines[lineIndex];
    if (!target) return;
    const nextLines = lines.map((item, idx) =>
      idx === lineIndex ? { ...item, includeRouting: enabled } : item,
    );
    setDraftLines(nextLines);
    runCalculationForLines(nextLines, {
      statusText: enabled
        ? `Re-enabled partial routing scenario for Workload ${lineIndex + 1}.`
        : `Switched Workload ${lineIndex + 1} to strict single-model quality floor.`,
    });
  }

  const unicodeDescriptionLength = [...description].length;

  async function handleDescriptionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!initialDisclosure || intakeBusy) return;

    const trimmed = description.trim();
    if (trimmed.length === 0) {
      setDescError("Enter a short description of your LLM workload first.");
      descRef.current?.focus();
      return;
    }

    if ([...description].length > MAX_DESCRIPTION_CHARS) {
      setDescError(
        `Keep the description within ${MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} Unicode characters.`,
      );
      descRef.current?.focus();
      return;
    }

    setIntakeBusy(true);
    setDescError(null);

    const requestKey = createClientId();
    const res = await postIntakeRequest({
      description,
      disclosedTier: initialDisclosure.tier,
      idempotencyKey: requestKey,
    });
    setIntakeBusy(false);

    if (!res.ok) {
      setDescError(`${res.message}${formatRetrySuffix(res.retryAfter)}`);
      return;
    }

    const extracted = editableLinesFromIntake(res.lines);
    const currentLines = latestLines.current;
    const hasOnlyBlankLine =
      currentLines.length === 1 &&
      currentLines[0] !== undefined &&
      isBlankEditableLine(currentLines[0]);

    if (hasOnlyBlankLine) {
      setDraftLines(extracted);
      setErrorsById({});
      setPendingIntakeLines(null);
      if (calculated !== null) setIsStale(true);
      workloadToast.add({
        id: "intake",
        title: `${extracted.length} ${extracted.length === 1 ? "workload" : "workloads"} added to draft`,
        description: "Review inferred fields in the editor before calculating.",
      });
      const firstLine = extracted[0];
      if (firstLine) {
        const firstReview = firstLine.needsReview[0] ?? "skuId";
        requestAnimationFrame(() =>
          focusManualField(firstLine.id, firstReview),
        );
      }
      return;
    }

    setPendingIntakeLines(extracted);
    workloadToast.add({
      id: "intake",
      title: `${extracted.length} ${extracted.length === 1 ? "workload" : "workloads"} ready to review`,
      description: "Choose whether to add them or replace your current draft.",
    });
  }

  function applyPendingIntake(mode: "add" | "replace") {
    if (!pendingIntakeLines) return;
    const merged = mergeIntakeDraftLines(lines, pendingIntakeLines, mode);
    setDraftLines(merged.lines);
    setPendingIntakeLines(null);
    setErrorsById({});
    markDraftDirty();
    if (mode === "add") {
      setEditorStatus(
        merged.droppedCount > 0
          ? `Added ${merged.addedCount} line(s); skipped ${merged.droppedCount} because the editor supports up to 6 lines.`
          : `Added ${merged.addedCount} extracted workload line(s). Review highlighted fields before calculating.`,
      );
    } else {
      setEditorStatus(
        `Replaced draft with ${merged.addedCount} extracted workload line(s). Review highlighted fields before calculating.`,
      );
    }
  }

  function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runCalculationForLines(lines, { focusResults: true });
  }

  const activePublishedForCalculation =
    calculated &&
    publishedReport &&
    publishedReport.key === calculated.publishKey
      ? publishedReport.report
      : null;

  return (
    <div className="flex flex-col">
      <WorkloadToaster />
      <section
        id="calculator"
        tabIndex={-1}
        aria-labelledby="calculator-section-heading"
        className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2
              id="calculator-section-heading"
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              Workload calculator
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Use your API volumes or start from an example.
            </p>
          </div>
          <Button
            variant="outline"
            render={<a href="#sample-report" />}
            nativeButton={false}
            className="touch-target h-auto w-fit rounded-full border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary"
          >
            View sample report
            <ArrowRight
              aria-hidden="true"
              data-icon="inline-end"
              className="text-primary"
            />
          </Button>
        </div>

        {/* Quick one-click example presets */}
        <div className="mb-4 border-y border-border px-1 py-2.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Example workloads
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleApplyPreset(preset.id)}
                  className="touch-target h-auto rounded-full border-border bg-card px-3 py-1.5 text-left text-xs font-semibold text-foreground hover:border-primary/50 hover:bg-accent"
                >
                  {preset.name}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid min-w-0 gap-4">
          {initialDisclosure ? (
            <details className="submeter-disclosure rounded-xl border border-border bg-card">
              <summary className="touch-target flex min-w-0 items-center gap-3 rounded-xl px-4 py-3 hover:bg-surface-subtle sm:px-5">
                <Sparkles
                  aria-hidden="true"
                  className="size-4 shrink-0 text-primary"
                />
                <span className="min-w-0 flex-1">
                  <span
                    id={descHeadingId}
                    className="block text-sm font-semibold"
                  >
                    Describe your workload
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Use AI to turn a description into editable fields.
                  </span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="submeter-chevron size-4 shrink-0 text-muted-foreground"
                />
              </summary>
              <form
                onSubmit={handleDescriptionSubmit}
                aria-labelledby={descHeadingId}
                noValidate
                className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4 border-t border-border p-4 sm:p-5"
              >
                <Field
                  data-invalid={descError ? true : undefined}
                  className="gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <FieldLabel
                      htmlFor={descInputId}
                      className="text-sm font-medium text-foreground"
                    >
                      Workload summary
                    </FieldLabel>
                    <Button
                      type="button"
                      variant="link"
                      size="xs"
                      onClick={() => {
                        setDescription(EXAMPLE_WORKLOAD_DESCRIPTION);
                        setDescError(null);
                      }}
                      className="touch-target h-auto px-0 text-xs font-medium text-primary underline underline-offset-4 hover:text-accent-foreground"
                    >
                      Insert example
                    </Button>
                  </div>

                  <FieldDescription
                    id={descHintId}
                    className="text-xs leading-relaxed text-muted-foreground"
                  >
                    Include models, call volume, task, and any caching or batch
                    assumptions.
                  </FieldDescription>

                  <Textarea
                    ref={descRef}
                    id={descInputId}
                    name="description"
                    rows={4}
                    value={description}
                    onChange={(event) => {
                      setDescription(event.target.value);
                      if (
                        descError &&
                        event.target.value.trim().length > 0 &&
                        [...event.target.value].length <= MAX_DESCRIPTION_CHARS
                      ) {
                        setDescError(null);
                      }
                    }}
                    aria-describedby={
                      descError ? `${descHintId} ${descErrorId}` : descHintId
                    }
                    aria-invalid={descError ? "true" : undefined}
                    placeholder="Example: We run a support bot on GPT-6.1 Terra (~40k chats/month, long system prompt) and a nightly ticket tagger at 200k calls/month."
                    className="min-h-28 resize-y leading-relaxed"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span
                      className={`tabular-nums ${
                        unicodeDescriptionLength > MAX_DESCRIPTION_CHARS
                          ? "font-semibold text-destructive"
                          : ""
                      }`}
                    >
                      {unicodeDescriptionLength.toLocaleString("en-US")} /{" "}
                      {MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters
                    </span>
                  </div>

                  {descError ? (
                    <Alert
                      id={descErrorId}
                      variant="destructive"
                      className="flex flex-col gap-2 border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium"
                    >
                      <AlertDescription className="flex flex-col gap-2 text-xs text-destructive [&_p:not(:last-child)]:mb-0">
                        <p>{descError}</p>
                        <Button
                          type="button"
                          variant="link"
                          size="xs"
                          onClick={focusFirstLine}
                          className="h-auto w-fit px-0 text-left text-xs font-semibold text-destructive underline underline-offset-4"
                        >
                          Enter details manually instead
                        </Button>
                      </AlertDescription>
                    </Alert>
                  ) : null}
                </Field>

                {/* Verbatim tier disclosure from getIntakeDisclosure */}
                <Alert
                  role="note"
                  className="border-transparent bg-note-surface p-3 text-xs leading-relaxed text-foreground"
                >
                  <ShieldCheck
                    aria-hidden="true"
                    className="text-note-foreground"
                  />
                  <AlertTitle className="text-xs font-semibold">
                    Before sending to Gemini
                  </AlertTitle>
                  <AlertDescription className="text-xs leading-relaxed text-foreground">
                    {initialDisclosure.text}
                  </AlertDescription>
                </Alert>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="submit"
                    size="lg"
                    disabled={intakeBusy}
                    className="touch-target w-full sm:w-auto"
                  >
                    {intakeBusy
                      ? "Extracting lines…"
                      : "Draft from description"}
                  </Button>
                  <Button
                    type="button"
                    variant="link"
                    onClick={focusFirstLine}
                    className="touch-target h-auto px-0 text-sm font-medium text-primary underline underline-offset-4"
                  >
                    Enter details manually
                  </Button>
                </div>

                {pendingIntakeLines ? (
                  <Alert
                    role="status"
                    className="flex flex-col gap-2.5 border-note-border bg-note-surface p-3.5 text-xs text-foreground"
                  >
                    <AlertDescription className="flex flex-col gap-2.5 text-xs text-foreground [&_p:not(:last-child)]:mb-0">
                      <p className="font-semibold">
                        Your manual draft already has entries. Apply{" "}
                        {pendingIntakeLines.length} extracted{" "}
                        {pendingIntakeLines.length === 1 ? "line" : "lines"}?
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={lines.length >= MAX_WORKLOAD_LINES}
                          onClick={() => applyPendingIntake("add")}
                          className="touch-target"
                        >
                          Add extracted lines
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => applyPendingIntake("replace")}
                          className="touch-target"
                        >
                          Replace draft
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setPendingIntakeLines(null)}
                          className="touch-target"
                        >
                          Dismiss
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                ) : null}
              </form>
            </details>
          ) : (
            <p className="flex flex-wrap items-center gap-x-2 px-1 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                Manual entry active
              </span>
              <span>
                AI intake is currently unavailable. You can still calculate and
                share reports.
              </span>
            </p>
          )}

          {/* Path 2: Structured 1-6 line workload editor */}
          <form
            onSubmit={handleManualSubmit}
            aria-labelledby={manualHeadingId}
            noValidate
            className="min-w-0 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div>
                <h3
                  id={manualHeadingId}
                  className="text-lg font-semibold tracking-tight text-foreground"
                >
                  Enter details manually
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="h-auto rounded-full bg-surface-subtle px-3 py-1 font-mono text-xs font-medium tabular-nums text-foreground"
                >
                  {lines.length} / {MAX_WORKLOAD_LINES} lines
                </Badge>
                {confirmingReset ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={performResetConfirmed}
                      className="touch-target"
                    >
                      Confirm reset
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmingReset(false)}
                      className="touch-target"
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetRequest}
                    className="touch-target h-auto rounded-full border-border bg-card px-3 py-1 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <RotateCcw
                      aria-hidden="true"
                      data-icon="inline-start"
                      className="size-3.5"
                    />
                    Reset
                  </Button>
                )}
              </div>
            </div>

            {restoredBanner ? (
              <Alert
                role="status"
                className="border-border bg-surface-subtle px-3.5 py-2 text-xs text-muted-foreground"
              >
                <AlertDescription className="text-xs text-muted-foreground">
                  Browser draft restored.
                </AlertDescription>
              </Alert>
            ) : null}

            <Card className="gap-0 divide-y divide-border border border-border py-0 shadow-none ring-0">
              {lines.map((line, index) => {
                const model = getCatalogSku(line.skuId);
                const errors = errorsById[line.id] ?? {};
                return (
                  <details
                    key={line.id}
                    name={`${baseId}-workloads`}
                    open={index === 0}
                    data-workload
                    className="submeter-disclosure group"
                  >
                    <summary className="touch-target flex min-w-0 items-center gap-2.5 px-4 py-3 hover:bg-surface-subtle sm:px-5">
                      <Layers3
                        aria-hidden="true"
                        className="size-4 shrink-0 text-primary"
                      />
                      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5">
                        <span className="text-sm font-semibold tabular-nums">
                          Workload {index + 1}
                        </span>
                        <span className="wrap-anywhere text-xs text-muted-foreground">
                          {model
                            ? `${model.label} · ${model.billingHost}`
                            : "Select a current model"}
                        </span>
                      </span>
                      {Object.keys(errors).length > 0 ? (
                        <span className="text-xs font-medium text-destructive">
                          Check fields
                        </span>
                      ) : null}
                      <ChevronRight
                        aria-hidden="true"
                        className="submeter-chevron size-4 shrink-0 text-muted-foreground"
                      />
                    </summary>
                    <CalculatorLineCard
                      line={line}
                      index={index}
                      totalLines={lines.length}
                      errors={errors}
                      onChange={handleLineChange}
                      onRemove={handleRemoveLine}
                      registerRef={registerFieldRef}
                    />
                  </details>
                );
              })}
            </Card>

            <div className="soft-divider flex flex-wrap items-center justify-between gap-3 px-1 pt-3">
              <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:w-auto sm:grid-cols-[auto_auto] sm:gap-3">
                <Button
                  type="submit"
                  size="lg"
                  className="touch-target min-h-11 min-w-0 whitespace-normal sm:w-auto"
                >
                  <Calculator aria-hidden="true" data-icon="inline-start" />
                  Calculate
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={lines.length >= MAX_WORKLOAD_LINES}
                  onClick={handleAddLine}
                  aria-label="Add workload line"
                  className="touch-target min-h-11 min-w-0 whitespace-normal sm:w-auto"
                >
                  <Plus aria-hidden="true" data-icon="inline-start" />
                  <span>
                    Add workload<span className="hidden sm:inline"> line</span>
                  </span>
                </Button>
              </div>
              <span className="text-xs text-muted-foreground">
                Instant local preview · publish only when ready
              </span>
            </div>

            {editorStatus ? (
              <Alert
                role="status"
                className="border-primary/25 bg-accent px-3.5 py-2.5 text-xs leading-relaxed text-accent-foreground"
              >
                <AlertDescription className="text-xs leading-relaxed text-accent-foreground">
                  {editorStatus}
                </AlertDescription>
              </Alert>
            ) : null}
          </form>
        </div>
      </section>

      {/* Deterministic Results + Share/Lead Panels */}
      {calculated ? (
        <section
          id="results"
          aria-labelledby="results-heading"
          className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
        >
          <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2
                ref={resultsHeadingRef}
                id="results-heading"
                tabIndex={-1}
                className="display-ink text-2xl font-semibold tracking-tight sm:text-4xl"
              >
                Your Submeter savings estimate
              </h2>
              <p className="mt-1 text-sm tabular-nums text-muted-foreground">
                List-price preview · {calculated.validatedLines.length}{" "}
                {calculated.validatedLines.length === 1
                  ? "workload"
                  : "workloads"}
              </p>
            </div>
            <p className="max-w-[60ch] text-sm text-muted-foreground">
              See the savings first, then check which changes produced them and
              what to try on each workload.
            </p>

            <ReportResultsView
              view={calculated.view}
              isStale={isStale}
              onRecalculate={() =>
                runCalculationForLines(lines, { focusResults: true })
              }
              onToggleRouting={handleToggleRoutingInResults}
              actions={
                <Button
                  render={<a href="#report-actions" />}
                  nativeButton={false}
                  className="touch-target w-fit px-3 py-2 text-sm font-semibold"
                >
                  {calculated.view.estimate.cta === "meterline-call"
                    ? "Meterline walkthrough"
                    : calculated.view.estimate.cta === "price-drop"
                      ? "Join price-drop waitlist"
                      : "Share or email report"}
                  <ArrowRight aria-hidden="true" data-icon="inline-end" />
                </Button>
              }
            />

            <ReportActionsPanel
              lines={calculated.validatedLines}
              estimate={calculated.view.estimate}
              publishKey={calculated.publishKey}
              publishedReport={activePublishedForCalculation}
              isStale={isStale}
              onPublished={(report, key) => {
                if (currentPublicationKey.current === key)
                  setPublishedReport({ report, key });
              }}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
