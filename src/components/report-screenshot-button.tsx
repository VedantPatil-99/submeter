"use client";

import { Camera, LoaderCircle } from "lucide-react";
import { useState } from "react";
import type { ReportImageData } from "@/lib/report-image-data";
import { Button } from "@/components/ui/button";

export function ReportScreenshotButton({
  report,
  stale = false,
}: {
  readonly report: ReportImageData;
  readonly stale?: boolean;
}) {
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");

  async function downloadScreenshot() {
    setStatus("saving");
    try {
      const { saveReportScreenshot } = await import("@/lib/report-image");
      await saveReportScreenshot(report);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="min-w-0">
      <Button
        type="button"
        variant="outline"
        disabled={stale || status === "saving"}
        aria-busy={status === "saving"}
        onClick={downloadScreenshot}
        className="touch-target px-3"
      >
        {status === "saving" ? (
          <LoaderCircle
            aria-hidden="true"
            data-icon="inline-start"
            className="motion-safe:animate-spin"
          />
        ) : (
          <Camera aria-hidden="true" data-icon="inline-start" />
        )}
        {status === "saving" ? "Preparing PNG…" : "Download screenshot"}
      </Button>
      {status === "error" ? (
        <p role="alert" className="mt-1 text-xs text-destructive">
          Could not create the screenshot. Try again.
        </p>
      ) : null}
    </div>
  );
}
