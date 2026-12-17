import { z } from "zod";
import { MODEL_CATALOG, type ModelSku } from "../data/models";
import {
  QUALITY_FLOOR,
  TASKS,
  type QualityRequirement,
  type TaskType,
} from "../data/tiers";

export const WORKLOAD_SCHEMA_VERSION = "1";
export const skuSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/);
const catalog: readonly ModelSku[] = MODEL_CATALOG;
const maxTokens = Math.max(
  ...catalog.flatMap(({ limits }) => [
    limits.input ?? 0,
    limits.output ?? 0,
    limits.context ?? 0,
  ]),
);
export const workloadTokenCount = z.number().int().min(0).max(maxTokens);
const percent = z.number().int().min(0).max(100).default(0);

export const workloadLineSchema = z.strictObject({
  skuId: skuSchema,
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  inputTokens: workloadTokenCount,
  outputTokens: workloadTokenCount,
  task: z.enum(Object.keys(TASKS) as TaskType[]),
  quality: z.enum(Object.keys(QUALITY_FLOOR) as QualityRequirement[]),
  repeatedPrefixPercent: percent,
  batchablePercent: percent,
  includeRouting: z.boolean().default(true),
});

export const workloadSchema = z.array(workloadLineSchema).min(1).max(6);
