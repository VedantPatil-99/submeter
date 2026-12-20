"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY } from "@/lib/theme-preference";

const THEME_CHANGE_EVENT = "submeter-theme-change";

function subscribe(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key !== THEME_STORAGE_KEY) return;
    document.documentElement.classList.toggle(
      "dark",
      event.newValue === "dark",
    );
    onChange();
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
  };
}

function readTheme() {
  return document.documentElement.classList.contains("dark");
}

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
  } catch {
    // The selected theme still applies for the current page.
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, readTheme, () => false);

  return (
    <button
      type="button"
      role="switch"
      aria-label="Dark mode"
      aria-checked={dark}
      title="Toggle dark mode"
      onClick={toggleTheme}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
    >
      <Moon aria-hidden="true" className="size-[1.125rem] dark:hidden" />
      <Sun aria-hidden="true" className="hidden size-[1.125rem] dark:block" />
    </button>
  );
}
