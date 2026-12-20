import { ChevronRight } from "lucide-react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
      <Table className="table-fixed border-collapse text-left text-sm">
        <TableCaption className="sr-only">
          Monthly cost at each stage, with signed changes in USD
        </TableCaption>
        <TableHeader className="border-y border-border bg-surface-subtle text-xs text-muted-foreground [&_tr]:border-b-0">
          <TableRow className="border-b-0 hover:bg-transparent">
            <TableHead
              scope="col"
              className="h-auto w-[44%] px-3 py-2.5 font-medium whitespace-normal text-muted-foreground sm:w-1/2 sm:px-5"
            >
              Stage
            </TableHead>
            <TableHead
              scope="col"
              className="h-auto px-2 py-2.5 text-right font-medium text-muted-foreground"
            >
              Change
            </TableHead>
            <TableHead
              scope="col"
              className="h-auto px-3 py-2.5 text-right font-medium text-muted-foreground sm:px-5"
            >
              Total
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-border tabular-nums">
          {stages.map((stage) => (
            <TableRow
              key={stage.key}
              className={`border-border hover:bg-transparent ${
                stage.kind === "final" ? "bg-surface-subtle" : ""
              }`}
            >
              <TableHead
                scope="row"
                className="h-auto px-3 py-3 align-top font-medium whitespace-normal sm:px-5"
              >
                {stage.label}
                <span className="mt-0.5 hidden text-xs font-normal text-muted-foreground sm:block">
                  {stage.detail}
                </span>
              </TableHead>
              <TableCell
                className={`wrap-anywhere px-2 py-3 text-right align-top whitespace-normal ${stage.kind === "increase" ? "text-note-foreground" : stage.kind === "savings" ? "text-signal" : ""}`}
              >
                {stage.formattedDelta}
              </TableCell>
              <TableCell className="wrap-anywhere px-3 py-3 text-right align-top font-medium whitespace-normal sm:px-5">
                {stage.formattedTotal}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </details>
  );
}
