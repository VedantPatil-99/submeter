"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

function legacyCopyText(text: string): boolean {
  if (typeof document === "undefined") return false;
  const previousFocus =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.cssText =
    "position:fixed;inset-block-start:0;inset-inline-start:-9999px;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export function CopyReportLink({
  url,
  label = "Copy report link",
}: {
  readonly url: string;
  readonly label?: string;
}) {
  const [outcome, setOutcome] = useState<"idle" | "copied" | "failed">("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const lastAnnouncementRef = useRef("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    let ok = false;
    try {
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function"
      ) {
        await navigator.clipboard.writeText(url);
        ok = true;
      } else {
        ok = legacyCopyText(url);
      }
    } catch {
      ok = legacyCopyText(url);
    }

    const baseText = ok
      ? "Link copied"
      : "Copy failed. Select and copy the report URL.";
    const nextText =
      baseText === lastAnnouncementRef.current ? `${baseText}\u00A0` : baseText;
    lastAnnouncementRef.current = nextText;

    setOutcome(ok ? "copied" : "failed");
    setStatusMessage(nextText);

    if (ok) {
      timerRef.current = setTimeout(() => {
        setOutcome("idle");
        setStatusMessage("");
        timerRef.current = null;
      }, 2400);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-input-border bg-card px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
      >
        {outcome === "copied" ? (
          <Check aria-hidden="true" className="size-3.5 text-primary" />
        ) : (
          <Copy aria-hidden="true" className="size-3.5 text-primary" />
        )}
        <span>{outcome === "copied" ? "Copied link" : label}</span>
      </button>

      <span
        role="status"
        aria-live="polite"
        className={`text-xs font-medium ${
          outcome === "failed"
            ? "text-destructive"
            : outcome === "copied"
              ? "text-primary"
              : "opacity-0"
        }`}
      >
        {statusMessage}
      </span>
      {outcome === "failed" ? (
        <input
          aria-label="Report URL"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="submeter-control min-w-0 basis-full rounded-md border border-input-border bg-input px-2.5 py-2 font-mono text-base text-foreground sm:text-xs"
        />
      ) : null}
    </div>
  );
}
