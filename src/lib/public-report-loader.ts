import Decimal from "decimal.js-light";
import type { Metadata } from "next";
import { z } from "zod";
import { BRAND_LOCKUP, getCanonicalSiteUrl } from "./site-config";
import type { PublicReportDto } from "./public-report";
import { formatSavingsPercent, formatUsd } from "./report-view";

const uuidSchema = z.uuid();

export function isValidReportId(id: string): boolean {
  return uuidSchema.safeParse(id).success;
}

export async function loadPublicReportOrNotFound(
  id: string,
  readReport: (reportId: string) => Promise<PublicReportDto | null>,
  onNotFound: () => never,
): Promise<PublicReportDto> {
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    onNotFound();
  }
  const dto = await readReport(parsed.data.toLowerCase());
  if (!dto) {
    onNotFound();
  }
  return dto;
}

export function buildNotFoundReportMetadata(): Metadata {
  return {
    title: "Report not found",
    description:
      "This Submeter cost estimate could not be found or expired after 90 days.",
    robots: { index: false, follow: false },
  };
}

export function buildPublicReportMetadata(
  dto: PublicReportDto,
  canonicalOrigin: string = getCanonicalSiteUrl(),
): Metadata {
  const { estimate, workload, catalogCheckedOn } = dto.snapshot;
  const monthlySavings = new Decimal(estimate.monthlySavings);
  const currentMonthly = formatUsd(estimate.currentMonthly);
  const optimizedMonthly = formatUsd(estimate.optimizedMonthly);
  const savingsPct = formatSavingsPercent(
    estimate.currentMonthly,
    estimate.monthlySavings,
  );
  const lineCountLabel = `${workload.length} ${workload.length === 1 ? "workload" : "workloads"}`;

  const title = monthlySavings.gt(0)
    ? `Save ${formatUsd(estimate.annualSavings)}/yr (${savingsPct}) — Cost Report`
    : `Cost Report (${currentMonthly}/mo baseline) — ${BRAND_LOCKUP}`;

  const description = monthlySavings.gt(0)
    ? `Estimated from list prices across ${lineCountLabel}: reduce monthly spend from ${currentMonthly} to ${optimizedMonthly} (${formatUsd(estimate.monthlySavings)}/mo saved). Rates checked ${catalogCheckedOn}.`
    : `Estimated from list prices across ${lineCountLabel}: incumbent setup stays optimal at ${currentMonthly}/mo (${formatUsd(estimate.monthlySavings)} savings). Rates checked ${catalogCheckedOn}.`;

  const canonicalUrl = new URL(`/r/${dto.id}`, canonicalOrigin).href;
  const ogImageUrl = new URL(`/r/${dto.id}/opengraph-image`, canonicalOrigin)
    .href;
  const imageAlt = monthlySavings.gt(0)
    ? `${BRAND_LOCKUP} report: estimated ${formatUsd(estimate.annualSavings)} annual savings (${currentMonthly}/mo to ${optimizedMonthly}/mo)`
    : `${BRAND_LOCKUP} report: estimated ${currentMonthly}/mo baseline across ${lineCountLabel}`;

  return {
    title,
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "website",
      siteName: BRAND_LOCKUP,
      url: canonicalUrl,
      title,
      description,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: ogImageUrl, alt: imageAlt }],
    },
  };
}

export interface OgCardSummary {
  readonly annualSavings: string;
  readonly monthlySavings: string;
  readonly currentMonthly: string;
  readonly optimizedMonthly: string;
  readonly savingsPercent: string;
  readonly workloadCount: number;
  readonly checkedOn: string;
  readonly isZeroSavings: boolean;
  readonly hostLabel: string;
}

export function buildOgCardSummary(
  dto: PublicReportDto,
  canonicalOrigin: string = getCanonicalSiteUrl(),
): OgCardSummary {
  const { estimate, workload, catalogCheckedOn } = dto.snapshot;
  const monthlySavings = new Decimal(estimate.monthlySavings);
  let hostLabel = "submeter.dpdns.org";
  try {
    hostLabel = new URL(canonicalOrigin).host;
  } catch {
    hostLabel = "submeter.dpdns.org";
  }

  return {
    annualSavings: formatUsd(estimate.annualSavings),
    monthlySavings: formatUsd(estimate.monthlySavings),
    currentMonthly: formatUsd(estimate.currentMonthly),
    optimizedMonthly: formatUsd(estimate.optimizedMonthly),
    savingsPercent: formatSavingsPercent(
      estimate.currentMonthly,
      estimate.monthlySavings,
    ),
    workloadCount: workload.length,
    checkedOn: catalogCheckedOn,
    isZeroSavings: monthlySavings.lte(0),
    hostLabel,
  };
}
