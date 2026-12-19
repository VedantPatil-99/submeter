import { readFileSync } from "node:fs";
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

test("light report helper text meets 4.5 to 1 contrast on the subtle surface", () => {
  const css = readFileSync(
    new URL("../app/globals.css", import.meta.url),
    "utf8",
  );
  function luminance(token: string) {
    const lightness = css.match(
      new RegExp(`--${token}: oklch\\(([\\d.]+) 0 0\\)`),
    )?.[1];
    if (lightness === undefined)
      throw new Error(`Missing neutral theme color: ${token}`);
    // For neutral OKLCH colors, relative luminance is the cube of lightness.
    return Number(lightness) ** 3;
  }

  const contrast =
    (luminance("surface-subtle") + 0.05) /
    (luminance("muted-foreground") + 0.05);
  expect(contrast).toBeGreaterThanOrEqual(4.5);
});
