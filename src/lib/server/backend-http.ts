import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";
import { getCanonicalSiteUrl } from "../site-config";

export type ServerEnv = Readonly<Record<string, string | undefined>>;
export type RateAction = "intake" | "publish" | "lead";
export type RateAdmission =
  { status: "allowed" } | { status: "limited"; retryAfter: number };

export class ApiFailure extends Error {
  constructor(
    readonly status: 400 | 404 | 409 | 413 | 429 | 502 | 503 | 504,
    readonly code: string,
    message: string,
    readonly retryAfter?: number,
    readonly reportUrl?: string,
  ) {
    super(message);
  }
}

export function json(data: unknown, status = 200, retryAfter?: number) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (retryAfter !== undefined) headers.set("Retry-After", String(retryAfter));
  return Response.json(data, { status, headers });
}

export function unavailable() {
  return new ApiFailure(
    503,
    "SERVICE_UNAVAILABLE",
    "This service is temporarily unavailable.",
  );
}

export async function handlePost(
  work: () => Promise<Response>,
  fallback = unavailable,
) {
  try {
    return await work();
  } catch (error) {
    const failure =
      error instanceof ApiFailure && error.code !== "SERVICE_UNAVAILABLE"
        ? error
        : fallback();
    return json(
      {
        error: {
          code: failure.code,
          message: failure.message,
          retryAfter: failure.retryAfter,
        },
        reportUrl: failure.reportUrl,
      },
      failure.status,
      failure.retryAfter,
    );
  }
}

function invalid(message = "Check the request and try again.") {
  return new ApiFailure(400, "INVALID_INPUT", message);
}

export const idSchema = z.uuid();

export function requireIdempotencyKey(request: Request) {
  const key = idSchema.safeParse(request.headers.get("Idempotency-Key"));
  if (!key.success) throw invalid("A UUID Idempotency-Key header is required.");
  return key.data.toLowerCase();
}

export async function readJson<T>(
  request: Request,
  cap: number,
  schema: z.ZodType<T>,
) {
  const type = request.headers
    .get("Content-Type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();
  if (type !== "application/json")
    throw invalid("Send an application/json request.");
  const tooLarge = () =>
    new ApiFailure(413, "PAYLOAD_TOO_LARGE", "The request is too large.");
  const bodyLength = request.headers.get("Content-Length");
  if (bodyLength && Number(bodyLength) > cap) throw tooLarge();
  if (!request.body) throw invalid();

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > cap) {
        void reader.cancel().catch(() => undefined);
        throw tooLarge();
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
  } catch (error) {
    if (error instanceof ApiFailure) throw error;
    throw invalid("The request body must be valid UTF-8 JSON.");
  } finally {
    reader.releaseLock();
  }
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw invalid("The request body must be valid JSON.");
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw invalid();
  return parsed.data;
}

export function canonicalOrigin(env: ServerEnv) {
  const url = new URL(getCanonicalSiteUrl(env));
  if (
    url.protocol !== "https:" &&
    !(env.NODE_ENV === "development" && url.protocol === "http:")
  ) {
    throw unavailable();
  }
  if (
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw unavailable();
  return url.origin;
}

export function requireSameOrigin(request: Request, env: ServerEnv) {
  if (env.NODE_ENV === "development") return;
  const origin = request.headers.get("origin");
  const expected =
    env.VERCEL_ENV === "preview"
      ? new URL(request.url).origin
      : canonicalOrigin(env);
  if (origin !== null && origin !== expected)
    throw invalid("The request origin is invalid.");
}

export function reportUrl(id: string, env: ServerEnv) {
  return new URL(`/r/${idSchema.parse(id)}`, canonicalOrigin(env)).href;
}

export function digest(
  secret: string | undefined,
  namespace: string,
  value: string,
) {
  if (!secret || secret.length < 32) throw unavailable();
  return createHmac("sha256", secret)
    .update(namespace + "\0" + value)
    .digest("hex");
}

export async function requireRateLimit(
  request: Request,
  env: ServerEnv,
  action: RateAction,
  admit: (action: RateAction, subject: string) => Promise<RateAdmission>,
) {
  const address = request.headers.get("x-vercel-forwarded-for")?.trim() ?? "";
  const family = isIP(address);
  if (!family && env.NODE_ENV !== "development") throw unavailable();
  const ip =
    family === 6
      ? new URL(`http://[${address}]`).hostname
      : family === 4
        ? address
        : "local-development";
  const subject = digest(env.IP_HMAC_SECRET, "ip", ip);
  const result = await admit(action, subject);
  if (result.status === "limited") {
    throw new ApiFailure(
      429,
      "RATE_LIMITED",
      "Too many requests. Try again later.",
      result.retryAfter,
    );
  }
}
