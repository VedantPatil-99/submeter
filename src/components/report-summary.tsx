import { ArrowDownRight, ChartNoAxesColumn } from "lucide-react";
import { formatSavingsPercent, formatUsd } from "@/lib/report-view";

interface ReportAmounts {
  readonly currentMonthly: string;
  readonly optimizedMonthly: string;
  readonly monthlySavings: string;
  readonly annualSavings: string;
}

export function AnnualSavings({
  amounts,
}: {
  readonly amounts: ReportAmounts;
}) {
  const percent = formatSavingsPercent(
    amounts.currentMonthly,
    amounts.monthlySavings,
  );

  return (
    <dl className="min-w-0">
      <dt className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <ArrowDownRight aria-hidden="true" className="size-4 text-signal" />
        Estimated annual savings
      </dt>
      <dd className="report-amount mt-3 font-heading font-semibold tabular-nums text-signal">
        {formatUsd(amounts.annualSavings)}
      </dd>
      <dd className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
        <span className="font-semibold text-foreground">
          {formatUsd(amounts.monthlySavings)}/mo saved
        </span>
        {percent === "0.0%" ? null : (
          <span className="rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-signal">
            {percent} lower
          </span>
        )}
      </dd>
      <dd className="mt-3 text-xs text-muted-foreground">
        Monthly savings × 12 at constant volume
      </dd>
    </dl>
  );
}

export function MonthlySpend({ amounts }: { readonly amounts: ReportAmounts }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <ChartNoAxesColumn
          aria-hidden="true"
          className="size-4 text-muted-foreground"
        />
        Monthly spend
      </p>
      <dl className="mt-2 divide-y divide-border tabular-nums">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2">
          <dt className="text-xs text-muted-foreground">Current · list rate</dt>
          <dd className="wrap-anywhere text-lg font-semibold tracking-tight">
            {formatUsd(amounts.currentMonthly)}
          </dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 pt-2">
          <dt className="text-xs text-muted-foreground">Optimized</dt>
          <dd className="wrap-anywhere text-lg font-semibold tracking-tight">
            {formatUsd(amounts.optimizedMonthly)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
