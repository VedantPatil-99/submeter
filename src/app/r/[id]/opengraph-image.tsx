import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { parseOgThemeFromCss, type OgThemePalette } from "@/lib/og-theme";
import {
  buildOgCardSummary,
  isValidReportId,
} from "@/lib/public-report-loader";
import { getCachedPublicReport } from "@/lib/server/public-report-read";
import { BRAND_LOCKUP, getCanonicalSiteUrl } from "@/lib/site-config";

export const alt = "Submeter by Meterline LLM cost optimization report card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const globalsCssPromise = readFile(
  join(process.cwd(), "src", "app", "globals.css"),
  "utf8",
).catch(() => "");

async function loadThemePalette(): Promise<OgThemePalette> {
  const css = await globalsCssPromise;
  return parseOgThemeFromCss(css);
}

function renderFallbackCard(hostLabel: string, theme: OgThemePalette) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: theme.background,
        color: theme.foreground,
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
            gap: "12px",
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          <svg width="28" height="28" viewBox="0 0 256 256">
            <path
              fill={theme.auditInk}
              d="M 60 24 H 220 V 64 H 76 V 108 H 128 L 88 148 H 36 V 48 Z"
            />
            <path
              fill={theme.primary}
              d="M 196 232 H 36 V 192 H 180 V 148 H 128 L 168 108 H 220 V 208 Z"
            />
          </svg>
          <span>{BRAND_LOCKUP}</span>
        </div>
        <div
          style={{
            fontSize: 20,
            color: theme.mutedForeground,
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
            color: theme.mutedForeground,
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
          borderTop: `2px solid ${theme.border}`,
          paddingTop: "24px",
          fontSize: 22,
          color: theme.mutedForeground,
        }}
      >
        <span>Estimated from list prices · Zero PII</span>
        <span style={{ color: theme.primary, fontWeight: 700 }}>
          {hostLabel}
        </span>
      </div>
    </div>,
    { ...size, status: 404, headers: { "Cache-Control": "no-store" } },
  );
}

export default async function Image({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  const [{ id }, theme] = await Promise.all([params, loadThemePalette()]);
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
      return new Response("Report temporarily unavailable.", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }
  }

  if (!summary) {
    return renderFallbackCard(hostLabel, theme);
  }

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: theme.background,
        color: theme.foreground,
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
            gap: "12px",
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          <svg width="28" height="28" viewBox="0 0 256 256">
            <path
              fill={theme.auditInk}
              d="M 60 24 H 220 V 64 H 76 V 108 H 128 L 88 148 H 36 V 48 Z"
            />
            <path
              fill={theme.primary}
              d="M 196 232 H 36 V 192 H 180 V 148 H 128 L 168 108 H 220 V 208 Z"
            />
          </svg>
          <span>{BRAND_LOCKUP}</span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            backgroundColor: theme.accent,
            color: theme.accentForeground,
            border: `1px solid ${theme.border}`,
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
            color: theme.mutedForeground,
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
              color: summary.isZeroSavings ? theme.foreground : theme.savings,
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
                color: theme.primary,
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
            backgroundColor: theme.card,
            border: `2px solid ${theme.border}`,
            borderRadius: 16,
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: 18, color: theme.mutedForeground }}>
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
            backgroundColor: theme.accent,
            border: `2px solid ${theme.primary}`,
            borderRadius: 16,
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: 18, color: theme.accentForeground }}>
            Optimized monthly spend
          </span>
          <span
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: theme.primary,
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
            backgroundColor: theme.card,
            border: `2px solid ${theme.border}`,
            borderRadius: 16,
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: 18, color: theme.mutedForeground }}>
            Monthly savings
          </span>
          <span
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: summary.isZeroSavings ? theme.foreground : theme.savings,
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
          borderTop: `2px solid ${theme.border}`,
          paddingTop: "20px",
          fontSize: 20,
          color: theme.mutedForeground,
        }}
      >
        <span>
          Estimated from list prices · Snapshot checked {summary.checkedOn}
        </span>
        <span style={{ color: theme.primary, fontWeight: 700 }}>
          {hostLabel}
        </span>
      </div>
    </div>,
    { ...size },
  );
}
