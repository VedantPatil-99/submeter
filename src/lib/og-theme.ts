export interface OgThemePalette {
  readonly background: string;
  readonly foreground: string;
  readonly auditInk: string;
  readonly card: string;
  readonly primary: string;
  readonly primaryForeground: string;
  readonly accent: string;
  readonly accentForeground: string;
  readonly mutedForeground: string;
  readonly border: string;
  readonly savings: string;
}

const HASH = String.fromCharCode(35);

function linearToSrgbByte(value: number): string {
  const clamped = Math.max(0, Math.min(1, value));
  const encoded =
    clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(encoded * 255)
    .toString(16)
    .padStart(2, "0");
}

function oklchToSrgb(raw: string): string | null {
  const match =
    /^oklch\(\s*([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)(?:\s*\/\s*([0-9.%]+))?\s*\)$/i.exec(
      raw.trim(),
    );
  if (!match) return null;

  const L = Number(match[1]);
  const C = Number(match[2]);
  const hDeg = Number(match[3]);
  if (!Number.isFinite(L) || !Number.isFinite(C) || !Number.isFinite(hDeg)) {
    return null;
  }

  const hRad = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);
  const lPrime = L + 0.3963377774 * a + 0.2158037573 * b;
  const mPrime = L - 0.1055613458 * a - 0.0638541728 * b;
  const sPrime = L - 0.0894841775 * a - 1.291485548 * b;

  const l = lPrime ** 3;
  const m = mPrime ** 3;
  const s = sPrime ** 3;

  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return `${HASH}${linearToSrgbByte(r)}${linearToSrgbByte(g)}${linearToSrgbByte(bl)}`;
}

function resolveCssColor(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (trimmed.startsWith(HASH) || /^rgb\(/i.test(trimmed)) {
    return trimmed;
  }
  return oklchToSrgb(trimmed) ?? fallback;
}

/** Extract Satori-compatible sRGB colors from the :root tokens declared in globals.css. */
export function parseOgThemeFromCss(cssText: string): OgThemePalette {
  const rootMatch = /:root\s*\{([\s\S]*?)\n\}/.exec(cssText);
  const block = rootMatch?.[1] ?? cssText;
  const vars = new Map<string, string>();
  const varPattern = /--([a-z0-9-]+)\s*:\s*([^;]+);/gi;

  for (
    let entry = varPattern.exec(block);
    entry !== null;
    entry = varPattern.exec(block)
  ) {
    const key = entry[1];
    const value = entry[2];
    if (key && value) {
      vars.set(key, value.trim());
    }
  }

  return {
    background: resolveCssColor(vars.get("background"), "white"),
    foreground: resolveCssColor(vars.get("foreground"), "black"),
    auditInk: resolveCssColor(vars.get("audit-ink"), "#081631"),
    card: resolveCssColor(vars.get("card"), "white"),
    primary: resolveCssColor(vars.get("primary"), "blue"),
    primaryForeground: resolveCssColor(vars.get("primary-foreground"), "white"),
    accent: resolveCssColor(vars.get("accent"), "whitesmoke"),
    accentForeground: resolveCssColor(vars.get("accent-foreground"), "black"),
    mutedForeground: resolveCssColor(vars.get("muted-foreground"), "dimgray"),
    border: resolveCssColor(vars.get("border"), "lightgray"),
    savings: resolveCssColor(vars.get("chart-4"), "green"),
  };
}
