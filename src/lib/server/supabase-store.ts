import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { toPublicReportDto, type ReportSnapshot } from "../public-report";
import { idSchema, unavailable, type RateAction } from "./backend-http";
import type { EmailOutcome, EmailProvider, LeadInput } from "./lead-handler";

const admission = z.discriminatedUnion("status", [
  z.object({ status: z.literal("allowed") }),
  z.object({
    status: z.literal("limited"),
    retryAfter: z.number().int().positive(),
  }),
]);
const reservation = z.enum([
  "reserved",
  "duplicate",
  "conflict",
  "capped",
  "paused",
]);
const settlement = z.enum(["settled", "duplicate", "conflict", "violation"]);
const publication = z.union([
  z.object({
    status: z.enum(["created", "replayed"]),
    id: idSchema,
    expiresAt: z.iso.datetime({ offset: true }),
  }),
  z.object({ status: z.enum(["conflict", "missing"]) }),
]);
const claim = z.union([
  z.object({ status: z.literal("dispatch"), attemptId: idSchema }),
  z.object({
    status: z.literal("limited"),
    retryAfter: z.number().int().positive(),
  }),
  z.object({
    status: z.enum([
      "saved",
      "off",
      "pending",
      "accepted",
      "failed",
      "uncertain",
      "missing",
      "conflict",
      "ineligible",
    ]),
  }),
]);

let client: SupabaseClient | undefined;

function database() {
  if (client) return client;
  const url = process.env.SUPABASE_URL?.trim();
  const secret =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !secret) throw unavailable();
  const address = new URL(url);
  if (address.protocol !== "https:" && process.env.NODE_ENV !== "development")
    throw unavailable();

  client = createClient(url, secret, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => {
        const timeout = AbortSignal.timeout(4_000);
        const signal = init?.signal
          ? AbortSignal.any([init.signal, timeout])
          : timeout;
        return fetch(input, {
          ...init,
          signal,
          cache: "no-store",
          redirect: "error",
        });
      },
    },
  });
  return client;
}

async function rpc(
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const { data, error } = await database().rpc(name, args);
  if (error) throw unavailable();
  return data;
}

export async function admitRate(action: RateAction, subject: string) {
  return admission.parse(
    await rpc("admit_rate", { p_action: action, p_subject: subject }),
  );
}

export async function reserveIntake(attemptId: string, fingerprint: string) {
  return reservation.parse(
    await rpc("reserve_intake", {
      p_attempt_id: attemptId,
      p_fingerprint: fingerprint,
    }),
  );
}

export async function settleIntake(
  attemptId: string,
  charge: number | null,
  violation = false,
) {
  return settlement.parse(
    await rpc("settle_intake", {
      p_attempt_id: attemptId,
      p_charge: charge,
      p_violation: violation,
    }),
  );
}

export async function publishReport(
  key: string,
  fingerprint: string,
  snapshot: ReportSnapshot,
) {
  return publication.parse(
    await rpc("publish_report", {
      p_key: key,
      p_fingerprint: fingerprint,
      p_snapshot: snapshot,
      p_cta: snapshot.estimate.cta,
    }),
  );
}

export async function readPublicReport(id: string) {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return null;
  return toPublicReportDto(await rpc("read_report", { p_id: parsed.data }));
}

export async function claimLead(
  key: string,
  fingerprint: string,
  lead: LeadInput,
  recipient: string,
  provider: EmailProvider | null,
) {
  return claim.parse(
    await rpc("submit_lead", {
      p_key: key,
      p_fingerprint: fingerprint,
      p_intent: lead.intent,
      p_email: lead.email,
      p_report_id: lead.reportId,
      p_company: lead.company,
      p_role: lead.role,
      p_spend_band: lead.spendBand,
      p_recipient: recipient,
      p_provider: provider,
    }),
  );
}

export async function finishEmail(attemptId: string, outcome: EmailOutcome) {
  return z.boolean().parse(
    await rpc("finish_email", {
      p_attempt_id: attemptId,
      p_status: outcome.status,
      p_message_id: outcome.status === "accepted" ? outcome.messageId : null,
    }),
  );
}
