import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicReportClient } from "@/components/public-report-client";
import {
  buildPublicReportMetadata,
  loadPublicReportOrNotFound,
} from "@/lib/public-report-loader";
import { getCachedPublicReport } from "@/lib/server/public-report-read";
import { getCanonicalSiteUrl, getSupportEmail } from "@/lib/site-config";

export async function generateMetadata({
  params,
}: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const report = await loadPublicReportOrNotFound(
    id,
    getCachedPublicReport,
    notFound,
  );
  return buildPublicReportMetadata(report, getCanonicalSiteUrl());
}

async function PublicReportContent({
  params,
}: Pick<PageProps<"/r/[id]">, "params">) {
  const { id } = await params;
  const report = await loadPublicReportOrNotFound(
    id,
    getCachedPublicReport,
    notFound,
  );
  const canonicalOrigin = getCanonicalSiteUrl();
  const canonicalUrl = new URL(`/r/${report.id}`, canonicalOrigin).href;
  const supportEmail = getSupportEmail();

  return (
    <PublicReportClient
      report={report}
      canonicalReportUrl={canonicalUrl}
      supportEmail={supportEmail}
    />
  );
}

function PublicReportSkeleton() {
  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="submeter-card flex flex-col gap-6 rounded-xl border border-border bg-card p-5 sm:p-8">
          <div className="h-24 rounded-lg bg-surface-subtle" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="h-28 rounded-lg bg-surface-subtle" />
            <div className="h-28 rounded-lg bg-accent/50" />
            <div className="h-28 rounded-lg bg-surface-subtle" />
          </div>
          <div className="h-72 rounded-lg bg-surface-subtle" />
        </div>
      </section>
    </main>
  );
}

export default function PublicReportPage({ params }: PageProps<"/r/[id]">) {
  return (
    <Suspense fallback={<PublicReportSkeleton />}>
      <PublicReportContent params={params} />
    </Suspense>
  );
}
