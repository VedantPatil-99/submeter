import { ImageResponse } from "next/og";
import {
  buildOgCardSummary,
  isValidReportId,
} from "@/lib/public-report-loader";
import { getCachedPublicReport } from "@/lib/server/public-report-read";
import { BRAND_LOCKUP, getCanonicalSiteUrl } from "@/lib/site-config";

export const alt = "Submeter by Meterline LLM cost optimization report card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function renderFallbackCard(hostLabel: string) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#f6f6f2",
        color: "#141918",
        padding: "56px 64px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              backgroundColor: "#0b6b4d",
            }}
          />
          <span>{BRAND_LOCKUP}</span>
        </div>
        <div
          style={{
            fontSize: 20,
            color: "#46504d",
          }}
        >
          Free LLM API Cost Estimator
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        }}
      >
        <div
          style={{
            fontSize: 56,
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
          }}
        >
          Find where your LLM bill can shrink
        </div>
        <div
          style={{
            fontSize: 26,
            color: "#46504d",
            lineHeight: 1.35,
          }}
        >
          This saved report link is unavailable or expired after 90 days. Run a
          deterministic audit with official provider list prices.
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "2px solid #d2d7d1",
          paddingTop: "24px",
          fontSize: 22,
          color: "#46504d",
        }}
      >
        <span>Estimated from list prices · Zero PII</span>
        <span style={{ color: "#0b6b4d", fontWeight: 700 }}>{hostLabel}</span>
      </div>
    </div>,
    { ...size },
  );
}

export default async function Image({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  const { id } = await params;
  const canonicalOrigin = getCanonicalSiteUrl();
  let hostLabel = "submeter.dpdns.org";
  try {
    hostLabel = new URL(canonicalOrigin).host;
  } catch {
    hostLabel = "submeter.dpdns.org";
  }

  let summary = null;
  if (isValidReportId(id)) {
    try {
      const report = await getCachedPublicReport(id);
      if (report) {
        summary = buildOgCardSummary(report, canonicalOrigin);
      }
    } catch {
      summary = null;
    }
  }

  if (!summary) {
    return renderFallbackCard(hostLabel);
  }

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#f6f6f2",
        color: "#141918",
        padding: "54px 64px",
      }}
    >
      {/* Top brand bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              backgroundColor: "#0b6b4d",
            }}
          />
          <span>{BRAND_LOCKUP}</span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            backgroundColor: "#e1efe9",
            color: "#094f39",
            borderRadius: 999,
            padding: "8px 18px",
            fontSize: 20,
            fontWeight: 600,
          }}
        >
          {summary.workloadCount}{" "}
          {summary.workloadCount === 1 ? "workload" : "workloads"} · Zero PII
        </div>
      </div>

      {/* Hero metric */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <div
          style={{
            fontSize: 24,
            color: "#46504d",
            fontWeight: 600,
          }}
        >
          {summary.isZeroSavings
            ? "Estimated annual savings (incumbent already optimal)"
            : "Estimated annual savings"}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "24px",
          }}
        >
          <span
            style={{
              fontSize: 88,
              fontWeight: 700,
              color: summary.isZeroSavings ? "#141918" : "#0b6b4d",
              letterSpacing: "-0.03em",
              lineHeight: 1,
            }}
          >
            {summary.isZeroSavings ? "$0.00" : `${summary.annualSavings}/yr`}
          </span>
          {!summary.isZeroSavings ? (
            <span
              style={{
                fontSize: 34,
                fontWeight: 700,
                color: "#094f39",
              }}
            >
              ({summary.savingsPercent} saved)
            </span>
          ) : null}
        </div>
      </div>

      {/* Monthly spend comparison row */}
      <div
        style={{
          display: "flex",
          gap: "24px",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#ffffff",
            border: "2px solid #d2d7d1",
            borderRadius: 16,
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: 18, color: "#46504d" }}>
            Current monthly baseline
          </span>
          <span style={{ fontSize: 34, fontWeight: 700, marginTop: 6 }}>
            {summary.currentMonthly}/mo
          </span>
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#e1efe9",
            border: "2px solid #0b6b4d",
            borderRadius: 16,
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: 18, color: "#094f39" }}>
            Optimized monthly spend
          </span>
          <span
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: "#094f39",
              marginTop: 6,
            }}
          >
            {summary.optimizedMonthly}/mo
          </span>
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#ffffff",
            border: "2px solid #d2d7d1",
            borderRadius: 16,
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: 18, color: "#46504d" }}>
            Monthly savings
          </span>
          <span
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: "#0b6b4d",
              marginTop: 6,
            }}
          >
            {summary.monthlySavings}/mo
          </span>
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "2px solid #d2d7d1",
          paddingTop: "20px",
          fontSize: 20,
          color: "#46504d",
        }}
      >
        <span>
          Estimated from list prices · Snapshot checked {summary.checkedOn}
        </span>
        <span style={{ color: "#0b6b4d", fontWeight: 700 }}>
          {summary.hostLabel}
        </span>
      </div>
    </div>,
    { ...size },
  );
}
