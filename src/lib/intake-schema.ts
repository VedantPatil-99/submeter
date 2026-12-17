import Decimal from "decimal.js-light";
import { z } from "zod";
import { MODEL_CATALOG, resolveSku } from "../data/models";
import { workloadTokenCount } from "./workload-schema";
import {
  QUALITY_FLOOR,
  TASKS,
  type QualityRequirement,
  type TaskType,
} from "../data/tiers";

const inferredFields = [
  "skuId",
  "requests",
  "avgInputTokens",
  "avgOutputTokens",
  "task",
  "quality",
  "repeatedPrefixPercent",
  "batchablePercent",
] as const;

const lineSchema = z.strictObject({
  skuId: z.enum(MODEL_CATALOG.map(({ id }) => id)).nullable(),
  requests: z
    .strictObject({
      count: z.number().positive().max(1_000_000_000),
      period: z.enum(["day", "week", "month"]),
    })
    .nullable(),
  avgInputTokens: workloadTokenCount.nullable(),
  avgOutputTokens: workloadTokenCount.nullable(),
  task: z.enum(Object.keys(TASKS) as TaskType[]).nullable(),
  quality: z
    .enum(Object.keys(QUALITY_FLOOR) as QualityRequirement[])
    .nullable(),
  repeatedPrefixPercent: z.number().int().min(0).max(100).nullable(),
  batchablePercent: z.number().int().min(0).max(100).nullable(),
  inferred: z.array(z.enum(inferredFields)).max(inferredFields.length),
});

const providerInteger = z.int().nullable();
const providerLine = lineSchema.extend({
  requests: lineSchema.shape.requests
    .unwrap()
    .extend({ count: z.number() })
    .nullable(),
  avgInputTokens: providerInteger,
  avgOutputTokens: providerInteger,
  repeatedPrefixPercent: providerInteger,
  batchablePercent: providerInteger,
  inferred: z.array(lineSchema.shape.inferred.element),
});
const providerSchema = z.strictObject({ lines: z.array(providerLine) });
export const INTAKE_PROVIDER_SCHEMA = z.toJSONSchema(providerSchema, {
  target: "draft-2020-12",
  override: ({ jsonSchema }) => {
    // Zod emits safe-integer limits even without explicit range checks.
    if (jsonSchema.type === "integer") {
      delete jsonSchema.minimum;
      delete jsonSchema.maximum;
    }
  },
});

const validatedLine = lineSchema
  .extend({
    skuId: z.preprocess(
      (sku) =>
        typeof sku === "string" && sku.length <= 120
          ? (resolveSku(sku)?.id ?? sku)
          : sku,
      lineSchema.shape.skuId,
    ),
  })
  .superRefine((line, ctx) => {
    const problem = (field: keyof typeof line, message: string) =>
      ctx.addIssue({ code: "custom", path: [field], message });
    if (
      new Set(line.inferred).size !== line.inferred.length ||
      line.inferred.some((field) => line[field] === null)
    ) {
      problem("inferred", "Inferred fields must be unique and present.");
    }
    if (line.avgInputTokens === 0 && line.avgOutputTokens === 0) {
      problem(
        "avgInputTokens",
        "At least one token is required when both counts are known.",
      );
    }
    const limits =
      line.skuId === null ? undefined : resolveSku(line.skuId)?.limits;
    const input = line.avgInputTokens ?? 0;
    const output = line.avgOutputTokens ?? 0;
    if (
      input > (limits?.input ?? Infinity) ||
      output > (limits?.output ?? Infinity) ||
      input + output > (limits?.context ?? Infinity)
    ) {
      problem("skuId", "The token counts exceed this SKU's limits.");
    }
  });

const intakeOutputSchema = z.strictObject({
  lines: z.array(validatedLine).min(1).max(6),
});

export function parseIntakeOutput(text: string) {
  const json: unknown = JSON.parse(text);
  const output = intakeOutputSchema.parse(json);
  return {
    lines: output.lines.map(({ requests, inferred, ...fields }) => {
      if (!requests) return { ...fields, requestsPerMonth: null, inferred };
      const count = new Decimal(requests.count);
      const monthly =
        requests.period === "day"
          ? count.times(30)
          : requests.period === "week"
            ? count.times(52).div(12)
            : count;
      const rounded = monthly.toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
      const requestsPerMonth = z
        .number()
        .int()
        .min(1)
        .max(1_000_000_000)
        .parse(rounded.toNumber());
      return {
        ...fields,
        requestsPerMonth,
        inferred:
          monthly.eq(rounded) || inferred.includes("requests")
            ? inferred
            : [...inferred, "requests" as const],
      };
    }),
  };
}
