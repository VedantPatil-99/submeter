import { createHash } from "node:crypto";
import { z } from "zod";
import {
  CATALOG_CHECKED_ON,
  CATALOG_VERSION,
  MODEL_CATALOG,
} from "../../data/models";
import { calculateWorkload, COST_ENGINE_VERSION } from "../cost-engine";
import { reportSnapshotSchema, type ReportSnapshot } from "../public-report";
import { WORKLOAD_SCHEMA_VERSION, workloadSchema } from "../workload-schema";
import {
  ApiFailure,
  handlePost,
  json,
  readJson,
  reportUrl,
  requireIdempotencyKey,
  requireRateLimit,
  requireSameOrigin,
  type RateAction,
  type RateAdmission,
  type ServerEnv,
} from "./backend-http";

const requestSchema = z.strictObject({
  schemaVersion: z.string().min(1).max(40),
  engineVersion: z.string().min(1).max(40),
  catalogVersion: z.string().min(1).max(40),
  lines: workloadSchema,
});

export type Publication =
  | { status: "created" | "replayed"; id: string; expiresAt: string }
  | { status: "conflict" | "missing" };

export interface ReportDependencies {
  env: ServerEnv;
  admit(action: RateAction, subject: string): Promise<RateAdmission>;
  publish(
    key: string,
    fingerprint: string,
    snapshot: ReportSnapshot,
  ): Promise<Publication>;
}

export function createReportHandler(deps: ReportDependencies) {
  return (request: Request) =>
    handlePost(async () => {
      requireSameOrigin(request, deps.env);
      const key = requireIdempotencyKey(request);
      const body = await readJson(request, 16 * 1024, requestSchema);
      if (
        body.schemaVersion !== WORKLOAD_SCHEMA_VERSION ||
        body.engineVersion !== COST_ENGINE_VERSION ||
        body.catalogVersion !== CATALOG_VERSION
      ) {
        throw new ApiFailure(
          409,
          "REPORT_VERSION_CONFLICT",
          "The calculator changed. Recalculate your report and try again.",
        );
      }
      await requireRateLimit(request, deps.env, "publish", deps.admit);
      let estimate: ReturnType<typeof calculateWorkload>;
      try {
        estimate = calculateWorkload(body.lines);
      } catch (error) {
        if (error instanceof RangeError)
          throw new ApiFailure(400, "INVALID_INPUT", error.message);
        throw error;
      }
      const ids = new Set(
        estimate.lines.flatMap(({ incumbent, replacements, plan }) => [
          incumbent.skuId,
          ...replacements.map(({ skuId }) => skuId),
          ...plan.allocations.map(({ skuId }) => skuId),
        ]),
      );
      const snapshot = reportSnapshotSchema.parse({
        schemaVersion: body.schemaVersion,
        catalogCheckedOn: CATALOG_CHECKED_ON,
        workload: body.lines,
        estimate,
        models: MODEL_CATALOG.filter(({ id }) => ids.has(id)).map(
          ({ id, label, billingHost }) => ({ skuId: id, label, billingHost }),
        ),
      });
      const fingerprint = createHash("sha256")
        .update(JSON.stringify(body))
        .digest("hex");
      const published = await deps.publish(key, fingerprint, snapshot);
      if (published.status === "conflict") {
        throw new ApiFailure(
          409,
          "REPORT_IDEMPOTENCY_CONFLICT",
          "This publication key already refers to another workload.",
        );
      }
      if (!("id" in published)) {
        throw new ApiFailure(
          404,
          "REPORT_NOT_FOUND",
          "This report is missing or expired.",
        );
      }
      return json(
        {
          id: published.id,
          url: reportUrl(published.id, deps.env),
          expiresAt: published.expiresAt,
        },
        published.status === "created" ? 201 : 200,
      );
    });
}
