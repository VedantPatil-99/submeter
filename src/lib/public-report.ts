import { z } from "zod";
import {
  skuSchema,
  workloadLineSchema,
  WORKLOAD_SCHEMA_VERSION,
} from "./workload-schema";

const money = z
  .string()
  .max(90)
  .regex(/^-?\d+(?:\.\d+)?$/);
const stages = z.object({
  starting: money,
  modelChange: money,
  batch: money,
  cache: money,
});
const contributions = z.object({
  replacement: money,
  routing: money,
  batch: money,
  cache: money,
});
const tier = z.enum(["unrated", "economy", "mid", "frontier"]);
const comparison = z.object({ skuId: skuSchema, monthlyCost: money, tier });

const line = z.object({
  stages,
  contributions,
  monthlySavings: money,
  routingEligible: z.boolean(),
  incumbent: comparison.extend({ optimizedMonthlyCost: money }),
  replacements: z
    .array(comparison.extend({ tradeOff: z.string().optional() }))
    .max(3),
  plan: z.object({
    kind: z.enum(["keep", "replacement", "routing"]),
    reason: z.string(),
    routing: z
      .object({ easySharePercent: z.number(), assumption: z.string() })
      .optional(),
    allocations: z
      .array(
        z.object({
          skuId: skuSchema,
          branch: z.enum(["all", "easy", "hard"]),
          requests: money,
          slices: z
            .array(
              z.object({
                timing: z.enum(["immediate", "flexible"]),
                requests: money,
                mode: z.enum([
                  "on-demand",
                  "on-demand-cached",
                  "batch",
                  "batch-cached",
                ]),
              }),
            )
            .min(1)
            .max(2),
        }),
      )
      .min(1)
      .max(2),
  }),
});

const estimate = z.object({
  engineVersion: z.string(),
  catalogVersion: z.string(),
  currentMonthly: money,
  optimizedMonthly: money,
  monthlySavings: money,
  annualSavings: money,
  cta: z.enum(["price-drop", "save-share", "meterline-call"]),
  meterline: z.object({
    discountPercent: z.number(),
    additionalMonthlySavings: money,
    monthlyCost: money,
  }),
  stages,
  contributions,
  lines: z.array(line).min(1).max(6),
});

// The object schemas strip unknown fields at every public boundary.
export const reportSnapshotSchema = z.object({
  schemaVersion: z.literal(WORKLOAD_SCHEMA_VERSION),
  catalogCheckedOn: z.iso.date(),
  workload: z.array(z.object(workloadLineSchema.shape)).min(1).max(6),
  estimate,
  models: z
    .array(
      z.object({
        skuId: skuSchema,
        label: z.string(),
        billingHost: z.string(),
      }),
    )
    .min(1),
});
export type ReportSnapshot = z.infer<typeof reportSnapshotSchema>;

const reportRow = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime({ offset: true }),
  expiresAt: z.iso.datetime({ offset: true }),
  snapshot: reportSnapshotSchema,
});
export type PublicReportDto = z.infer<typeof reportRow>;

/** Render the page, metadata, and image from this projection of the saved values. */
export function toPublicReportDto(
  row: unknown,
  now = Date.now(),
): PublicReportDto | null {
  const parsed = reportRow.safeParse(row);
  if (!parsed.success || Date.parse(parsed.data.expiresAt) <= now) return null;
  return parsed.data;
}
