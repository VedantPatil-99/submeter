import type { IntakeApiLine, ValidatedWorkloadLine } from "./calculator-state";
import type { TaskType, QualityRequirement } from "../data/tiers";

export interface ApiErrorInfo {
  readonly ok: false;
  readonly status: number;
  readonly code: string;
  readonly message: string;
  readonly retryAfter?: number;
  readonly reportUrl?: string;
}

export interface PublishedReportRef {
  readonly id: string;
  readonly url: string;
  readonly expiresAt: string;
}

export type IntakeResponse =
  | { readonly ok: true; readonly lines: readonly IntakeApiLine[] }
  | ApiErrorInfo;

export type PublishReportResponse =
  { readonly ok: true; readonly report: PublishedReportRef } | ApiErrorInfo;

export type LeadSubmissionPayload = {
  readonly intent: "report_email" | "price_drop_waitlist" | "meterline_call";
  readonly email: string;
  readonly reportId: string | null;
  readonly company: string | null;
  readonly role: string | null;
  readonly spendBand: string | null;
};

export type LeadSubmissionResponse =
  | {
      readonly ok: true;
      readonly status: "email_requested" | "email_pending" | "saved";
      readonly reportUrl?: string;
    }
  | ApiErrorInfo;

export interface PublishPayloadBody {
  readonly schemaVersion: string;
  readonly engineVersion: string;
  readonly catalogVersion: string;
  readonly lines: readonly ValidatedWorkloadLine[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function extractApiError(
  status: number,
  body: unknown,
  fallbackMessage: string,
): ApiErrorInfo {
  const obj = asRecord(body);
  const nested = asRecord(obj?.error);
  const code =
    typeof nested?.code === "string" ? nested.code : `HTTP_${status}`;
  const message =
    typeof nested?.message === "string" ? nested.message : fallbackMessage;
  const retryAfter =
    typeof nested?.retryAfter === "number" ? nested.retryAfter : undefined;
  const reportUrl =
    typeof obj?.reportUrl === "string" ? obj.reportUrl : undefined;

  return { ok: false, status, code, message, retryAfter, reportUrl };
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

const VALID_TASKS = new Set<string>([
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
]);

const VALID_QUALITIES = new Set<string>([
  "frontier",
  "good_enough",
  "cheapest",
]);

function parseClientIntakeLine(raw: unknown): IntakeApiLine | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const skuId = typeof rec.skuId === "string" ? rec.skuId : null;
  const requestsPerMonth =
    typeof rec.requestsPerMonth === "number" ? rec.requestsPerMonth : null;
  const avgInputTokens =
    typeof rec.avgInputTokens === "number" ? rec.avgInputTokens : null;
  const avgOutputTokens =
    typeof rec.avgOutputTokens === "number" ? rec.avgOutputTokens : null;
  const task =
    typeof rec.task === "string" && VALID_TASKS.has(rec.task)
      ? (rec.task as TaskType)
      : null;
  const quality =
    typeof rec.quality === "string" && VALID_QUALITIES.has(rec.quality)
      ? (rec.quality as QualityRequirement)
      : null;
  const repeatedPrefixPercent =
    typeof rec.repeatedPrefixPercent === "number"
      ? rec.repeatedPrefixPercent
      : null;
  const batchablePercent =
    typeof rec.batchablePercent === "number" ? rec.batchablePercent : null;
  const inferred = Array.isArray(rec.inferred)
    ? rec.inferred.filter(
        (field): field is IntakeApiLine["inferred"][number] =>
          typeof field === "string",
      )
    : [];

  return {
    skuId,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
    task,
    quality,
    repeatedPrefixPercent,
    batchablePercent,
    inferred,
  };
}

export async function postIntakeRequest(
  params: {
    readonly description: string;
    readonly disclosedTier: "free" | "paid";
    readonly idempotencyKey: string;
  },
  fetchImpl: typeof fetch = fetch,
): Promise<IntakeResponse> {
  try {
    const response = await fetchImpl("/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": params.idempotencyKey,
      },
      body: JSON.stringify({
        description: params.description,
        disclosedTier: params.disclosedTier,
      }),
    });

    const data = await safeJson(response);
    if (!response.ok) {
      return extractApiError(
        response.status,
        data,
        "We couldn\u2019t read that description. Enter your workload manually.",
      );
    }

    const obj = asRecord(data);
    const rawLines = Array.isArray(obj?.lines) ? obj.lines : [];
    const lines = rawLines
      .map(parseClientIntakeLine)
      .filter((line): line is IntakeApiLine => line !== null);

    if (lines.length === 0) {
      return {
        ok: false,
        status: 502,
        code: "INTAKE_INVALID_OUTPUT",
        message:
          "We couldn\u2019t read that description. Enter your workload manually.",
      };
    }

    return { ok: true, lines };
  } catch {
    return {
      ok: false,
      status: 503,
      code: "NETWORK_ERROR",
      message:
        "AI intake is temporarily unavailable. You can still enter your workload manually.",
    };
  }
}

export async function postReportPublish(
  payload: PublishPayloadBody,
  idempotencyKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PublishReportResponse> {
  try {
    const response = await fetchImpl("/api/reports", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
    });

    const data = await safeJson(response);
    if (!response.ok) {
      return extractApiError(
        response.status,
        data,
        "Could not publish the shareable report right now.",
      );
    }

    const obj = asRecord(data);
    if (
      typeof obj?.id !== "string" ||
      typeof obj?.url !== "string" ||
      typeof obj?.expiresAt !== "string"
    ) {
      return {
        ok: false,
        status: 502,
        code: "INVALID_RESPONSE",
        message: "Received an incomplete report response from the server.",
      };
    }

    return {
      ok: true,
      report: {
        id: obj.id,
        url: obj.url,
        expiresAt: obj.expiresAt,
      },
    };
  } catch {
    return {
      ok: false,
      status: 503,
      code: "NETWORK_ERROR",
      message: "Could not reach the server to save your report.",
    };
  }
}

export async function postLeadSubmission(
  payload: LeadSubmissionPayload,
  idempotencyKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<LeadSubmissionResponse> {
  try {
    const response = await fetchImpl("/api/leads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
    });

    const data = await safeJson(response);
    if (!response.ok) {
      return extractApiError(
        response.status,
        data,
        "Could not complete that request right now.",
      );
    }

    const obj = asRecord(data);
    const status = obj?.status;
    const reportUrl =
      typeof obj?.reportUrl === "string" ? obj.reportUrl : undefined;

    if (
      status === "email_requested" ||
      status === "email_pending" ||
      status === "saved"
    ) {
      return { ok: true, status, reportUrl };
    }

    return {
      ok: false,
      status: 502,
      code: "INVALID_RESPONSE",
      message: "Received an unexpected response from the server.",
      reportUrl,
    };
  } catch {
    return {
      ok: false,
      status: 503,
      code: "NETWORK_ERROR",
      message: "Could not reach the server to submit your request.",
    };
  }
}
