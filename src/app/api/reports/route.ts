import { createReportHandler } from "../../../lib/server/report-handler";
import { admitRate, publishReport } from "../../../lib/server/supabase-store";

export const POST = createReportHandler({
  env: process.env,
  admit: admitRate,
  publish: publishReport,
});
