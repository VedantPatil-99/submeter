import { ChevronRight } from "lucide-react";
import type { WaterfallBarDatum } from "@/lib/report-view";

export function WaterfallBreakdown({
  stages,
}: {
  readonly stages: readonly WaterfallBarDatum[];
}) {
  return (
    <details className="submeter-disclosure border-t border-border">
      <summary className="touch-target flex items-center gap-2 px-4 py-3 text-sm font-medium hover:bg-surface-subtle sm:px-5">
        <ChevronRight
          aria-hidden="true"
          className="submeter-chevron size-4 shrink-0 text-muted-foreground"
        />
        View waterfall breakdown
      </summary>
      <table className="w-full table-fixed border-collapse text-left text-sm">
        <caption className="sr-only">
          Monthly cost at each stage, with signed changes in USD
        </caption>
        <thead className="border-y border-border bg-surface-subtle text-xs text-muted-foreground">
          <tr>
            <th
              scope="col"
              className="w-[44%] px-3 py-2.5 font-medium sm:w-1/2 sm:px-5"
            >
              Stage
            </th>
            <th scope="col" className="px-2 py-2.5 text-right font-medium">
              Change
            </th>
            <th
              scope="col"
              className="px-3 py-2.5 text-right font-medium sm:px-5"
            >
              Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border tabular-nums">
          {stages.map((stage) => (
            <tr
              key={stage.key}
              className={
                stage.kind === "final" ? "bg-surface-subtle" : undefined
              }
            >
              <th
                scope="row"
                className="px-3 py-3 align-top font-medium sm:px-5"
              >
                {stage.label}
                <span className="mt-0.5 hidden text-xs font-normal text-muted-foreground sm:block">
                  {stage.detail}
                </span>
              </th>
              <td
                className={`wrap-anywhere px-2 py-3 text-right align-top ${stage.kind === "increase" ? "text-note-foreground" : stage.kind === "savings" ? "text-signal" : ""}`}
              >
                {stage.formattedDelta}
              </td>
              <td className="wrap-anywhere px-3 py-3 text-right align-top font-medium sm:px-5">
                {stage.formattedTotal}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
