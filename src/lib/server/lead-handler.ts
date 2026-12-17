import { z } from "zod";
import {
  ApiFailure,
  digest,
  handlePost,
  idSchema,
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

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((value) =>
      [...value].every(
        (character) =>
          character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127,
      ),
    )
    .transform((value) => value || null)
    .nullable()
    .default(null);

const leadRequest = z
  .strictObject({
    intent: z.enum(["report_email", "price_drop_waitlist", "meterline_call"]),
    email: z
      .string()
      .trim()
      .max(254)
      .pipe(z.email())
      .transform((email) => email.toLowerCase()),
    reportId: idSchema
      .transform((id) => id.toLowerCase())
      .nullable()
      .default(null),
    company: optionalText(80),
    role: optionalText(80),
    spendBand: optionalText(40),
  })
  .refine(
    ({ intent, reportId }) =>
      intent === "price_drop_waitlist" || reportId !== null,
  );

export type LeadInput = z.infer<typeof leadRequest>;
export type EmailProvider = "ses" | "brevo";
export type EmailOutcome =
  | { status: "accepted"; messageId: string }
  | { status: "failed" | "uncertain" };
export type LeadClaim =
  | { status: "dispatch"; attemptId: string }
  | { status: "limited"; retryAfter: number }
  | {
      status:
        | "saved"
        | "off"
        | "pending"
        | "accepted"
        | "failed"
        | "uncertain"
        | "missing"
        | "conflict"
        | "ineligible";
    };

export interface LeadDependencies {
  env: ServerEnv;
  admit(action: RateAction, subject: string): Promise<RateAdmission>;
  claim(
    key: string,
    fingerprint: string,
    lead: LeadInput,
    recipient: string,
    provider: EmailProvider | null,
  ): Promise<LeadClaim>;
  finish(attemptId: string, outcome: EmailOutcome): Promise<boolean>;
  send(
    provider: EmailProvider,
    email: string,
    url: string,
  ): Promise<EmailOutcome>;
}

function emailProvider(env: ServerEnv): EmailProvider | null {
  const provider = env.EMAIL_PROVIDER ?? "ses";
  return provider === "ses" || provider === "brevo" ? provider : null;
}

function deliveryResponse(
  status: "accepted" | "failed" | "off" | "pending" | "uncertain",
  url: string | undefined,
) {
  if (status === "accepted")
    return json({ status: "email_requested", reportUrl: url });
  if (status === "failed") {
    throw new ApiFailure(
      502,
      "EMAIL_FAILED",
      "Email could not be sent. You can still copy the report link.",
      undefined,
      url,
    );
  }
  if (status === "off") {
    throw new ApiFailure(
      503,
      "EMAIL_OFF",
      "Email is unavailable. You can still copy the report link.",
      undefined,
      url,
    );
  }
  return json({ status: "email_pending", reportUrl: url }, 202);
}

export function createLeadHandler(deps: LeadDependencies) {
  return (request: Request) =>
    handlePost(async () => {
      const { env } = deps;
      requireSameOrigin(request, env);
      const key = requireIdempotencyKey(request);
      const lead = await readJson(request, 8 * 1024, leadRequest);
      await requireRateLimit(request, env, "lead", deps.admit);
      const url = lead.reportId ? reportUrl(lead.reportId, env) : undefined;
      const recipient = digest(env.EMAIL_HMAC_SECRET, "recipient", lead.email);
      const fingerprint = digest(
        env.EMAIL_HMAC_SECRET,
        "lead",
        JSON.stringify(lead),
      );
      const provider =
        lead.intent === "report_email" ? emailProvider(env) : null;
      const claim = await deps.claim(
        key,
        fingerprint,
        lead,
        recipient,
        provider,
      );
      switch (claim.status) {
        case "missing":
          throw new ApiFailure(
            404,
            "REPORT_NOT_FOUND",
            "This report is missing or expired.",
          );
        case "conflict":
          throw new ApiFailure(
            409,
            "LEAD_IDEMPOTENCY_CONFLICT",
            "This action key already refers to another request.",
          );
        case "ineligible":
          throw new ApiFailure(
            400,
            "CALL_NOT_ELIGIBLE",
            "This report is outside the Meterline call range.",
          );
        case "limited":
          throw new ApiFailure(
            429,
            "EMAIL_RATE_LIMITED",
            "Email is temporarily limited. You can still copy the report link.",
            claim.retryAfter,
            url,
          );
        case "saved":
          return json({ status: "saved" });
        case "dispatch": {
          if (!url || !provider) return deliveryResponse("pending", url);
          const outcome = await deps
            .send(provider, lead.email, url)
            .catch(() => ({ status: "uncertain" }) as const);
          let saved: boolean;
          try {
            saved = await deps.finish(claim.attemptId, outcome);
          } catch {
            saved = false;
          }
          if (outcome.status === "accepted" && !saved) {
            console.warn("Could not record the provider's email acceptance.");
            return deliveryResponse("accepted", url);
          }
          return deliveryResponse(saved ? outcome.status : "pending", url);
        }
        default:
          return deliveryResponse(claim.status, url);
      }
    });
}
