---
trigger: glob
globs: "*.css, *.scss, *.tsx, *.jsx, *.html, *.vue, *.svelte, tailwind.config.*"
---

# Design-System: Oxford Library Pine & Antique Brass (Read- / Operate-Modus)

## 1. OKLCH-Farbsystem (100 % sRGB In-Gamut, ≤10 % Akzentanteil)
Verwende niemals reines `#000000` oder `#FFFFFF` als Grundfläche und kein grelles Giftgrün. Standardstart ist der Oxford-Dunkelmodus (tiefes Bibliotheks-Tannengrün + warmes antikes Messing/Gold), mit direktem **Hell / Dunkel**-Umschalter in der Kopfzeile.

### Hellmodus (`:root` – Warmes Archivpapier & Tiefes Tannengrün)
```css
:root {
  --bg-canvas: oklch(0.974 0.008 92);       /* #F8F6F0 */
  --bg-surface: oklch(0.992 0.004 92);      /* #FDFCF9 */
  --bg-subtle: oklch(0.942 0.011 110);      /* #ECECE3 */
  --border-subtle: oklch(0.868 0.014 115);  /* #D4D5CB */
  --ink-primary: oklch(0.215 0.016 162);    /* #131D19 */
  --ink-secondary: oklch(0.445 0.016 155);  /* #4C5A53 */
  --accent-primary: oklch(0.405 0.088 160); /* #145A40 */
  --accent-btn-bg: oklch(0.390 0.088 160);  /* #12543B */
  --accent-on: oklch(0.985 0.006 92);       /* #FAF9F5 */
  --feedback-warn: oklch(0.505 0.105 68);   /* #8E5A1A */
  --feedback-ok: oklch(0.405 0.088 160);    /* #145A40 */
  --highlight-bg: oklch(0.935 0.068 92);    /* #F6E8B4 */
  --highlight-ink: oklch(0.215 0.016 162);  /* #131D19 */
}
```

### Dunkelmodus (`[data-theme="dark"]` – Oxford Library Forest & Antique Brass)
- Body-Kontrast unter APCA `Lc -90` (keine Halation), Secondary mindestens `Lc -60`.
- Elevation entsteht ausschließlich über hellere Tannengrün-Flächen (`--bg-canvas` -> `--bg-surface` -> `--bg-subtle`) + `1px solid var(--border-subtle)`.

```css
[data-theme="dark"] {
  --bg-canvas: oklch(0.185 0.017 162);      /* #0E1713 */
  --bg-surface: oklch(0.228 0.020 162);     /* #15221C */
  --bg-subtle: oklch(0.270 0.022 162);      /* #1D2E26 */
  --border-subtle: oklch(0.338 0.022 160);  /* #2D4037 */
  --ink-primary: oklch(0.900 0.012 88);     /* #E2DFD5 */
  --ink-secondary: oklch(0.768 0.014 140);  /* #B0B8B0 */
  --accent-primary: oklch(0.785 0.095 82);  /* #D8B56C */
  --accent-btn-bg: oklch(0.760 0.095 82);   /* #CFA95D */
  --accent-on: oklch(0.180 0.018 162);      /* #0D1612 */
  --feedback-warn: oklch(0.765 0.115 62);   /* #E2A45A */
  --feedback-ok: oklch(0.745 0.100 156);    /* #6EC398 */
  --highlight-bg: oklch(0.335 0.045 86);    /* #423820 */
  --highlight-ink: oklch(0.920 0.012 88);   /* #E8E5DA */
}
```

## 2. Typografie & Lesbarkeit
- **Primäre UI- & Leseschrift (Humanistische Sans):** `"Atkinson Hyperlegible Next", "Noto Sans", system-ui, sans-serif` (kein `Inter`, kein `Roboto`).
- **Optionaler Lese-Modus (Serif):** `"Alegreya", Georgia, serif` (per Umschalter für dichte Skript-Lesephasen aktivierbar).
- **Code, Formeln & IDs:** `"JetBrains Mono", ui-monospace, monospace` skaliert auf `0.94em`.
- **Typografische Skala (1,25 Major Third):**
  - Body / Lesetext: `1.125rem` (`18px`), `line-height: 1.6`, `max-width: 66ch`, strikt linksbündig (niemals Blocksatz).
  - UI-Controls / Metadaten: `0.875rem` (`14px`) bis `1rem` (`16px`).
  - Überschriften: `1.25rem` (`h3`), `1.563rem` (`h2`), `1.953rem` (`h1`) – sachlich, ohne Eyebrow-Labels, ohne Pill-Badges darüber, ohne einzeln hervorgehobene Akzentwörter.
- **Ziffern:** `font-variant-numeric: tabular-nums lining-nums` verpflichtend für alle Zähler, Timer, Prozente, Brier-Scores und Tabellen.
- **Barrierefreiheit:** Layout muss WCAG 1.4.12 Text-Spacing-Overrides (Zeilenhöhe 1,5×, Absatzabstand 2×, Zeichenabstand 0,12em, Wortabstand 0,16em) sowie `200 %` Browser-Zoom ohne Clipping oder Überlappung aushalten.

## 3. Flächen, Radien & Icons (Apple-Präzision ohne Blur)
- **Flache Hierarchie & Hardware-Finish:** Bereiche über großzügigen Weißraum, `1px solid var(--border-subtle)` und eine feine innere Lichtkante (`--surface-rim`) gliedern (streng ohne `backdrop-filter: blur`, ohne Glows, **niemals** Karten in Karten verschachteln, keine dicken farbigen Seitenstreifen).
- **Konzentrische Radien & Pill-Controls:** Großzügige, Apple-typische Rundungen (`18px–20px` für primäre Karten/Panels, konzentrisch `10px–12px` für innere Eingaben/Blöcke, `9999px` für Segmented Controls, Primär-Buttons und kompakte Status-Pills).
- **Icons:** Ausschließlich **Phosphor Icons** (`@phosphor-icons/react`), `weight="regular"` im inaktiven Zustand und `weight="fill"` im aktiven Zustand, optisch auf Textgrundlinie ausgerichtet. Niemals Emojis als UI-Icons, niemals ein `Sparkles`-Icon.

## 4. Fokus, Klickflächen & Motion
- **Klickflächen:** Touch-Ziele mindestens `44×44px`, Desktop-Controls mindestens `40×40px` (Höhe bzw. Klickbereich).
- **Tastatur-Fokus:** Deutlicher `:focus-visible`-Ring (`2px solid var(--accent-primary)`, `outline-offset: 2px`) und `scroll-margin-top: 72px` auf interaktiven/verlinkten Elementen.
- **Präzise, ruhige Motion (Fluid Spring Physics):**
  - Ausschließlich `transform` und `opacity` animieren (niemals `transition: all`, niemals `width`/`height`).
  - **Physik & Kurve:** Kritisch gedämpfte Feder (`SPRING_FLUID`: `stiffness: 360, damping: 32`) für Tabs (`layoutId`), Panels, Tutor-Spalte, Kartenwechsel und Diagramm-Marker; taktile Gesten-Feder (`stiffness: 340, damping: 28`) für FSRS-Karten-Wischgesten; Feedback `120–140ms`, Schließen `160ms` mit `cubic-bezier(0.16, 1, 0.3, 1)`.
  - **Button-Press:** `scale(0.96)` direkt bei Aktivierung, vollständig unterbrechbar.
  - **Verboten:** Kein Spielzeug-Bounce/Elastic-Easing auf Standard-UI, keine Scroll-Fade-ins, kein Initial-Einblenden beim ersten Seitenladen, keine pulsierenden Punkte.
  - **`prefers-reduced-motion`:** Strikter Fallback über `<MotionConfig reducedMotion="user">` und CSS-Media-Query.
