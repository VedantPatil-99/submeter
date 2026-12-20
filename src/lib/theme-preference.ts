export const THEME_STORAGE_KEY = "submeter-theme";

export const THEME_BOOTSTRAP = `try {
  if (localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}) === "dark") {
    document.documentElement.classList.add("dark");
  }
} catch {}`;
