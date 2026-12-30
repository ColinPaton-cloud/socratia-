---
trigger: glob
globs: "*.css, *.scss, *.tsx, *.jsx, *.html, *.vue, *.svelte, tailwind.config.*"
---

# Design-System: Archival Mineral & Prussian Ink (Read- / Operate-Modus)

## 1. OKLCH-Farbsystem (100 % sRGB In-Gamut, ≤10 % Akzentanteil)
Verwende niemals reines `#000000` oder `#FFFFFF` als Grundfläche. Akzentfarben bleiben streng auf ≤10 % der sichtbaren Fläche beschränkt (Restrained-Strategie).

### Hellmodus (Standard bei Tageslicht – `:root`)
```css
:root {
  --bg-canvas: oklch(0.976 0.004 240);      /* #F5F7FA */
  --bg-surface: oklch(0.994 0.002 240);     /* #FCFDFE */
  --bg-subtle: oklch(0.946 0.006 240);      /* #EAEEF1 */
  --border-subtle: oklch(0.878 0.008 240);  /* #D2D8DC */
  --ink-primary: oklch(0.215 0.012 245);    /* #151A1F */
  --ink-secondary: oklch(0.455 0.014 245);  /* #50585E */
  --accent-primary: oklch(0.430 0.082 238); /* #195677 */
  --accent-on: oklch(0.985 0.002 240);      /* #F9FAFB */
  --feedback-warn: oklch(0.495 0.100 62);   /* #8A531B – ruhiges Ocker statt Stress-Rot */
  --feedback-ok: oklch(0.440 0.085 162);    /* #196144 */
  --highlight-bg: oklch(0.938 0.062 95);    /* #F7EBBC */
  --highlight-ink: oklch(0.215 0.012 245);  /* #151A1F */
}
```

### Dunkelmodus (`[data-theme="dark"]` – Anti-Glare, Elevation NUR über hellere Flächen)
- Body-Kontrast unter APCA `Lc -90` (keine Halation), Secondary mindestens `Lc -60`.
- Im Dunkelmodus **keine** schweren Schatten zur Tiefenstaffelung – Hierarchie entsteht ausschließlich über hellere Flächen (`--bg-canvas` -> `--bg-surface` -> `--bg-subtle`) + `1px solid var(--border-subtle)`.

```css
[data-theme="dark"] {
  --bg-canvas: oklch(0.185 0.008 245);      /* #101316 */
  --bg-surface: oklch(0.228 0.009 245);     /* #191D20 */
  --bg-subtle: oklch(0.268 0.010 245);      /* #22272B */
  --border-subtle: oklch(0.325 0.011 245);  /* #303539 */
  --ink-primary: oklch(0.892 0.006 245);    /* #D8DCDF */
  --ink-secondary: oklch(0.775 0.010 245);  /* #B1B7BC */
  --accent-primary: oklch(0.780 0.090 232); /* #79C2E7 */
  --accent-btn-bg: oklch(0.450 0.085 238);  /* #1D5B7F */
  --accent-on: oklch(0.982 0.002 240);      /* #F8F9FA */
  --feedback-warn: oklch(0.795 0.105 72);   /* #E6B16E */
  --feedback-ok: oklch(0.775 0.095 162);    /* #7BC9A3 */
  --highlight-bg: oklch(0.350 0.042 92);    /* #423A20 */
  --highlight-ink: oklch(0.915 0.008 95);   /* #E4E3DD */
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

## 3. Flächen, Radien & Icons
- **Flache Hierarchie:** Bereiche über Weißraum und `1px solid var(--border-subtle)` gliedern statt Kartenflut. **Niemals** Karten in Karten verschachteln. Keine dicken farbigen Seitenstreifen an abgerundeten Containern.
- **Konzentrische Radien:** `outerRadius = innerRadius + padding` (z. B. `12px` außen bei `8px` Padding und `4px` innen, oder `8px` außen / `4px` Padding / `4px` innen).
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
