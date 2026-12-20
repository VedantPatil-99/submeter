import { ArrowDownRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatSavingsPercent, formatUsd } from "@/lib/report-view";
import { AuditTrace } from "./audit-trace";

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
  const hasSavings = Number(amounts.monthlySavings) > 0;

  return (
    <div className="audit-savings min-w-0 p-5 sm:p-7">
      <div
        aria-hidden="true"
        className="audit-grid pointer-events-none absolute inset-0 text-[var(--audit-trace)] opacity-20"
      />
      {hasSavings ? (
        <AuditTrace
          variant="savings"
          className="pointer-events-none absolute right-2 top-2 w-[33%] max-w-60 text-[var(--audit-trace)] opacity-58 sm:right-4 sm:top-auto sm:bottom-2 sm:w-[46%] sm:opacity-78"
        />
      ) : null}
      <dl className="relative min-w-0">
        <dt className="text-sm font-medium text-[var(--audit-paper-muted)]">
          Estimated annual savings
        </dt>
        <dd
          className={`report-amount mt-2 font-heading font-semibold tabular-nums ${hasSavings ? "text-[var(--audit-savings-bright)]" : ""}`}
        >
          {formatUsd(amounts.annualSavings)}
        </dd>
        <dd className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm tabular-nums">
          <span className="font-semibold">
            {formatUsd(amounts.monthlySavings)}/mo saved
          </span>
          {hasSavings ? (
            <Badge
              variant="outline"
              className="h-auto gap-1 rounded-md border-[var(--audit-savings-bright)]/40 bg-transparent px-2 py-0.5 text-xs font-semibold text-[var(--audit-savings-bright)]"
            >
              <ArrowDownRight aria-hidden="true" data-icon="inline-start" />
              {percent} lower
            </Badge>
          ) : null}
        </dd>
        <dd className="mt-4 text-xs text-[var(--audit-paper-muted)]">
          Monthly savings × 12 at constant volume
        </dd>
      </dl>
    </div>
  );
}

export function MonthlySpend({ amounts }: { readonly amounts: ReportAmounts }) {
  const hasSavings = Number(amounts.monthlySavings) > 0;
  const spend = [
    {
      label: "Current · list rate",
      value: amounts.currentMonthly,
      highlight: false,
    },
    {
      label: "Optimized",
      value: amounts.optimizedMonthly,
      highlight: hasSavings,
    },
  ];
  const largestSpend =
    Math.max(...spend.map(({ value }) => Number(value))) || 1;

  return (
    <div className="min-w-0 bg-card p-5 sm:p-7">
      <p className="text-sm font-semibold text-foreground">Monthly spend</p>
      <dl className="mt-3 space-y-3 tabular-nums">
        {spend.map(({ label, value, highlight }) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3"
          >
            <dt className="text-xs font-medium text-muted-foreground">
              {label}
            </dt>
            <dd
              className={`wrap-anywhere text-right text-lg font-semibold tracking-tight ${highlight ? "text-[var(--savings-text)]" : "text-foreground"}`}
            >
              {formatUsd(value)}
            </dd>
            <dd
              aria-hidden="true"
              className={`col-span-2 mt-1.5 h-2.5 overflow-hidden rounded-sm ${highlight ? "bg-[var(--savings-well)]" : "bg-surface-subtle"}`}
            >
              <div
                className={`h-full rounded-sm ${highlight ? "bg-[var(--savings-text)]" : "bg-foreground"}`}
                style={{ width: `${(Number(value) / largestSpend) * 100}%` }}
              />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
