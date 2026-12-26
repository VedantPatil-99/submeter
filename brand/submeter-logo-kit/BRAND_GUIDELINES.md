# Submeter — Logo & Brand Guidelines

> Compact identity guide for **Submeter** (by **Meterline**). Use these files, colours, and rules consistently across the web app, public reports, OG previews, GitHub README, and social surfaces.

## 1. The Logo

- **Idea:** Two mirrored caliper jaws separated by a `45°` calibration cut form an unmistakable **S**—shifting from heavy Audit Ink on top (baseline spend) to electric Cobalt below (calibrated savings).
- **Primary identity:** Lead with **Submeter** as the primary mark; use the `submeter-logo-attribution-*` lockup when **by Meterline** attribution is required together.
- **Versions (`brand/submeter-logo-kit/`):**
  - `masters/` — source vector SVGs (`submeter-symbol-*`, `submeter-logo-horizontal-*`, `submeter-logo-attribution-*`, `submeter-logo-stacked-*`, `submeter-wordmark-*`, `submeter-symbol-small.svg`, `submeter-app-icon-twotone.svg`)
  - `digital/` — transparent PNG renders (`256`, `512`, `1024`, `1200` px) + one-colour (`black`, `white`, `mono`) SVG/PNG variants
  - `web/` — `favicon.ico` (`16`/`32`/`48`), `favicon.svg`, `apple-touch-icon.png` (`180`), `icon-192.png`, `icon-512.png`, `maskable-512.png`, `site.webmanifest`, and `head-snippet.html`
  - `board/` — client presentation board (`presentation.html` + `slides/*.png`)

## 2. Clear Space

Keep a minimum clear zone of **1 × `w`** around all sides of the mark or lockup, where **`w`** equals the bar thickness of the Calibrated S symbol (40 units on the `256 × 256` master grid, or roughly one-fifth of the symbol height). Never place text, borders, or provider marks inside this zone.

## 3. Minimum Size

| Version           | Screen         | Print         | Notes                                                         |
| ----------------- | -------------- | ------------- | ------------------------------------------------------------- |
| Horizontal lockup | `112 px` wide  | `28 mm` wide  | Drop `BY METERLINE` below `160 px` wide                       |
| Stacked lockup    | `80 px` wide   | `20 mm` wide  | —                                                             |
| Symbol only       | `16 px` square | `6 mm` square | Use `submeter-symbol-small.svg` / `favicon` cut below `24 px` |

## 4. Colour Palette

| Name                | CSS Token (`src/app/globals.css`) | HEX       | RGB             | CMYK (approx.)   | Pantone (approx.) | Role                                                    |
| ------------------- | --------------------------------- | --------- | --------------- | ---------------- | ----------------- | ------------------------------------------------------- |
| **Audit Ink**       | `--audit-ink`                     | `#081631` | `8, 22, 49`     | `84, 55, 0, 81`  | `282 C`           | Top jaw (baseline), primary wordmark, dark app tiles    |
| **Submeter Cobalt** | `--primary` (light)               | `#1447E6` | `20, 71, 230`   | `91, 69, 0, 10`  | `2728 C`          | Bottom jaw (optimized spend), light-mode primary CTA    |
| **Cobalt Light**    | `--primary` (dark)                | `#77ABFF` | `119, 171, 255` | — (screen)       | —                 | Bottom jaw on dark backgrounds and `#081631` tiles      |
| **Signal Blue**     | `--signal`                        | `#0052AB` | `0, 82, 171`    | `100, 52, 0, 33` | `286 C`           | Focus rings, highlights, secondary accent               |
| **Audit Paper**     | `--audit-paper`                   | `#F6F9FE` | `246, 249, 254` | `3, 2, 0, 0`     | —                 | Subtle blueprint surface                                |
| **Slate Muted**     | —                                 | `#525866` | `82, 88, 102`   | `20, 14, 0, 60`  | `431 C`           | `BY METERLINE` attribution on light (`#A1A9BA` on dark) |

### Approved Logo & Background Pairs

- **Light surfaces (`#FFFFFF`, `#F6F9FE`, light grey):** Full-colour two-shade master (`#081631` + `#1447E6`), or one-colour `#081631` / `#000000`.
- **Dark surfaces (`#081631`, `#0A0A0A`, `#171717`):** Use the `-dark` two-shade master (`#FFFFFF` top + `#77ABFF` bottom, optically thinned for irradiation) or `-white-thinned.svg`.
- **App icon / dense backgrounds:** White + `#77ABFF` two-tone mark inside the `#081631` rounded tile (`submeter-app-icon-twotone.svg`).

## 5. Typography

- **Logo Wordmark:** Custom geometric sans path outlines (`submeter` lowercase, `BY METERLINE` uppercase attribution). Never recreate the logo wordmark by typing in a stock font.
- **Brand & UI Typefaces (`src/app/layout.tsx`):**
  - Display / Headings: **Bricolage Grotesque** (`--font-heading`, SIL OFL)
  - Body / UI: **Geist** (`--font-sans`, SIL OFL)
  - Tabular & Code Figures: **Geist Mono** (`--font-geist-mono`, SIL OFL)

## 6. Don'ts

- Don't swap the jaw order (the darker baseline jaw stays on top; the brighter cobalt savings jaw stays on the bottom).
- Don't stretch, skew, rotate, or close the `45°` diagonal split gap.
- Don't add drop shadows, outer glows, gradients, or rounded blurs to the master mark.
- Don't place the light-mode `#081631` mark onto dark backgrounds without switching to the `-dark` or `-white-thinned` variant.
- Don't rearrange or rescale the symbol vs. wordmark spacing inside locked horizontal/stacked files.

## 7. Handover & Legal Notes

- **Audit status:** All master SVGs pass `svg_audit.py` at `99–100/100` with pure vector paths (zero `<text>`, `<image>`, `<filter>`, or fake white knockouts).
- **Clearance:** Automated library checks against 1,432 reference marks and `public/provider-marks/` found no look-alike collisions, but formal trademark database and reverse-image clearance should be completed before broad commercial launch.
- **Support contact:** `support@submeter.dpdns.org`
