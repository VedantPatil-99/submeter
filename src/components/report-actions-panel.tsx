"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Mail, PhoneCall, Share2, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  postLeadSubmission,
  postReportPublish,
  type LeadSubmissionPayload,
  type PublishedReportRef,
} from "@/lib/api-client";
import {
  createClientId,
  createPublishPayload,
  type ValidatedWorkloadLine,
} from "@/lib/calculator-state";
import { describeCtaTier, type ReportViewData } from "@/lib/report-view";
import { AuditTrace } from "./audit-trace";
import { CopyReportLink } from "./copy-report-link";

const SPEND_BAND_OPTIONS = [
  "Under $1,000 / month",
  "$1,000 - $5,000 / month",
  "$5,000 - $25,000 / month",
  "$25,000+ / month",
] as const;

const SPEND_BAND_EMPTY_VALUE = "__prefer_not_to_say__";

const SPEND_BAND_ITEMS = [
  { label: "Prefer not to say", value: SPEND_BAND_EMPTY_VALUE },
  ...SPEND_BAND_OPTIONS.map((band) => ({ label: band, value: band })),
];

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

type LeadStatus = { kind: "success" | "pending" | "error"; text: string };

function useLeadStatus(publishKey: string) {
  const [notice, setNotice] = useState<{
    publishKey: string;
    status: LeadStatus;
  } | null>(null);
  const status = notice?.publishKey === publishKey ? notice.status : null;
  const setStatus = (next: LeadStatus | null) => {
    setNotice(next && { publishKey, status: next });
  };
  return [status, setStatus] as const;
}

export interface ReportActionsPanelProps {
  readonly lines: readonly ValidatedWorkloadLine[];
  readonly estimate: ReportViewData["estimate"];
  readonly publishKey: string;
  readonly publishedReport: PublishedReportRef | null;
  readonly isStale: boolean;
  readonly onPublished: (report: PublishedReportRef, key: string) => void;
}

export function ReportActionsPanel({
  lines,
  estimate,
  publishKey,
  publishedReport,
  isStale,
  onPublished,
}: ReportActionsPanelProps) {
  const baseId = useId();
  const shareCardId = `${baseId}-share`;
  const shareDisclosureId = `${baseId}-share-disclosure`;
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
  const leadKeys = useRef(
    new Map<
      LeadSubmissionPayload["intent"],
      { payload: string; key: string }
    >(),
  );

  // Publish state
  const [publication, setPublication] = useState<{
    key: string;
    error?: string;
  } | null>(null);
  const activePublication =
    publication?.key === publishKey ? publication : null;
  const publishError = activePublication?.error;
  const publishing = activePublication !== null && publishError === undefined;

  // Report email state (in page memory only; never persisted)
  const [reportEmail, setReportEmail] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailStatus, setEmailStatus] = useLeadStatus(publishKey);

  // Price-drop waitlist state
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [waitlistStatus, setWaitlistStatus] = useLeadStatus(publishKey);

  // Meterline call request state
  const [callEmail, setCallEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [callBusy, setCallBusy] = useState(false);
  const [callStatus, setCallStatus] = useLeadStatus(publishKey);

  const visibleShareUrl = publishedReport?.url;

  async function submitLead(payload: LeadSubmissionPayload) {
    const fingerprint = JSON.stringify({
      ...payload,
      email: payload.email.toLowerCase(),
    });
    const previous = leadKeys.current.get(payload.intent);
    const key =
      previous?.payload === fingerprint ? previous.key : createClientId();
    leadKeys.current.set(payload.intent, { payload: fingerprint, key });

    const result = await postLeadSubmission(payload, key);
    if (
      !result.ok &&
      (result.code === "EMAIL_FAILED" || result.status === 409) &&
      leadKeys.current.get(payload.intent)?.key === key
    ) {
      leadKeys.current.delete(payload.intent);
    }
    return result;
  }

  async function ensurePublishedReport(): Promise<PublishedReportRef | null> {
    if (isStale) {
      setPublication({
        key: publishKey,
        error:
          "Inputs changed since this estimate was calculated. Recalculate first before saving or emailing.",
      });
      return null;
    }

    if (publishedReport) {
      return publishedReport;
    }

    setPublication({ key: publishKey });
    const payload = createPublishPayload(lines);
    const result = await postReportPublish(payload, publishKey);
    setPublication((current) => {
      if (current?.key !== publishKey) return current;
      return result.ok
        ? null
        : {
            key: publishKey,
            error: `${result.message}${formatRetryWindow(result.retryAfter)}`,
          };
    });

    if (!result.ok) {
      return null;
    }

    onPublished(result.report, publishKey);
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
    const res = await submitLead({
      intent: "report_email",
      email: trimmedEmail,
      reportId: ensured.id,
      company: null,
      role: null,
      spendBand: null,
    });
    setEmailBusy(false);

    if (res.ok) {
      setEmailStatus({
        kind: res.status === "email_pending" ? "pending" : "success",
        text:
          res.status === "email_pending"
            ? "Email delivery is pending confirmation. Your shareable report link above works immediately."
            : `Email requested to ${trimmedEmail.toLowerCase()}. Check your inbox for "Your Submeter report", or copy the link above right away.`,
      });
      return;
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
    const res = await submitLead({
      intent: "price_drop_waitlist",
      email: trimmedEmail,
      reportId: publishedReport?.id ?? null,
      company: null,
      role: null,
      spendBand: null,
    });
    setWaitlistBusy(false);

    if (res.ok) {
      setWaitlistStatus({
        kind: "success",
        text: `Price-drop waitlist interest saved for ${trimmedEmail.toLowerCase()}.`,
      });
      return;
    }

    setWaitlistStatus({
      kind: "error",
      text: `${res.message}${formatRetryWindow(res.retryAfter)}`,
    });
  }

  async function handleCallSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!publishedReport || isStale) {
      setCallStatus({
        kind: "error",
        text: "Create a share link for this estimate before requesting a call.",
      });
      return;
    }
    const trimmedEmail = callEmail.trim();
    if (!trimmedEmail) {
      setCallStatus({
        kind: "error",
        text: "Enter your work email address to request a Meterline walkthrough.",
      });
      return;
    }

    setCallBusy(true);
    setCallStatus(null);
    const res = await submitLead({
      intent: "meterline_call",
      email: trimmedEmail,
      reportId: publishedReport.id,
      company: company.trim() || null,
      role: role.trim() || null,
      spendBand: spendBand.trim() || null,
    });
    setCallBusy(false);

    if (res.ok) {
      setCallStatus({
        kind: "success",
        text: `Meterline call request recorded for ${trimmedEmail.toLowerCase()} with snapshot reference ${publishedReport.id.slice(0, 8)}.`,
      });
      return;
    }

    setCallStatus({
      kind: "error",
      text: `${res.message}${formatRetryWindow(res.retryAfter)}`,
    });
  }

  return (
    <section
      id="report-actions"
      aria-label="Share, email, and follow-up options"
      className="audit-edge flex min-w-0 flex-col gap-4 border-t border-border pt-5"
    >
      <div>
        <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
          Share &amp; follow up
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Keep a copy of this estimate or send it to someone reviewing the bill
          with you.
        </p>
      </div>
      <Card className="submeter-card grid min-w-0 gap-0 border border-border py-0 shadow-none ring-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
        {/* Publish & Share Report Card */}
        <div
          id={shareCardId}
          className="landing-hero relative isolate min-w-0 overflow-hidden rounded-t-xl border-b border-border p-4 sm:p-6 lg:rounded-tr-none lg:rounded-bl-xl lg:border-r lg:border-b-0"
        >
          <div
            aria-hidden="true"
            className="audit-grid pointer-events-none absolute inset-0 -z-10 text-primary opacity-12"
          />
          <div className="flex min-w-0 flex-col items-start gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Share2 aria-hidden="true" className="size-4 text-primary" />
                <span>Unlisted report link</span>
              </div>
              <p
                id={shareDisclosureId}
                className="mt-2 max-w-[44ch] text-sm leading-relaxed text-muted-foreground"
              >
                Anyone with the link can see model names, task categories,
                volumes, assumptions, and savings for 90 days. Contact details
                and raw descriptions stay private.
              </p>
            </div>

            <Button
              type="button"
              size="lg"
              disabled={publishing || isStale}
              aria-describedby={shareDisclosureId}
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
            <Alert
              variant="destructive"
              className="mt-3 border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium"
            >
              <AlertDescription className="text-xs text-destructive">
                {publishError}
              </AlertDescription>
            </Alert>
          ) : null}

          {visibleShareUrl ? (
            <div className="mt-4 flex flex-col gap-2.5 rounded-lg border border-primary/30 bg-card p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Shareable report link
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
          ) : (
            <AuditTrace
              variant="share"
              className="pointer-events-none mt-5 ml-auto hidden h-auto w-56 text-signal sm:block"
            />
          )}
        </div>

        {/* Contextual Lead & Transactional Email Grid */}
        <div className="min-w-0 divide-y divide-border">
          {/* Always-available Email this report */}
          <form
            onSubmit={handleEmailSubmit}
            aria-labelledby={emailHeadingId}
            noValidate
            className="flex min-w-0 flex-col gap-3 p-4 sm:p-6"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Mail aria-hidden="true" className="size-4 text-primary" />
              <h3 id={emailHeadingId}>Email this report</h3>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Creates a link if needed and sends one report email. Your address
              stays private.
            </p>

            <Field className="gap-1.5">
              <FieldLabel
                htmlFor={emailInputId}
                className="text-xs font-medium text-foreground"
              >
                Recipient email <span aria-hidden="true">*</span>
              </FieldLabel>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id={emailInputId}
                  name="reportEmail"
                  type="email"
                  autoComplete="email"
                  required
                  value={reportEmail}
                  onChange={(event) => {
                    setReportEmail(event.target.value);
                    if (emailStatus) setEmailStatus(null);
                  }}
                  placeholder="you@company.com"
                />
                <Button
                  type="submit"
                  variant={cta.id === "save-share" ? "default" : "secondary"}
                  disabled={emailBusy || publishing || isStale}
                  aria-describedby={shareDisclosureId}
                  className="touch-target shrink-0"
                >
                  {emailBusy ? "Sending…" : "Email link"}
                </Button>
              </div>
            </Field>

            {emailStatus ? (
              <Alert
                role={emailStatus.kind === "error" ? "alert" : "status"}
                variant={
                  emailStatus.kind === "error" ? "destructive" : "default"
                }
                className={`px-3 py-2 text-xs leading-relaxed ${
                  emailStatus.kind === "error"
                    ? "border-destructive/30 bg-destructive/10"
                    : emailStatus.kind === "pending"
                      ? "border-note-border bg-note-surface text-foreground"
                      : "border-primary/25 bg-accent text-accent-foreground"
                }`}
              >
                <AlertDescription
                  className={`text-xs leading-relaxed ${
                    emailStatus.kind === "error"
                      ? "text-destructive"
                      : emailStatus.kind === "pending"
                        ? "text-foreground"
                        : "text-accent-foreground"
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
                </AlertDescription>
              </Alert>
            ) : null}
          </form>

          {/* Contextual primary CTA: Meterline call (> $1k) OR Price-drop waitlist */}
          {cta.id === "meterline-call" ? (
            <form
              onSubmit={handleCallSubmit}
              aria-labelledby={callHeadingId}
              noValidate
              className="flex min-w-0 flex-col gap-3 rounded-b-xl bg-signal-surface p-4 sm:p-6 lg:rounded-bl-none"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <PhoneCall aria-hidden="true" className="size-4 text-signal" />
                <h3 id={callHeadingId}>Request a Meterline walkthrough</h3>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Self-serve savings exceed $1,000/mo. Ask about committed rates.
              </p>
              {!publishedReport ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <a
                    href={`#${shareCardId}`}
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    Create a share link
                  </a>{" "}
                  to attach this estimate to your call request.
                </p>
              ) : null}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field className="gap-1 sm:col-span-2">
                  <FieldLabel
                    htmlFor={callEmailId}
                    className="text-xs font-medium text-foreground"
                  >
                    Work email <span aria-hidden="true">*</span>
                  </FieldLabel>
                  <Input
                    id={callEmailId}
                    name="callEmail"
                    type="email"
                    autoComplete="email"
                    required
                    value={callEmail}
                    onChange={(event) => {
                      setCallEmail(event.target.value);
                      if (callStatus) setCallStatus(null);
                    }}
                    placeholder="founder@company.com"
                  />
                </Field>

                <Field className="gap-1">
                  <FieldLabel
                    htmlFor={callCompanyId}
                    className="text-xs font-medium text-foreground"
                  >
                    Company (optional)
                  </FieldLabel>
                  <Input
                    id={callCompanyId}
                    name="company"
                    type="text"
                    maxLength={80}
                    value={company}
                    onChange={(event) => {
                      setCompany(event.target.value);
                    }}
                    placeholder="Acme AI"
                  />
                </Field>

                <Field className="gap-1">
                  <FieldLabel
                    htmlFor={callRoleId}
                    className="text-xs font-medium text-foreground"
                  >
                    Role (optional)
                  </FieldLabel>
                  <Input
                    id={callRoleId}
                    name="role"
                    type="text"
                    maxLength={80}
                    value={role}
                    onChange={(event) => {
                      setRole(event.target.value);
                    }}
                    placeholder="CTO / Founding Engineer"
                  />
                </Field>

                <Field className="gap-1 sm:col-span-2">
                  <FieldLabel
                    htmlFor={callSpendBandId}
                    className="text-xs font-medium text-foreground"
                  >
                    Total monthly LLM spend band (optional)
                  </FieldLabel>
                  <Select
                    name="spendBand"
                    items={SPEND_BAND_ITEMS}
                    value={spendBand || SPEND_BAND_EMPTY_VALUE}
                    onValueChange={(nextValue) => {
                      setSpendBand(
                        !nextValue || nextValue === SPEND_BAND_EMPTY_VALUE
                          ? ""
                          : nextValue,
                      );
                    }}
                  >
                    <SelectTrigger id={callSpendBandId} className="w-full">
                      <SelectValue placeholder="Prefer not to say" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {SPEND_BAND_ITEMS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={
                    callBusy || publishing || isStale || !publishedReport
                  }
                  className="touch-target"
                >
                  {callBusy ? "Submitting request…" : cta.submitLabel}
                </Button>
              </div>

              {callStatus ? (
                <Alert
                  role={callStatus.kind === "error" ? "alert" : "status"}
                  variant={
                    callStatus.kind === "error" ? "destructive" : "default"
                  }
                  className={`px-3 py-2 text-xs leading-relaxed ${
                    callStatus.kind === "error"
                      ? "border-destructive/30 bg-destructive/10"
                      : "border-primary/25 bg-accent text-accent-foreground"
                  }`}
                >
                  <AlertDescription
                    className={`text-xs leading-relaxed ${
                      callStatus.kind === "error"
                        ? "text-destructive"
                        : "text-accent-foreground"
                    }`}
                  >
                    {callStatus.text}
                  </AlertDescription>
                </Alert>
              ) : null}
            </form>
          ) : (
            <form
              onSubmit={handleWaitlistSubmit}
              aria-labelledby={waitlistHeadingId}
              noValidate
              className="flex min-w-0 flex-col gap-3 p-4 sm:p-6"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles aria-hidden="true" className="size-4 text-primary" />
                <h3 id={waitlistHeadingId}>Join price-drop waitlist</h3>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {cta.id === "price-drop"
                  ? "Savings are under $50/mo at current rates. Register interest in future price drops."
                  : "Register interest in future price drops for this workload."}
              </p>

              <Field className="gap-1.5">
                <FieldLabel
                  htmlFor={waitlistEmailId}
                  className="text-xs font-medium text-foreground"
                >
                  Email for waitlist interest <span aria-hidden="true">*</span>
                </FieldLabel>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id={waitlistEmailId}
                    name="waitlistEmail"
                    type="email"
                    autoComplete="email"
                    required
                    value={waitlistEmail}
                    onChange={(event) => {
                      setWaitlistEmail(event.target.value);
                      if (waitlistStatus) setWaitlistStatus(null);
                    }}
                    placeholder="you@company.com"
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
              </Field>

              {waitlistStatus ? (
                <Alert
                  role={waitlistStatus.kind === "error" ? "alert" : "status"}
                  variant={
                    waitlistStatus.kind === "error" ? "destructive" : "default"
                  }
                  className={`px-3 py-2 text-xs leading-relaxed ${
                    waitlistStatus.kind === "error"
                      ? "border-destructive/30 bg-destructive/10"
                      : "border-primary/25 bg-accent text-accent-foreground"
                  }`}
                >
                  <AlertDescription
                    className={`text-xs leading-relaxed ${
                      waitlistStatus.kind === "error"
                        ? "text-destructive"
                        : "text-accent-foreground"
                    }`}
                  >
                    {waitlistStatus.text}
                  </AlertDescription>
                </Alert>
              ) : null}
            </form>
          )}
        </div>
      </Card>
    </section>
  );
}
