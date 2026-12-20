import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicReport } from "@/components/public-report";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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
    <PublicReport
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
        <Card className="submeter-card flex flex-col gap-6 border border-border p-5 shadow-none ring-0 sm:p-8">
          <Skeleton className="h-24 rounded-lg bg-surface-subtle" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 rounded-lg bg-surface-subtle" />
            <Skeleton className="h-28 rounded-lg bg-accent/50" />
            <Skeleton className="h-28 rounded-lg bg-surface-subtle" />
          </div>
          <Skeleton className="h-72 rounded-lg bg-surface-subtle" />
        </Card>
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
