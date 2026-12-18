import "server-only";
import { cache } from "react";
import { isValidReportId } from "../public-report-loader";
import { readPublicReport } from "./supabase-store";

/** Deduplicate snapshot lookups between generateMetadata and page rendering within a request. */
export const getCachedPublicReport = cache(async (id: string) => {
  if (!isValidReportId(id)) return null;
  return readPublicReport(id.toLowerCase());
});
