"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopy}
        className="touch-target"
      >
        {outcome === "copied" ? (
          <Check
            aria-hidden="true"
            data-icon="inline-start"
            className="text-primary"
          />
        ) : (
          <Copy
            aria-hidden="true"
            data-icon="inline-start"
            className="text-primary"
          />
        )}
        <span>{outcome === "copied" ? "Copied link" : label}</span>
      </Button>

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
        <Input
          aria-label="Report URL"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="min-w-0 basis-full font-mono text-base md:text-xs"
        />
      ) : null}
    </div>
  );
}
