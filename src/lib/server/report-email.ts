import "server-only";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { z } from "zod";
import {
  DEFAULT_SUPPORT_EMAIL,
  getSupportEmail,
  TRANSACTIONAL_SENDER_EMAIL,
} from "../site-config";
import type { ServerEnv } from "./backend-http";
import type { EmailOutcome, EmailProvider } from "./lead-handler";

const subject = "Your Submeter report";
const messageIdSchema = z
  .string()
  .min(1)
  .max(255)
  .regex(/^[\x21-\x7e]+$/);
const brevoReceipt = z.object({ messageId: messageIdSchema });

function emailContent(url: string) {
  const href = url
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return {
    text: `View your Submeter report: ${url}\n\nAnyone with this link can view the report until it expires.`,
    html: `<!doctype html><html lang="en"><body><p>Your Submeter report is ready.</p><p><a href="${href}">View your Submeter report</a></p><p>Anyone with this link can view the report until it expires.</p></body></html>`,
  };
}

function deliveryStatus(status: number) {
  return status >= 400 && status < 500 && status !== 408 && status !== 409
    ? "failed"
    : "uncertain";
}

export async function sendReportEmail(
  provider: EmailProvider,
  email: string,
  url: string,
  env: ServerEnv,
): Promise<EmailOutcome> {
  const content = emailContent(url);
  const support = z.email().safeParse(getSupportEmail(env));
  const replyTo = support.success ? support.data : DEFAULT_SUPPORT_EMAIL;
  const signal = AbortSignal.timeout(8_000);
  try {
    if (provider === "ses") {
      const client = new SESv2Client({
        region: "ap-southeast-2",
        maxAttempts: 1,
      });
      try {
        const response = await client.send(
          new SendEmailCommand({
            FromEmailAddress: TRANSACTIONAL_SENDER_EMAIL,
            ReplyToAddresses: [replyTo],
            Destination: { ToAddresses: [email] },
            Content: {
              Simple: {
                Subject: { Data: subject, Charset: "UTF-8" },
                Body: {
                  Text: { Data: content.text, Charset: "UTF-8" },
                  Html: { Data: content.html, Charset: "UTF-8" },
                },
              },
            },
          }),
          { abortSignal: signal },
        );
        const receipt = messageIdSchema.safeParse(response.MessageId);
        return receipt.success
          ? { status: "accepted", messageId: receipt.data }
          : { status: "uncertain" };
      } finally {
        client.destroy();
      }
    }

    const apiKey = env.BREVO_API_KEY?.trim();
    if (!apiKey) return { status: "failed" };
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      redirect: "error",
      signal,
      body: JSON.stringify({
        sender: { email: TRANSACTIONAL_SENDER_EMAIL, name: "Submeter" },
        to: [{ email }],
        replyTo: { email: replyTo },
        subject,
        textContent: content.text,
        htmlContent: content.html,
      }),
    });
    if (!response.ok) return { status: deliveryStatus(response.status) };
    const receipt = brevoReceipt.safeParse(await response.json());
    return receipt.success
      ? { status: "accepted", messageId: receipt.data.messageId }
      : { status: "uncertain" };
  } catch (error) {
    if (error instanceof Error && error.name === "CredentialsProviderError")
      return { status: "failed" };
    if (
      error instanceof Error &&
      "$metadata" in error &&
      typeof error.$metadata === "object" &&
      error.$metadata !== null &&
      "httpStatusCode" in error.$metadata &&
      typeof error.$metadata.httpStatusCode === "number"
    ) {
      return { status: deliveryStatus(error.$metadata.httpStatusCode) };
    }
    return { status: "uncertain" };
  }
}
