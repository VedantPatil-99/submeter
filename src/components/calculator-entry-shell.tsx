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
import { ArrowRight, Plus, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  const [descStatus, setDescStatus] = useState<string | null>(null);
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
    fieldRefs.current.get(`${lineId}:${field}`)?.focus();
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
      setDescStatus(null);
      descRef.current?.focus();
      return;
    }

    if ([...description].length > MAX_DESCRIPTION_CHARS) {
      setDescError(
        `Keep the description within ${MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} Unicode characters.`,
      );
      setDescStatus(null);
      descRef.current?.focus();
      return;
    }

    setIntakeBusy(true);
    setDescError(null);
    setDescStatus(null);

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
      setDescStatus(
        `Structured ${extracted.length} ${extracted.length === 1 ? "workload line" : "workload lines"} into the editor. Review any inferred or highlighted fields before clicking Calculate.`,
      );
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
    setDescStatus(
      `Extracted ${extracted.length} ${extracted.length === 1 ? "workload line" : "workload lines"}. Choose below whether to add them or replace your current draft.`,
    );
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
              Both paths feed the same 1–6 line editor. Load a preset or enter
              your actual calls and token counts.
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

        {/* Quick one-click example presets */}
        <div className="mb-6 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Quick-start example presets
              </h3>
              <p className="text-xs text-muted-foreground">
                Load synthetic workloads into the editor and compute live
                savings in one click.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset.id)}
                  className="touch-target inline-flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent"
                >
                  <span className="font-semibold">{preset.name}</span>
                  <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
                    {preset.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Path 1: Plain-English description (region & env gated on server) */}
          <div className="lg:col-span-5">
            {initialDisclosure ? (
              <form
                onSubmit={handleDescriptionSubmit}
                aria-labelledby={descHeadingId}
                noValidate
                className="submeter-card flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-card p-5 sm:p-6"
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
                      Paste your stack, call volume, and prompt shape in plain
                      words.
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
                    Include model family, monthly or daily volume, task, and
                    whether the prompt prefix repeats or jobs can wait 24 hours.
                  </p>

                  <textarea
                    ref={descRef}
                    id={descInputId}
                    name="description"
                    rows={6}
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
                    className="submeter-control min-h-36 w-full resize-y rounded-lg border border-input-border bg-input px-3.5 py-2.5 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/80 sm:text-sm"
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
                    <span>In page memory only</span>
                  </div>

                  {descError ? (
                    <div
                      id={descErrorId}
                      role="alert"
                      className="flex flex-col gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                    >
                      <p>{descError}</p>
                      <button
                        type="button"
                        onClick={focusFirstLine}
                        className="w-fit text-left font-semibold underline underline-offset-4"
                      >
                        Enter details manually instead
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Verbatim tier disclosure from getIntakeDisclosure */}
                <p className="rounded-lg border border-border bg-surface-subtle px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                  {initialDisclosure.text}
                </p>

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
                </div>

                {descStatus ? (
                  <p
                    role="status"
                    className="rounded-lg border border-primary/25 bg-accent px-3.5 py-2.5 text-xs leading-relaxed text-accent-foreground"
                  >
                    {descStatus}
                  </p>
                ) : null}

                {pendingIntakeLines ? (
                  <div className="flex flex-col gap-2.5 rounded-lg border border-note-border bg-note-surface p-3.5 text-xs text-foreground">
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
                  </div>
                ) : null}
              </form>
            ) : (
              <div className="submeter-card flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold tracking-tight text-foreground">
                      Manual entry active
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Automated AI workload parsing is currently disabled or
                      unavailable in your region.
                    </p>
                  </div>
                  <Sparkles
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                  />
                </div>
                <p className="rounded-lg border border-border bg-surface-subtle px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                  The deterministic cost engine, multi-line editor, shareable
                  90-day reports, and email capture work completely without AI.
                  Use the structured editor or load one of the quick-start
                  presets above.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={focusFirstLine}
                  className="touch-target w-fit"
                >
                  Focus manual editor
                </Button>
              </div>
            )}
          </div>

          {/* Path 2: Structured 1-6 line workload editor */}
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
                  Add one to six workload lines for combined pricing and ranked
                  replacements.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 font-mono text-xs font-medium tabular-nums text-foreground">
                  {lines.length} / {MAX_WORKLOAD_LINES} lines
                </span>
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
                  <button
                    type="button"
                    onClick={handleResetRequest}
                    className="touch-target inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <RotateCcw aria-hidden="true" className="size-3.5" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {restoredBanner ? (
              <p
                role="status"
                className="rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs text-muted-foreground"
              >
                Restored your saved browser workload draft. Raw descriptions and
                emails are never saved in browser storage.
              </p>
            ) : null}

            <div className="flex flex-col gap-4">
              {lines.map((line, index) => (
                <CalculatorLineCard
                  key={line.id}
                  line={line}
                  index={index}
                  totalLines={lines.length}
                  errors={errorsById[line.id] ?? {}}
                  onChange={handleLineChange}
                  onRemove={handleRemoveLine}
                  registerRef={registerFieldRef}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="submit"
                  size="lg"
                  className="touch-target w-full sm:w-auto"
                >
                  Calculate
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={lines.length >= MAX_WORKLOAD_LINES}
                  onClick={handleAddLine}
                  className="touch-target w-full sm:w-auto"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  Add workload line
                </Button>
              </div>
              <span className="text-xs text-muted-foreground">
                Instant local preview · publish only when ready
              </span>
            </div>

            {editorStatus ? (
              <p
                role="status"
                className="rounded-lg border border-primary/25 bg-accent px-3.5 py-2.5 text-xs leading-relaxed text-accent-foreground"
              >
                {editorStatus}
              </p>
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
          <div className="submeter-card flex flex-col gap-6 rounded-xl border border-border bg-card p-5 sm:p-8">
            <div className="border-b border-border pb-4">
              <h2
                ref={resultsHeadingRef}
                id="results-heading"
                tabIndex={-1}
                className="text-2xl font-semibold tracking-tight text-foreground outline-none sm:text-3xl"
              >
                Your Submeter savings estimate
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Deterministic list-price calculation across{" "}
                {calculated.validatedLines.length}{" "}
                {calculated.validatedLines.length === 1
                  ? "workload line"
                  : "workload lines"}
                .
              </p>
            </div>

            <ReportResultsView
              view={calculated.view}
              isStale={isStale}
              onRecalculate={() =>
                runCalculationForLines(lines, { focusResults: true })
              }
              onToggleRouting={handleToggleRoutingInResults}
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
