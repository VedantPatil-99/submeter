"use client";

import { Toast } from "@base-ui/react/toast";
import { CircleCheck, X } from "lucide-react";

export const workloadToast = Toast.createToastManager();

function ToastList() {
  const { toasts } = Toast.useToastManager();

  return (
    <Toast.Portal>
      <Toast.Viewport className="pointer-events-none fixed inset-x-3 top-3 z-50 flex flex-col items-end sm:inset-s-auto">
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            toast={toast}
            data-slot="toast"
            className="pointer-events-auto grid w-full max-w-[23rem] grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2.5 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg shadow-foreground/10"
          >
            <CircleCheck
              aria-hidden="true"
              className="mt-0.5 size-4 text-[var(--savings-text)]"
            />
            <Toast.Content>
              <Toast.Title className="text-sm font-semibold" />
              <Toast.Description className="mt-0.5 text-xs leading-relaxed text-muted-foreground" />
            </Toast.Content>
            <Toast.Close
              aria-label="Dismiss notification"
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-subtle"
            >
              <X aria-hidden="true" className="size-4" />
            </Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

export function WorkloadToaster() {
  return (
    <Toast.Provider toastManager={workloadToast} limit={1} timeout={6000}>
      <ToastList />
    </Toast.Provider>
  );
}
