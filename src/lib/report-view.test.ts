import { expect, test } from "vitest";
import { buildWaterfallChartData } from "./report-view";

test("shows replacement and routing separately when their signed amounts cancel", () => {
  const stages = buildWaterfallChartData(
    { starting: "100", modelChange: "100", batch: "90", cache: "85" },
    { replacement: "25", routing: "-25", batch: "10", cache: "5" },
  );

  expect(
    stages.map(({ label, deltaStr, totalStr }) => [label, deltaStr, totalStr]),
  ).toEqual([
    ["Current on-demand baseline", "100", "100"],
    ["Model replacement", "-25", "75"],
    ["Partial routing", "25", "100"],
    ["24h async batching", "-10", "90"],
    ["Prompt prefix caching", "-5", "85"],
    ["Optimized monthly spend", "-15", "85"],
  ]);
});
