import { expect, test } from "vitest";
import {
  MODEL_GROUPS,
  TASK_PRESETS,
  getTaskPreset,
  isRoutingEligible,
} from "./landing-presets";

test("catalog presets expose all 6 providers and 18 SKUs", () => {
  expect(MODEL_GROUPS).toHaveLength(6);
  const totalModels = MODEL_GROUPS.reduce(
    (sum, group) => sum + group.models.length,
    0,
  );
  expect(totalModels).toBe(18);
});

test("task presets cover all 6 workload categories with documented defaults", () => {
  expect(TASK_PRESETS).toHaveLength(6);
  expect(getTaskPreset("classification")).toMatchObject({
    inputTokens: 800,
    outputTokens: 80,
    routingEasySharePercent: 50,
  });
  expect(isRoutingEligible("classification", "frontier")).toBe(true);
  expect(isRoutingEligible("code", "frontier")).toBe(false);
  expect(isRoutingEligible("chat", "cheapest")).toBe(false);
});
