"use client";

import { Menu, X } from "lucide-react";
import { useRef, type ReactNode } from "react";

const links = [
  { href: "#calculator", label: "Calculator" },
  { href: "#sample-report", label: "Sample report" },
  { href: "#email-privacy", label: "Email & privacy" },
];

export function LandingNavigation({
  children,
}: {
  readonly children?: ReactNode;
}) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const summaryRef = useRef<HTMLElement>(null);

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <nav
        aria-label="Primary"
        className="hidden items-center gap-1 text-sm font-medium text-muted-foreground md:flex"
      >
        {links.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            className="rounded-md px-2.5 py-2 hover:bg-surface-subtle hover:text-foreground"
          >
            {label}
          </a>
        ))}
      </nav>
      {children}
      <details
        ref={menuRef}
        className="submeter-disclosure group relative md:hidden"
        onKeyDown={(event) => {
          if (event.key === "Escape" && menuRef.current?.open) {
            menuRef.current.open = false;
            summaryRef.current?.focus();
          }
        }}
      >
        <summary
          ref={summaryRef}
          aria-label="Navigation menu"
          className="inline-flex size-11 list-none items-center justify-center rounded-lg text-foreground hover:bg-surface-subtle"
        >
          <Menu aria-hidden="true" className="size-5 group-open:hidden" />
          <X aria-hidden="true" className="hidden size-5 group-open:block" />
        </summary>
        <nav
          aria-label="Primary"
          className="absolute right-0 top-full mt-2 w-52 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-1.5 text-sm font-medium shadow-lg shadow-foreground/10"
        >
          {links.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              onClick={() => {
                if (menuRef.current) menuRef.current.open = false;
              }}
              className="flex min-h-11 items-center rounded-md px-3 hover:bg-surface-subtle"
            >
              {label}
            </a>
          ))}
        </nav>
      </details>
    </div>
  );
}
