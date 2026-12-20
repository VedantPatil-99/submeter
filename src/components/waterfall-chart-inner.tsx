"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import type { WaterfallBarDatum } from "@/lib/report-view";

const CHART_CONFIG = {
  baseline: { label: "Current baseline", color: "var(--foreground)" },
  savings: { label: "Lever savings", color: "var(--chart-4)" },
  increase: { label: "Standard rate shift", color: "var(--note-foreground)" },
  neutral: { label: "No change", color: "var(--muted-foreground)" },
  final: { label: "Optimized monthly", color: "var(--primary)" },
} satisfies ChartConfig;

function barColor(kind: WaterfallBarDatum["kind"]): string {
  return CHART_CONFIG[kind].color;
}

function formatAxisTick(value: number): string {
  if (value === 0) return "$0";
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}k`;
  if (value >= 1) return `$${Math.round(value)}`;
  return `$${value.toFixed(2)}`;
}

function isWaterfallDatum(value: unknown): value is WaterfallBarDatum {
  return (
    typeof value === "object" &&
    value !== null &&
    "stageCode" in value &&
    "label" in value &&
    "formattedDelta" in value &&
    "formattedTotal" in value
  );
}

interface CustomTooltipPayloadItem {
  readonly payload?: unknown;
}

function WaterfallTooltip({
  active,
  payload,
}: {
  readonly active?: boolean;
  readonly payload?: readonly CustomTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  let datum: WaterfallBarDatum | undefined;
  for (const item of payload) {
    if (isWaterfallDatum(item.payload)) {
      datum = item.payload;
      break;
    }
  }

  if (!datum) {
    return null;
  }

  return (
    <div className="max-w-64 rounded-lg border border-border bg-card px-3 py-2 text-xs text-card-foreground shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono font-semibold text-foreground">
          {datum.stageCode}
        </span>
        <span className="font-mono font-medium tabular-nums text-foreground">
          {datum.formattedTotal}/mo
        </span>
      </div>
      <p className="mt-1 font-medium text-foreground">{datum.label}</p>
      {datum.stageCode !== "C0" ? (
        <p className="mt-0.5 font-mono tabular-nums text-muted-foreground">
          Stage effect: {datum.formattedDelta}
        </p>
      ) : null}
    </div>
  );
}

export function WaterfallChartInner({
  data,
}: {
  readonly data: readonly WaterfallBarDatum[];
}) {
  const mutableData = data.map((row) => ({ ...row }));
  const baselineEnd = data[0]?.endUsd ?? 0;

  return (
    <ChartContainer
      config={CHART_CONFIG}
      className="h-64 w-full aspect-auto sm:h-72"
    >
      <BarChart
        data={mutableData}
        margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
        barCategoryGap="22%"
      >
        <CartesianGrid
          stroke="var(--border)"
          strokeOpacity={0.85}
          strokeDasharray="3 4"
        />
        <XAxis
          dataKey="shortLabel"
          tickLine={false}
          axisLine={false}
          interval={0}
          tick={{ fontSize: 11 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={54}
          tickFormatter={(value: number) => formatAxisTick(value)}
          tick={{ fontSize: 11 }}
        />
        {baselineEnd > 0 ? (
          <ReferenceLine
            y={baselineEnd}
            stroke="var(--border)"
            strokeDasharray="4 4"
          />
        ) : null}
        <Tooltip
          cursor={{
            fill: "color-mix(in oklab, var(--primary) 10%, transparent)",
          }}
          content={({ active, payload }) => (
            <WaterfallTooltip active={active} payload={payload} />
          )}
        />
        <Bar
          dataKey="offset"
          stackId="waterfall"
          fill="transparent"
          isAnimationActive={false}
        />
        <Bar
          dataKey="span"
          stackId="waterfall"
          radius={[4, 4, 4, 4]}
          isAnimationActive={false}
        >
          {mutableData.map((entry) => (
            <Cell key={entry.key} fill={barColor(entry.kind)} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
