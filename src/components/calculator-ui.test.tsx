import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { calculateWorkload } from "../lib/cost-engine";
import { EXAMPLE_PRESETS } from "../lib/calculator-state";
import {
  postIntakeRequest,
  postLeadSubmission,
  postReportPublish,
} from "../lib/api-client";
import { toPublicReportDto } from "../lib/public-report";
import { estimateToReportViewData } from "../lib/report-view";
import { getIntakeDisclosure } from "../lib/server/intake-config";
import { CalculatorEntryShell } from "./calculator-entry-shell";
import { CalculatorLineCard } from "./calculator-line-card";
import { PublicReportClient } from "./public-report-client";
import { ReportActionsPanel } from "./report-actions-panel";
import { ReportResultsView } from "./report-results-view";
import { SampleReportTeaser } from "./sample-report-teaser";
import { editableLinesFromIntake } from "../lib/calculator-state";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

test("the landing sample shows the support and triage estimate at the catalog date", () => {
  const html = renderToStaticMarkup(<SampleReportTeaser />);
  for (const value of [
    "$1,126.00",
    "$425.20",
    "$8,409.60",
    "−$471.20",
    "−$195.52",
    "−$34.08",
    "2026-12-17",
  ]) {
    expect(html).toContain(value);
  }
});

test("the sample report links visitors to their own estimate", () => {
  const html = renderToStaticMarkup(<SampleReportTeaser />);
  expect(html).toMatch(
    /<a[^>]+href="#calculator"[^>]*>Run your own estimate<\/a>/,
  );
});

test("renders AI disclosure verbatim when enabled and hides AI form when country or env is gated", () => {
  const freeDisclosure = getIntakeDisclosure(
    { NODE_ENV: "production", GEMINI_TIER: "free", GEMINI_API_KEY_FREE: "key" },
    "US",
  );
  expect(freeDisclosure).not.toBeNull();

  const withAiHtml = renderToStaticMarkup(
    <CalculatorEntryShell initialDisclosure={freeDisclosure} />,
  );
  expect(withAiHtml).toContain("Describe your workload");
  expect(withAiHtml.replaceAll("&#x27;", "'")).toContain(freeDisclosure!.text);
  expect(withAiHtml).toContain("Support + Triage Mix");

  // EEA country on Free Tier must gate AI off and default to manual path
  const eeaGated = getIntakeDisclosure(
    { NODE_ENV: "production", GEMINI_TIER: "free", GEMINI_API_KEY_FREE: "key" },
    "DE",
  );
  expect(eeaGated).toBeNull();

  const manualOnlyHtml = renderToStaticMarkup(
    <CalculatorEntryShell initialDisclosure={eeaGated} />,
  );
  expect(manualOnlyHtml).toContain("Manual entry active");
  expect(manualOnlyHtml).not.toContain("Draft from description");
});

test("renders sparse-evidence and zero-savings messaging honestly in ReportResultsView", () => {
  // RAG + frontier currently yields 0 replacement candidates in catalog (sparse evidence)
  const sparseWorkload = [
    {
      skuId: "gpt-6.3-astra",
      requestsPerMonth: 1_000,
      inputTokens: 4_000,
      outputTokens: 400,
      task: "rag" as const,
      quality: "frontier" as const,
      repeatedPrefixPercent: 0,
      batchablePercent: 0,
      includeRouting: false,
    },
  ];
  const sparseEstimate = calculateWorkload(sparseWorkload);
  const sparseView = estimateToReportViewData(sparseWorkload, sparseEstimate);
  const sparseHtml = renderToStaticMarkup(
    <ReportResultsView view={sparseView} />,
  );
  expect(sparseHtml).toContain("Incumbent setup wins ($0.00/mo savings)");
  expect(sparseHtml).toContain("Sparse task benchmark coverage");
  expect(sparseHtml).toContain("Catalog rates checked on");
});

test("renders routing caveat, stale banner, and read-only /r/[id] snapshot without PII", () => {
  const supportPreset = EXAMPLE_PRESETS[0]!;
  const estimate = calculateWorkload(supportPreset.lines);
  const view = estimateToReportViewData(supportPreset.lines, estimate);

  const previewHtml = renderToStaticMarkup(
    <ReportResultsView
      view={view}
      isStale
      onToggleRouting={() => {}}
      onRecalculate={() => {}}
    />,
  );
  expect(previewHtml).toContain(
    "Workload inputs changed since this calculation",
  );
  expect(previewHtml).toContain("Partial routing assumption:");
  expect(previewHtml).toContain("Include partial routing scenario on Workload");
  expect(previewHtml).toContain(
    "Separate hypothetical Meterline 20% commitment",
  );

  const dto = toPublicReportDto({
    id: "323de2c0-ad13-4b64-a42a-e8073687dc79",
    createdAt: "2026-12-18T10:00:00Z",
    expiresAt: "2099-03-18T10:00:00Z",
    snapshot: {
      schemaVersion: view.schemaVersion,
      catalogCheckedOn: view.catalogCheckedOn,
      workload: view.workload,
      estimate: view.estimate,
      models: Array.from(view.models.values()).slice(0, 4),
    },
  });
  expect(dto).not.toBeNull();
  const snapshotHtml = renderToStaticMarkup(
    <PublicReportClient
      report={dto!}
      canonicalReportUrl="https://submeter.dpdns.org/r/323de2c0-ad13-4b64-a42a-e8073687dc79"
      supportEmail="support@submeter.dpdns.org"
    />,
  );
  expect(snapshotHtml).toContain("Clone into calculator");
  expect(snapshotHtml).toContain("Run your own audit");
  expect(snapshotHtml).toContain("Zero PII");
});

test("handles API error fallbacks for intake (429/502/503/504) and email failure keeping report link", async () => {
  for (const [status, code, msg] of [
    [429, "RATE_LIMITED", "Try again later."],
    [502, "INTAKE_PROVIDER_FAILED", "We couldn’t read that description."],
    [503, "INTAKE_DISABLED", "AI intake is temporarily unavailable."],
    [504, "INTAKE_TIMEOUT", "We couldn’t read that description."],
  ] as const) {
    const res = await postIntakeRequest(
      {
        description: "40k chats on Terra",
        disclosedTier: "free",
        idempotencyKey: "11111111-1111-4111-8111-111111111111",
      },
      async () =>
        new Response(JSON.stringify({ error: { code, message: msg } }), {
          status,
          headers: { "Content-Type": "application/json" },
        }),
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(status);
      expect(res.message).toBe(msg);
    }
  }

  const published = await postReportPublish(
    {
      schemaVersion: "1",
      engineVersion: "1",
      catalogVersion: "2026-12-17.1",
      lines: EXAMPLE_PRESETS[0]!.lines,
    },
    "22222222-2222-4222-8222-222222222222",
    async () =>
      new Response(
        JSON.stringify({
          id: "323de2c0-ad13-4b64-a42a-e8073687dc79",
          url: "https://submeter.dpdns.org/r/323de2c0-ad13-4b64-a42a-e8073687dc79",
          expiresAt: "2027-03-18T00:00:00Z",
        }),
        { status: 201 },
      ),
  );
  expect(published.ok).toBe(true);

  const emailFailed = await postLeadSubmission(
    {
      intent: "report_email",
      email: "user@example.com",
      reportId: "323de2c0-ad13-4b64-a42a-e8073687dc79",
      company: null,
      role: null,
      spendBand: null,
    },
    "33333333-3333-4333-8333-333333333333",
    async () =>
      new Response(
        JSON.stringify({
          error: {
            code: "EMAIL_OFF",
            message:
              "Email is unavailable. You can still copy the report link.",
          },
          reportUrl:
            "https://submeter.dpdns.org/r/323de2c0-ad13-4b64-a42a-e8073687dc79",
        }),
        { status: 503 },
      ),
  );
  expect(emailFailed.ok).toBe(false);
  if (!emailFailed.ok) {
    expect(emailFailed.code).toBe("EMAIL_OFF");
    expect(emailFailed.reportUrl).toContain(
      "/r/323de2c0-ad13-4b64-a42a-e8073687dc79",
    );
  }

  // Meterline call panel renders on high-spend preset estimate
  const highPreset = EXAMPLE_PRESETS[1]!;
  const highEstimate = calculateWorkload(highPreset.lines);
  const highView = estimateToReportViewData(highPreset.lines, highEstimate);
  const actionsHtml = renderToStaticMarkup(
    <ReportActionsPanel
      lines={highPreset.lines}
      estimate={highView.estimate}
      publishKey="44444444-4444-4444-8444-444444444444"
      publishedReport={null}
      isStale={false}
      onPublished={() => {}}
    />,
  );
  expect(actionsHtml).toContain("Request a Meterline walkthrough");
  expect(actionsHtml).toContain("Email this report");
  expect(actionsHtml).toContain("Save &amp; Share Report");
});

test("renders CalculatorLineCard provenance badges for inferred and null review fields", () => {
  const [draftLine] = editableLinesFromIntake([
    {
      skuId: "gpt-6.1-terra",
      requestsPerMonth: 40_000,
      avgInputTokens: null,
      avgOutputTokens: 350,
      task: "chat",
      quality: null,
      repeatedPrefixPercent: 50,
      batchablePercent: 0,
      inferred: ["skuId", "requests", "repeatedPrefixPercent"],
    },
  ]);
  expect(draftLine).toBeTruthy();

  const cardHtml = renderToStaticMarkup(
    <CalculatorLineCard
      line={draftLine!}
      index={0}
      totalLines={1}
      errors={{}}
      onChange={() => {}}
      onRemove={() => {}}
      registerRef={() => {}}
    />,
  );
  expect(cardHtml).toContain("Inferred");
  expect(cardHtml).toContain("Needs confirmation");
  expect(cardHtml).toContain("Confirm highlighted fields");
});
