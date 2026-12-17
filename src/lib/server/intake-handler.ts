import { z } from "zod";
import { parseIntakeOutput } from "../intake-schema";
import {
  ApiFailure,
  digest,
  handlePost,
  json,
  readJson,
  requireIdempotencyKey,
  requireRateLimit,
  requireSameOrigin,
  type RateAction,
  type RateAdmission,
  type ServerEnv,
} from "./backend-http";
import {
  GEMINI_INPUT_LIMIT,
  GEMINI_OUTPUT_LIMIT,
  GEMINI_TIMEOUT_MS,
  getIntakeConfig,
  intakeRegionAllowed,
} from "./intake-config";

export type IntakeReservation =
  "reserved" | "duplicate" | "conflict" | "capped" | "paused";
export type IntakeSettlement =
  "settled" | "duplicate" | "conflict" | "violation";
export type GeminiResult =
  | { kind: "terminal"; text: string | null; usage: unknown }
  | { kind: "quota" | "timeout" | "uncertain" };

export interface IntakeDependencies {
  env: ServerEnv;
  admit(action: RateAction, subject: string): Promise<RateAdmission>;
  reserve(attemptId: string, fingerprint: string): Promise<IntakeReservation>;
  settle(
    attemptId: string,
    charge: number | null,
    violation?: boolean,
  ): Promise<IntakeSettlement>;
  generate(
    apiKey: string,
    description: string,
    signal: AbortSignal,
  ): Promise<GeminiResult>;
}

const manual =
  "AI intake is temporarily unavailable. You can still enter your workload manually.";
const unreadable =
  "We couldn’t read that description. Enter your workload manually.";
const requestSchema = z.strictObject({
  description: z.string().refine((value) => value.trim().length > 0),
  disclosedTier: z.enum(["free", "paid"]).optional(),
});
const tokenCount = z.number().int().nonnegative().optional();
const usageSchema = z.object({
  total_input_tokens: tokenCount,
  total_output_tokens: tokenCount,
  total_thought_tokens: tokenCount,
  total_tokens: tokenCount,
  total_tool_use_tokens: tokenCount,
});

function settledUsage(value: unknown) {
  const parsed = usageSchema.safeParse(value);
  if (!parsed.success) return { charge: null, violation: false };
  const {
    total_input_tokens: input,
    total_output_tokens: output,
    total_thought_tokens: thought,
    total_tokens: total,
    total_tool_use_tokens: toolUse,
  } = parsed.data;
  const reportedOutput = (output ?? 0) + (thought ?? 0);
  if (
    (input ?? 0) > GEMINI_INPUT_LIMIT ||
    reportedOutput > GEMINI_OUTPUT_LIMIT ||
    (toolUse ?? 0) > 0
  ) {
    return { charge: null, violation: true };
  }
  if (input === undefined || output === undefined)
    return { charge: null, violation: false };
  const remaining = total === undefined ? undefined : total - input;
  if (remaining !== undefined && remaining < reportedOutput)
    return { charge: null, violation: false };
  // When the thought count is absent, charge all remaining measured tokens at the output rate.
  const billedOutput = thought === undefined ? remaining : reportedOutput;
  if (billedOutput === undefined || billedOutput > GEMINI_OUTPUT_LIMIT)
    return { charge: null, violation: false };
  return {
    charge: Math.ceil((3 * input + 25 * billedOutput) / 10),
    violation: false,
  };
}

async function callGemini(
  deps: IntakeDependencies,
  apiKey: string,
  description: string,
): Promise<GeminiResult> {
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<GeminiResult>((resolve) => {
      timer = setTimeout(() => {
        resolve({ kind: "timeout" });
        abort.abort();
      }, GEMINI_TIMEOUT_MS);
    });
    return await Promise.race([
      deps.generate(apiKey, description, abort.signal),
      deadline,
    ]);
  } catch {
    return { kind: "uncertain" };
  } finally {
    clearTimeout(timer);
  }
}

export function createIntakeHandler(deps: IntakeDependencies) {
  return (request: Request) =>
    handlePost(
      async () => {
        const { env } = deps;
        if (deps.env.GEMINI_ENABLED === "false") {
          throw new ApiFailure(503, "INTAKE_DISABLED", manual);
        }
        const config = getIntakeConfig(env);
        if (!config) throw new ApiFailure(503, "INTAKE_UNAVAILABLE", manual);
        requireSameOrigin(request, env);
        const key = requireIdempotencyKey(request);
        const body = await readJson(request, 24 * 1024, requestSchema);
        if ([...body.description].length > 3_000) {
          throw new ApiFailure(
            413,
            "DESCRIPTION_TOO_LONG",
            "Use at most 3,000 characters.",
          );
        }
        if (
          !intakeRegionAllowed(
            env,
            request.headers.get("x-vercel-ip-country"),
            config.tier,
          )
        ) {
          throw new ApiFailure(503, "INTAKE_REGION_UNAVAILABLE", manual);
        }
        if (
          body.disclosedTier !== undefined &&
          body.disclosedTier !== config.tier
        ) {
          throw new ApiFailure(
            409,
            "INTAKE_TIER_CHANGED",
            "The AI disclosure changed. Review it before submitting again.",
          );
        }
        const description = body.description.trim();
        await requireRateLimit(request, env, "intake", deps.admit);
        const fingerprint = digest(
          env.IP_HMAC_SECRET,
          `intake-${config.tier}`,
          description,
        );
        const admitted = await deps.reserve(key, fingerprint);
        if (admitted === "duplicate" || admitted === "conflict") {
          throw new ApiFailure(
            409,
            "INTAKE_IDEMPOTENCY_CONFLICT",
            "This intake request was already submitted.",
          );
        }
        if (admitted === "capped") {
          console.warn(
            "Gemini intake budget is capped. Review unresolved reservations.",
          );
        }
        if (admitted !== "reserved")
          throw new ApiFailure(503, "INTAKE_BUDGET_UNAVAILABLE", manual);

        const result = await callGemini(deps, config.apiKey, description);
        if (result.kind === "timeout")
          throw new ApiFailure(504, "INTAKE_TIMEOUT", unreadable);
        if (result.kind === "uncertain")
          throw new ApiFailure(502, "INTAKE_PROVIDER_FAILED", unreadable);
        if (result.kind === "quota") {
          try {
            const settlement = await deps.settle(key, 0);
            if (settlement !== "settled" && settlement !== "duplicate") {
              console.warn("Could not settle the Gemini intake quota refusal.");
            }
          } catch {
            console.warn("Could not settle the Gemini intake quota refusal.");
          }
          throw new ApiFailure(429, "INTAKE_PROVIDER_QUOTA", manual);
        }
        if (result.kind !== "terminal")
          throw new ApiFailure(502, "INTAKE_PROVIDER_FAILED", unreadable);
        const usage = settledUsage(result.usage);
        if (usage.violation) {
          await deps.settle(key, null, true);
          console.warn("Gemini usage exceeded the reserved intake bound.");
          throw new ApiFailure(503, "INTAKE_BUDGET_UNAVAILABLE", manual);
        }
        let settlement: IntakeSettlement | undefined;
        try {
          settlement = await deps.settle(key, usage.charge);
        } catch {
          console.warn(
            "Could not settle Gemini intake usage. Review the reservation.",
          );
        }
        if (settlement === "conflict" || settlement === "violation") {
          throw new ApiFailure(503, "INTAKE_BUDGET_UNAVAILABLE", manual);
        }
        if (
          settlement !== undefined &&
          usage.charge !== null &&
          usage.charge > 20_000
        )
          console.warn("Gemini intake settled above $0.02.");
        try {
          if (result.text === null) throw new Error("No structured output.");
          return json(parseIntakeOutput(result.text));
        } catch {
          if (settlement === undefined)
            throw new ApiFailure(503, "INTAKE_UNAVAILABLE", manual);
          throw new ApiFailure(502, "INTAKE_INVALID_OUTPUT", unreadable);
        }
      },
      () => new ApiFailure(503, "INTAKE_UNAVAILABLE", manual),
    );
}
