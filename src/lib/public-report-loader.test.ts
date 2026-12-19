import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { CATALOG_CHECKED_ON } from "../data/models";
import { calculateWorkload } from "./cost-engine";
import { parseOgThemeFromCss } from "./og-theme";
import { toPublicReportDto } from "./public-report";
import {
  buildNotFoundReportMetadata,
  buildOgCardSummary,
  buildPublicReportMetadata,
  loadPublicReportOrNotFound,
} from "./public-report-loader";
import { estimateToReportViewData } from "./report-view";

function buildValidDto(savingsPositive = true) {
  const workload = savingsPositive
    ? [
        {
          skuId: "gemini-4-carbon",
          requestsPerMonth: 1_000,
          inputTokens: 4_000,
          outputTokens: 1_000,
          task: "classification" as const,
          quality: "frontier" as const,
          repeatedPrefixPercent: 50,
          batchablePercent: 40,
          includeRouting: true,
        },
      ]
    : [
        {
          skuId: "ministral-3b-2512",
          requestsPerMonth: 500_000,
          inputTokens: 400,
          outputTokens: 100,
          task: "classification" as const,
          quality: "cheapest" as const,
          repeatedPrefixPercent: 0,
          batchablePercent: 0,
          includeRouting: true,
        },
      ];

  const estimate = calculateWorkload(workload);
  const view = estimateToReportViewData(workload, estimate, CATALOG_CHECKED_ON);
  const dto = toPublicReportDto({
    id: "323de2c0-ad13-4b64-a42a-e8073687dc79",
    createdAt: "2026-12-18T10:00:00Z",
    expiresAt: "2099-03-18T10:00:00Z",
    snapshot: {
      schemaVersion: view.schemaVersion,
      catalogCheckedOn: view.catalogCheckedOn,
      workload: view.workload,
      estimate: view.estimate,
      models: Array.from(view.models.values()).filter((model) =>
        view.estimate.lines.some(
          (line) =>
            line.incumbent.skuId === model.skuId ||
            line.replacements.some((rep) => rep.skuId === model.skuId) ||
            line.plan.allocations.some((alloc) => alloc.skuId === model.skuId),
        ),
      ),
    },
  });
  if (!dto) throw new Error("Expected valid fixture DTO");
  return dto;
}

class NotFoundSignal extends Error {}

function triggerNotFound(): never {
  throw new NotFoundSignal("404");
}

test("loads valid snapshot and normalizes UUID for readPublicReport", async () => {
  const dto = buildValidDto(true);
  const readReport = vi.fn(async () => dto);

  const loaded = await loadPublicReportOrNotFound(
    "323DE2C0-AD13-4B64-A42A-E8073687DC79",
    readReport,
    triggerNotFound,
  );

  expect(readReport).toHaveBeenCalledWith(
    "323de2c0-ad13-4b64-a42a-e8073687dc79",
  );
  expect(loaded.id).toBe(dto.id);
});

test("triggers 404 before querying storage when report ID is not a UUID", async () => {
  const readReport = vi.fn(async () => buildValidDto(true));

  await expect(
    loadPublicReportOrNotFound("not-a-uuid", readReport, triggerNotFound),
  ).rejects.toBeInstanceOf(NotFoundSignal);
  expect(readReport).not.toHaveBeenCalled();
});

test("triggers 404 when readPublicReport returns null (missing or expired)", async () => {
  const readReport = vi.fn(async () => null);

  await expect(
    loadPublicReportOrNotFound(
      "323de2c0-ad13-4b64-a42a-e8073687dc79",
      readReport,
      triggerNotFound,
    ),
  ).rejects.toBeInstanceOf(NotFoundSignal);
  expect(readReport).toHaveBeenCalledTimes(1);
});

test("builds zero-PII noindex metadata and Open Graph / Twitter summary_large_image data", () => {
  const dto = buildValidDto(true);
  const meta = buildPublicReportMetadata(dto, "https://submeter.dpdns.org");
  expect(meta.robots).toEqual({ index: false, follow: false });
  expect(meta.twitter).toMatchObject({
    card: "summary_large_image",
    images: [
      {
        url: "https://submeter.dpdns.org/r/323de2c0-ad13-4b64-a42a-e8073687dc79/opengraph-image",
      },
    ],
  });
  expect(meta.openGraph).toMatchObject({
    url: "https://submeter.dpdns.org/r/323de2c0-ad13-4b64-a42a-e8073687dc79",
  });

  const ogSummary = buildOgCardSummary(dto, "https://submeter.dpdns.org");
  expect(ogSummary.isZeroSavings).toBe(false);
  expect(ogSummary.hostLabel).toBe("submeter.dpdns.org");

  const zeroDto = buildValidDto(false);
  const zeroOg = buildOgCardSummary(zeroDto, "https://submeter.dpdns.org");
  expect(zeroOg.isZeroSavings).toBe(true);
  expect(zeroOg.monthlySavings).toBe("$0.00");

  expect(buildNotFoundReportMetadata().robots).toEqual({
    index: false,
    follow: false,
  });
});

test("derives Satori OG palette directly from globals.css :root variables", () => {
  const css = readFileSync(
    join(process.cwd(), "src", "app", "globals.css"),
    "utf8",
  );
  const palette = parseOgThemeFromCss(css);
  expect(palette.background).toBe("#ffffff");
  expect(palette.primary).toBe("#1447e6");
  expect(palette.savings).toBe("#497d00");
  expect(palette.foreground).toBe("#0a0a0a");
});
