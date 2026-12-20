"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyCheck } from "lucide-react";
import type { ValidatedWorkloadLine } from "@/lib/calculator-state";
import { Button } from "@/components/ui/button";

export function CloneWorkloadButton({
  workload,
}: {
  readonly workload: readonly ValidatedWorkloadLine[];
}) {
  const router = useRouter();
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState(false);

  async function cloneWorkload() {
    setCopying(true);
    setError(false);
    try {
      const { saveClonedWorkloadDraft } =
        await import("@/lib/calculator-state");
      if (!saveClonedWorkloadDraft(workload)) {
        setError(true);
        return;
      }
      window.dispatchEvent(new Event("submeter-draft-clone"));
      router.push("/#calculator");
    } catch {
      setError(true);
    } finally {
      setCopying(false);
    }
  }

  return (
    <div className="min-w-0">
      <Button
        type="button"
        variant="outline"
        disabled={copying}
        onClick={cloneWorkload}
        className="touch-target w-fit max-w-full whitespace-normal text-left"
      >
        <CopyCheck aria-hidden="true" data-icon="inline-start" />
        {copying ? "Cloning workloads…" : "Clone into calculator"}
      </Button>
      {error ? (
        <p role="status" className="mt-1 text-xs text-destructive">
          Could not copy the draft. Try again or enter the workloads manually.
        </p>
      ) : null}
    </div>
  );
}
