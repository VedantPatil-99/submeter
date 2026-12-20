import { expect, test } from "vitest";
import { SUPPORT_TRIAGE_PRESET } from "./calculator-state";
import { calculateWorkload } from "./cost-engine";
import { buildReportImageData } from "./report-image-data";
import {
  buildWaterfallChartData,
  estimateToReportViewData,
} from "./report-view";

test("the screenshot uses the same amounts, stage changes, and decisions as the report", () => {
  const workload = SUPPORT_TRIAGE_PRESET.lines;
  const estimate = calculateWorkload(workload);
  const view = estimateToReportViewData(workload, estimate);
  const stages = buildWaterfallChartData(
    view.estimate.stages,
    view.estimate.contributions,
  );

  const image = buildReportImageData(view, stages, true);

  expect(image).toMatchObject({
    saved: true,
    currentSpend: "$1,126.00",
    optimizedSpend: "$425.20",
    monthlySavings: "$700.80",
    annualSavings: "$8,409.60",
  });
  expect(
    image.stages.map(({ label, change, total }) => [label, change, total]),
  ).toEqual(
    stages.map(({ label, formattedDelta, formattedTotal }) => [
      label,
      formattedDelta,
      formattedTotal,
    ]),
  );
  expect(image.workloads.map(({ reason }) => reason)).toEqual(
    estimate.lines.map((line) => line.plan.reason),
  );
});
