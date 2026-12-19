import { expect, test } from "vitest";
import { calculateWorkload } from "./cost-engine";

test("the support and triage example produces the advertised routing, batch, and cache savings", () => {
  const support = EXAMPLE_PRESETS.find(({ id }) => id === "support-triage");
  if (!support) throw new Error("Missing support preset");

  expect(calculateWorkload(support.lines).contributions).toEqual({
    replacement: "0",
    routing: "471.2",
    batch: "195.52",
    cache: "34.08",
  });
});
import {
  DRAFT_STORAGE_KEY,
  EXAMPLE_PRESETS,
  clearFieldMarkers,
  computeDraftFingerprint,
  createBlankEditableLine,
  editableLineFromValidated,
  editableLinesFromIntake,
  loadBrowserDraftFromStorage,
  mergeIntakeDraftLines,
  parseBrowserDraft,
  saveBrowserDraftToStorage,
  saveClonedWorkloadDraft,
  validateEditableLines,
} from "./calculator-state";

test("all example presets pass validation and yield distinct engine outcomes", () => {
  const [supportPreset, highSpendPreset, leanPreset] = EXAMPLE_PRESETS;
  expect(supportPreset && highSpendPreset && leanPreset).toBeTruthy();
  if (!supportPreset || !highSpendPreset || !leanPreset) return;

  // Support + triage mix (routing ON vs OFF changes monthly spend)
  const supportValidated = validateEditableLines(
    supportPreset.lines.map((line) => editableLineFromValidated(line)),
  );
  expect(supportValidated.ok).toBe(true);
  if (!supportValidated.ok) return;
  const withRouting = calculateWorkload(supportValidated.lines);
  const withoutRouting = calculateWorkload(
    supportValidated.lines.map((line) => ({ ...line, includeRouting: false })),
  );
  expect(Number(withRouting.contributions.routing)).toBeGreaterThan(0);
  expect(Number(withoutRouting.contributions.routing)).toBe(0);
  expect(Number(withRouting.optimizedMonthly)).toBeLessThan(
    Number(withoutRouting.optimizedMonthly),
  );

  // High spend agentic preset clears the >$1,000/mo Meterline call threshold
  const highValidated = validateEditableLines(
    highSpendPreset.lines.map((line) => editableLineFromValidated(line)),
  );
  expect(highValidated.ok).toBe(true);
  if (!highValidated.ok) return;
  const highEstimate = calculateWorkload(highValidated.lines);
  expect(highEstimate.cta).toBe("meterline-call");
  expect(Number(highEstimate.monthlySavings)).toBeGreaterThan(1000);

  // Lean economy preset yields zero savings and triggers price-drop CTA
  const leanValidated = validateEditableLines(
    leanPreset.lines.map((line) => editableLineFromValidated(line)),
  );
  expect(leanValidated.ok).toBe(true);
  if (!leanValidated.ok) return;
  const leanEstimate = calculateWorkload(leanValidated.lines);
  expect(leanEstimate.monthlySavings).toBe("0");
  expect(leanEstimate.cta).toBe("price-drop");
});

test("inline validator enforces required fields and per-SKU token limits", () => {
  const blank = createBlankEditableLine("line-1");
  const missingResult = validateEditableLines([blank]);
  expect(missingResult.ok).toBe(false);
  if (missingResult.ok) return;
  expect(missingResult.firstError).toEqual({
    lineId: "line-1",
    field: "skuId",
  });
  expect(missingResult.errorsById["line-1"]?.requestsPerMonth).toBeTruthy();

  const overOutput = validateEditableLines([
    {
      ...blank,
      skuId: "claude-fable-5-2",
      requestsPerMonth: "1000",
      inputTokens: "1000",
      outputTokens: "200000",
    },
  ]);
  expect(overOutput.ok).toBe(false);
  if (overOutput.ok) return;
  expect(overOutput.errorsById["line-1"]?.outputTokens).toContain("128,000");

  const overContext = validateEditableLines([
    {
      ...blank,
      skuId: "Qwen/Qwen3.5-9B",
      requestsPerMonth: "500",
      inputTokens: "200000",
      outputTokens: "70000",
    },
  ]);
  expect(overContext.ok).toBe(false);
  if (overContext.ok) return;
  expect(overContext.errorsById["line-1"]?.inputTokens).toContain("262,144");
});

test("AI intake hydration preserves null review flags, tracks inferences, and merges within 6-line cap", () => {
  const extracted = editableLinesFromIntake([
    {
      skuId: "gpt-6.1-terra",
      requestsPerMonth: null,
      avgInputTokens: 2000,
      avgOutputTokens: null,
      task: "chat",
      quality: null,
      repeatedPrefixPercent: 40,
      batchablePercent: 0,
      inferred: ["avgInputTokens", "repeatedPrefixPercent"],
    },
    {
      skuId: null,
      requestsPerMonth: 50000,
      avgInputTokens: 800,
      avgOutputTokens: 80,
      task: "classification",
      quality: "frontier",
      repeatedPrefixPercent: null,
      batchablePercent: null,
      inferred: ["task"],
    },
  ]);

  expect(extracted).toHaveLength(2);
  expect(extracted[0]?.needsReview).toEqual([
    "requestsPerMonth",
    "outputTokens",
    "quality",
  ]);
  expect(extracted[0]?.inferred).toEqual([
    "avgInputTokens",
    "repeatedPrefixPercent",
  ]);
  expect(extracted[1]?.needsReview).toEqual(["skuId"]);

  // Editing clears only the edited field markers
  const updated = clearFieldMarkers(
    extracted[0]!,
    "requestsPerMonth",
    "avgInputTokens",
  );
  expect(updated.needsReview).toEqual(["outputTokens", "quality"]);
  expect(updated.inferred).toEqual(["repeatedPrefixPercent"]);

  // Merging into an existing 5-line draft respects the 6-line cap
  const fiveExisting = Array.from({ length: 5 }, (_, i) =>
    createBlankEditableLine(`existing-${i}`),
  );
  const mergedAdd = mergeIntakeDraftLines(fiveExisting, extracted, "add");
  expect(mergedAdd.lines).toHaveLength(6);
  expect(mergedAdd.addedCount).toBe(1);
  expect(mergedAdd.droppedCount).toBe(1);

  const mergedReplace = mergeIntakeDraftLines(
    fiveExisting,
    extracted,
    "replace",
  );
  expect(mergedReplace.lines).toHaveLength(2);
  expect(mergedReplace.addedCount).toBe(2);
});

test("browser draft storage recovers safely from corrupt payloads and clones snapshots without PII", () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };

  store.set(DRAFT_STORAGE_KEY, "{not valid json");
  expect(loadBrowserDraftFromStorage(mockStorage)).toBeNull();
  expect(parseBrowserDraft(JSON.stringify({ v: 99, lines: [] }))).toBeNull();

  const presetLine = EXAMPLE_PRESETS[0]!.lines[0]!;
  expect(saveClonedWorkloadDraft([presetLine], mockStorage)).toBe(true);
  const restored = loadBrowserDraftFromStorage(mockStorage);
  expect(restored).toHaveLength(1);
  expect(restored?.[0]?.skuId).toBe(presetLine.skuId);
  expect(saveBrowserDraftToStorage(restored!, mockStorage)).toBe(true);

  const rawSaved = store.get(DRAFT_STORAGE_KEY) ?? "";
  expect(rawSaved).not.toContain("email");
  expect(rawSaved).not.toContain("description");

  const toggledLine = { ...presetLine, includeRouting: false };
  expect(computeDraftFingerprint([presetLine])).not.toBe(
    computeDraftFingerprint([toggledLine]),
  );
});
