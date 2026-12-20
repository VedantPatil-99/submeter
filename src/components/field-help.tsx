"use client";

import { CircleHelp } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function FieldHelp({
  label,
  children,
}: {
  readonly label: string;
  readonly children: string;
}) {
  return (
    <Popover>
      <PopoverTrigger
        type="button"
        aria-label={`Help for ${label}`}
        openOnHover
        delay={250}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-subtle hover:text-primary focus-visible:text-primary pointer-coarse:size-9"
      >
        <CircleHelp aria-hidden="true" className="size-4" />
      </PopoverTrigger>
      <PopoverContent
        sideOffset={7}
        collisionPadding={12}
        aria-label={`Help for ${label}`}
        className="w-56 max-w-[calc(100vw-1.5rem)] gap-0 rounded-lg border border-border p-3 text-xs leading-relaxed shadow-none"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
