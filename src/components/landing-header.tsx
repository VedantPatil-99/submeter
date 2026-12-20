"use client";

import { useSyncExternalStore, type ReactNode } from "react";

function subscribe(onScroll: () => void) {
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}

function getFloating() {
  return window.scrollY > 24;
}

export function LandingHeader({ children }: { readonly children: ReactNode }) {
  const floating = useSyncExternalStore(subscribe, getFloating, () => false);

  return (
    <header className="landing-header" data-floating={floating || undefined}>
      <div className="landing-header-inner mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        {children}
      </div>
    </header>
  );
}
