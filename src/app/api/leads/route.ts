import { createLeadHandler } from "../../../lib/server/lead-handler";
import { sendReportEmail } from "../../../lib/server/report-email";
import {
  admitRate,
  claimLead,
  finishEmail,
} from "../../../lib/server/supabase-store";

export const runtime = "nodejs";
export const maxDuration = 30;

export const POST = createLeadHandler({
  env: process.env,
  admit: admitRate,
  claim: claimLead,
  finish: finishEmail,
  send: (provider, email, url) =>
    sendReportEmail(provider, email, url, process.env),
});
