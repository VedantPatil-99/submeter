"use client";

import { useId, useState, type FormEvent } from "react";
import { Mail, PhoneCall, Share2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  postLeadSubmission,
  postReportPublish,
  type PublishedReportRef,
} from "@/lib/api-client";
import {
  createClientId,
  createPublishPayload,
  type ValidatedWorkloadLine,
} from "@/lib/calculator-state";
import { describeCtaTier, type ReportViewData } from "@/lib/report-view";
import { CopyReportLink } from "./copy-report-link";

const SPEND_BAND_OPTIONS = [
  "Under $1,000 / month",
  "$1,000 - $5,000 / month",
  "$5,000 - $25,000 / month",
  "$25,000+ / month",
] as const;

function formatExpiryDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatRetryWindow(retryAfter?: number): string {
  if (!retryAfter || retryAfter <= 0) return "";
  if (retryAfter >= 60) {
    const mins = Math.ceil(retryAfter / 60);
    return ` Try again in about ${mins} ${mins === 1 ? "minute" : "minutes"}.`;
  }
  return ` Try again in ${retryAfter}s.`;
}

export interface ReportActionsPanelProps {
  readonly lines: readonly ValidatedWorkloadLine[];
  readonly estimate: ReportViewData["estimate"];
  readonly draftFingerprint: string;
  readonly publishKey: string;
  readonly publishedReport: PublishedReportRef | null;
  readonly isStale: boolean;
  readonly onPublished: (
    report: PublishedReportRef,
    fingerprint: string,
  ) => void;
}

export function ReportActionsPanel({
  lines,
  estimate,
  draftFingerprint,
  publishKey,
  publishedReport,
  isStale,
  onPublished,
}: ReportActionsPanelProps) {
  const baseId = useId();
  const emailHeadingId = `${baseId}-email-heading`;
  const emailInputId = `${baseId}-report-email`;
  const waitlistHeadingId = `${baseId}-waitlist-heading`;
  const waitlistEmailId = `${baseId}-waitlist-email`;
  const callHeadingId = `${baseId}-call-heading`;
  const callEmailId = `${baseId}-call-email`;
  const callCompanyId = `${baseId}-call-company`;
  const callRoleId = `${baseId}-call-role`;
  const callSpendBandId = `${baseId}-call-spend`;

  const cta = describeCtaTier(estimate);

  // Publish state
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [fallbackReportUrl, setFallbackReportUrl] = useState<string | null>(
    null,
  );

  // Report email state (in page memory only; never persisted)
  const [reportEmail, setReportEmail] = useState("");
  const [emailKey, setEmailKey] = useState<string>(() => createClientId());
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    kind: "success" | "pending" | "error";
    text: string;
  } | null>(null);

  // Price-drop waitlist state
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistKey, setWaitlistKey] = useState<string>(() =>
    createClientId(),
  );
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [waitlistStatus, setWaitlistStatus] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  // Meterline call request state
  const [callEmail, setCallEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [callKey, setCallKey] = useState<string>(() => createClientId());
  const [callBusy, setCallBusy] = useState(false);
  const [callStatus, setCallStatus] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const visibleShareUrl = publishedReport?.url ?? fallbackReportUrl;

  async function ensurePublishedReport(): Promise<PublishedReportRef | null> {
    if (isStale) {
      setPublishError(
        "Inputs changed since this estimate was calculated. Recalculate first before saving or emailing.",
      );
      return null;
    }

    if (publishedReport) {
      return publishedReport;
    }

    setPublishing(true);
    setPublishError(null);
    const payload = createPublishPayload(lines);
    const result = await postReportPublish(payload, publishKey);
    setPublishing(false);

    if (!result.ok) {
      setPublishError(
        `${result.message}${formatRetryWindow(result.retryAfter)}`,
      );
      return null;
    }

    onPublished(result.report, draftFingerprint);
    setFallbackReportUrl(result.report.url);
    return result.report;
  }

  async function handlePublishClick() {
    await ensurePublishedReport();
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = reportEmail.trim();
    if (!trimmedEmail) {
      setEmailStatus({
        kind: "error",
        text: "Enter the email address where you want the report link sent.",
      });
      return;
    }

    const ensured = await ensurePublishedReport();
    if (!ensured) {
      setEmailStatus({
        kind: "error",
        text: "Could not save the report snapshot before sending.",
      });
      return;
    }

    setEmailBusy(true);
    setEmailStatus(null);
    const res = await postLeadSubmission(
      {
        intent: "report_email",
        email: trimmedEmail,
        reportId: ensured.id,
        company: null,
        role: null,
        spendBand: null,
      },
      emailKey,
    );
    setEmailBusy(false);

    if (res.ok) {
      if (res.reportUrl) {
        setFallbackReportUrl(res.reportUrl);
      }
      setEmailStatus({
        kind: res.status === "email_pending" ? "pending" : "success",
        text:
          res.status === "email_pending"
            ? "Email delivery is pending confirmation. Your shareable report link above works immediately."
            : `Email requested to ${trimmedEmail.toLowerCase()}. Check your inbox for "Your Submeter report", or copy the link above right away.`,
      });
      return;
    }

    if (res.reportUrl) {
      setFallbackReportUrl(res.reportUrl);
    }

    // Rotate key on definitive failures or key conflicts so an explicit retry gets a fresh attempt.
    if (res.code === "EMAIL_FAILED" || res.status === 409) {
      setEmailKey(createClientId());
    }

    setEmailStatus({
      kind: "error",
      text: `${res.message}${formatRetryWindow(res.retryAfter)}`,
    });
  }

  async function handleWaitlistSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = waitlistEmail.trim();
    if (!trimmedEmail) {
      setWaitlistStatus({
        kind: "error",
        text: "Enter an email address to join the price-drop waitlist.",
      });
      return;
    }

    setWaitlistBusy(true);
    setWaitlistStatus(null);
    const res = await postLeadSubmission(
      {
        intent: "price_drop_waitlist",
        email: trimmedEmail,
        reportId: publishedReport?.id ?? null,
        company: null,
        role: null,
        spendBand: null,
      },
      waitlistKey,
    );
    setWaitlistBusy(false);

    if (res.ok) {
      setWaitlistStatus({
        kind: "success",
        text: `Price-drop waitlist interest saved for ${trimmedEmail.toLowerCase()}.`,
      });
      return;
    }

    if (res.status === 409) {
      setWaitlistKey(createClientId());
    }
    setWaitlistStatus({
      kind: "error",
      text: `${res.message}${formatRetryWindow(res.retryAfter)}`,
    });
  }

  async function handleCallSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = callEmail.trim();
    if (!trimmedEmail) {
      setCallStatus({
        kind: "error",
        text: "Enter your work email address to request a Meterline walkthrough.",
      });
      return;
    }

    const ensured = await ensurePublishedReport();
    if (!ensured) {
      setCallStatus({
        kind: "error",
        text: "Recalculate and save the report before requesting a call.",
      });
      return;
    }

    setCallBusy(true);
    setCallStatus(null);
    const res = await postLeadSubmission(
      {
        intent: "meterline_call",
        email: trimmedEmail,
        reportId: ensured.id,
        company: company.trim() || null,
        role: role.trim() || null,
        spendBand: spendBand.trim() || null,
      },
      callKey,
    );
    setCallBusy(false);

    if (res.ok) {
      setCallStatus({
        kind: "success",
        text: `Meterline call request recorded for ${trimmedEmail.toLowerCase()} with snapshot reference ${ensured.id.slice(0, 8)}.`,
      });
      return;
    }

    if (res.status === 409) {
      setCallKey(createClientId());
    }
    setCallStatus({
      kind: "error",
      text: `${res.message}${formatRetryWindow(res.retryAfter)}`,
    });
  }

  return (
    <div className="flex flex-col gap-5 border-t border-border pt-6">
      {/* Publish & Share Report Card */}
      <div className="rounded-xl border border-border bg-surface-subtle p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Share2 aria-hidden="true" className="size-4 text-primary" />
              <span>Save &amp; Share Report (90-day unlisted link)</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Publishes an immutable zero-PII snapshot of models, call and token
              volumes, lever assumptions, and calculated savings. Never includes
              email, company, role, spend band, or raw descriptions.
            </p>
          </div>

          <Button
            type="button"
            size="lg"
            disabled={publishing || isStale}
            onClick={handlePublishClick}
            className="touch-target shrink-0"
          >
            {publishing
              ? "Saving snapshot…"
              : publishedReport
                ? "Report saved"
                : "Save & Share Report"}
          </Button>
        </div>

        {publishError ? (
          <p
            role="alert"
            className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
          >
            {publishError}
          </p>
        ) : null}

        {visibleShareUrl ? (
          <div className="mt-4 flex flex-col gap-2.5 rounded-lg border border-primary/30 bg-card p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                Shareable report link (anyone with the link can view)
              </span>
              {publishedReport ? (
                <span className="font-mono tabular-nums">
                  Expires {formatExpiryDate(publishedReport.expiresAt)}
                </span>
              ) : null}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <a
                href={visibleShareUrl}
                className="min-w-0 break-all font-mono text-xs text-primary underline underline-offset-4 hover:text-accent-foreground"
              >
                {visibleShareUrl}
              </a>
              <CopyReportLink url={visibleShareUrl} />
            </div>
          </div>
        ) : null}
      </div>

      {/* Contextual Lead & Transactional Email Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Always-available Email this report */}
        <form
          onSubmit={handleEmailSubmit}
          aria-labelledby={emailHeadingId}
          noValidate
          className={`flex flex-col gap-3 rounded-xl border p-4 sm:p-5 ${
            cta.id === "save-share"
              ? "border-primary/40 bg-card"
              : "border-border bg-card"
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Mail aria-hidden="true" className="size-4 text-primary" />
            <h3 id={emailHeadingId}>Email this report</h3>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Sends one transactional email with your saved 90-day report link.
            Your email is never placed on the public report page or used for
            marketing.
          </p>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={emailInputId}
              className="text-xs font-medium text-foreground"
            >
              Recipient email <span aria-hidden="true">*</span>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id={emailInputId}
                name="reportEmail"
                type="email"
                autoComplete="email"
                required
                value={reportEmail}
                onChange={(event) => {
                  setReportEmail(event.target.value);
                  setEmailKey(createClientId());
                  if (emailStatus) setEmailStatus(null);
                }}
                placeholder="you@company.com"
                className="submeter-control h-10 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 text-base text-foreground sm:text-sm"
              />
              <Button
                type="submit"
                variant={cta.id === "save-share" ? "default" : "secondary"}
                disabled={emailBusy || publishing || isStale}
                className="touch-target shrink-0"
              >
                {emailBusy ? "Sending…" : "Email link"}
              </Button>
            </div>
          </div>

          {emailStatus ? (
            <div
              role={emailStatus.kind === "error" ? "alert" : "status"}
              className={`rounded-md border px-3 py-2 text-xs leading-relaxed ${
                emailStatus.kind === "error"
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : emailStatus.kind === "pending"
                    ? "border-note-border bg-note-surface text-foreground"
                    : "border-primary/25 bg-accent text-accent-foreground"
              }`}
            >
              <p>{emailStatus.text}</p>
              {emailStatus.kind === "error" && visibleShareUrl ? (
                <div className="mt-2 border-t border-destructive/20 pt-2">
                  <CopyReportLink
                    url={visibleShareUrl}
                    label="Copy saved link instead"
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </form>

        {/* Contextual primary CTA: Meterline call (> $1k) OR Price-drop waitlist */}
        {cta.id === "meterline-call" ? (
          <form
            onSubmit={handleCallSubmit}
            aria-labelledby={callHeadingId}
            noValidate
            className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-signal-surface p-4 sm:p-5"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <PhoneCall aria-hidden="true" className="size-4 text-signal" />
              <h3 id={callHeadingId}>Request a Meterline walkthrough</h3>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {cta.summary}
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1 sm:col-span-2">
                <label
                  htmlFor={callEmailId}
                  className="text-xs font-medium text-foreground"
                >
                  Work email <span aria-hidden="true">*</span>
                </label>
                <input
                  id={callEmailId}
                  name="callEmail"
                  type="email"
                  autoComplete="email"
                  required
                  value={callEmail}
                  onChange={(event) => {
                    setCallEmail(event.target.value);
                    setCallKey(createClientId());
                    if (callStatus) setCallStatus(null);
                  }}
                  placeholder="founder@company.com"
                  className="submeter-control h-10 w-full rounded-lg border border-input-border bg-input px-3 text-base text-foreground sm:text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor={callCompanyId}
                  className="text-xs font-medium text-foreground"
                >
                  Company (optional)
                </label>
                <input
                  id={callCompanyId}
                  name="company"
                  type="text"
                  maxLength={80}
                  value={company}
                  onChange={(event) => {
                    setCompany(event.target.value);
                    setCallKey(createClientId());
                  }}
                  placeholder="Acme AI"
                  className="submeter-control h-10 w-full rounded-lg border border-input-border bg-input px-3 text-base text-foreground sm:text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor={callRoleId}
                  className="text-xs font-medium text-foreground"
                >
                  Role (optional)
                </label>
                <input
                  id={callRoleId}
                  name="role"
                  type="text"
                  maxLength={80}
                  value={role}
                  onChange={(event) => {
                    setRole(event.target.value);
                    setCallKey(createClientId());
                  }}
                  placeholder="CTO / Founding Engineer"
                  className="submeter-control h-10 w-full rounded-lg border border-input-border bg-input px-3 text-base text-foreground sm:text-sm"
                />
              </div>

              <div className="flex flex-col gap-1 sm:col-span-2">
                <label
                  htmlFor={callSpendBandId}
                  className="text-xs font-medium text-foreground"
                >
                  Total monthly LLM spend band (optional)
                </label>
                <select
                  id={callSpendBandId}
                  name="spendBand"
                  value={spendBand}
                  onChange={(event) => {
                    setSpendBand(event.target.value);
                    setCallKey(createClientId());
                  }}
                  className="submeter-control h-10 w-full rounded-lg border border-input-border bg-input px-3 text-base text-foreground sm:text-sm"
                >
                  <option value="">Prefer not to say</option>
                  {SPEND_BAND_OPTIONS.map((band) => (
                    <option key={band} value={band}>
                      {band}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-1">
              <Button
                type="submit"
                disabled={callBusy || publishing || isStale}
                className="touch-target"
              >
                {callBusy ? "Submitting request…" : cta.submitLabel}
              </Button>
            </div>

            {callStatus ? (
              <p
                role={callStatus.kind === "error" ? "alert" : "status"}
                className={`rounded-md border px-3 py-2 text-xs leading-relaxed ${
                  callStatus.kind === "error"
                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                    : "border-primary/25 bg-accent text-accent-foreground"
                }`}
              >
                {callStatus.text}
              </p>
            ) : null}
          </form>
        ) : (
          <form
            onSubmit={handleWaitlistSubmit}
            aria-labelledby={waitlistHeadingId}
            noValidate
            className={`flex flex-col gap-3 rounded-xl border p-4 sm:p-5 ${
              cta.id === "price-drop"
                ? "border-primary/40 bg-card"
                : "border-border bg-card"
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Sparkles aria-hidden="true" className="size-4 text-primary" />
              <h3 id={waitlistHeadingId}>Join price-drop waitlist</h3>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {cta.id === "price-drop"
                ? cta.summary
                : "Records your interest if provider rate drops materially improve savings for this workload later."}
            </p>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={waitlistEmailId}
                className="text-xs font-medium text-foreground"
              >
                Email for waitlist interest <span aria-hidden="true">*</span>
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id={waitlistEmailId}
                  name="waitlistEmail"
                  type="email"
                  autoComplete="email"
                  required
                  value={waitlistEmail}
                  onChange={(event) => {
                    setWaitlistEmail(event.target.value);
                    setWaitlistKey(createClientId());
                    if (waitlistStatus) setWaitlistStatus(null);
                  }}
                  placeholder="you@company.com"
                  className="submeter-control h-10 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 text-base text-foreground sm:text-sm"
                />
                <Button
                  type="submit"
                  variant={cta.id === "price-drop" ? "default" : "outline"}
                  disabled={waitlistBusy}
                  className="touch-target shrink-0"
                >
                  {waitlistBusy ? "Saving…" : "Join waitlist"}
                </Button>
              </div>
            </div>

            {waitlistStatus ? (
              <p
                role={waitlistStatus.kind === "error" ? "alert" : "status"}
                className={`rounded-md border px-3 py-2 text-xs leading-relaxed ${
                  waitlistStatus.kind === "error"
                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                    : "border-primary/25 bg-accent text-accent-foreground"
                }`}
              >
                {waitlistStatus.text}
              </p>
            ) : null}
          </form>
        )}
      </div>
    </div>
  );
}
