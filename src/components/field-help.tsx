"use client";

import { Popover } from "@base-ui/react/popover";
import { CircleHelp } from "lucide-react";

export function FieldHelp({
  label,
  children,
}: {
  readonly label: string;
  readonly children: string;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        type="button"
        aria-label={`Help for ${label}`}
        openOnHover
        delay={250}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-subtle hover:text-primary focus-visible:text-primary pointer-coarse:size-9"
      >
        <CircleHelp aria-hidden="true" className="size-4" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          sideOffset={7}
          collisionPadding={12}
          className="z-50"
        >
          <Popover.Popup
            aria-label={`Help for ${label}`}
            className="w-56 max-w-[calc(100vw-1.5rem)] rounded-lg border border-border bg-popover p-3 text-xs leading-relaxed text-popover-foreground"
          >
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
