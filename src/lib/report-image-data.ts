import {
  formatSavingsPercent,
  formatUsd,
  getQualityFloorLabel,
  getTaskLabel,
  resolveModelDisplay,
  type ReportViewData,
  type WaterfallBarDatum,
} from "./report-view";

export function buildReportImageData(
  view: ReportViewData,
  stages: readonly WaterfallBarDatum[],
  saved: boolean,
) {
  const { estimate, models, workload, catalogCheckedOn } = view;

  return {
    saved,
    catalogCheckedOn,
    annualSavings: formatUsd(estimate.annualSavings),
    monthlySavings: formatUsd(estimate.monthlySavings),
    currentSpend: formatUsd(estimate.currentMonthly),
    optimizedSpend: formatUsd(estimate.optimizedMonthly),
    savingsPercent: formatSavingsPercent(
      estimate.currentMonthly,
      estimate.monthlySavings,
    ),
    hasSavings: Number(estimate.monthlySavings) > 0,
    stages: stages.map(
      ({
        label,
        shortLabel,
        kind,
        offset,
        span,
        formattedDelta,
        formattedTotal,
      }) => ({
        label,
        shortLabel,
        kind,
        offset,
        span,
        change: formattedDelta,
        total: formattedTotal,
      }),
    ),
    workloads: estimate.lines.flatMap((line, index) => {
      const input = workload[index];
      if (!input) return [];
      const current = resolveModelDisplay(line.incumbent.skuId, models);
      return [
        {
          number: index + 1,
          task: getTaskLabel(input.task),
          quality: getQualityFloorLabel(input.quality),
          calls: input.requestsPerMonth.toLocaleString("en-US"),
          current: `${current.label} · ${current.billingHost}`,
          before: formatUsd(line.stages.starting),
          after: formatUsd(line.stages.cache),
          reason: line.plan.reason,
          routing: line.plan.routing
            ? `Routing assumes ${line.plan.routing.easySharePercent}% of requests can be identified as easy before inference.`
            : null,
        },
      ];
    }),
  };
}

export type ReportImageData = ReturnType<typeof buildReportImageData>;
