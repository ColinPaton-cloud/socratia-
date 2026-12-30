---
trigger: glob
globs: "*.css, *.scss, *.tsx, *.jsx, *.html, *.vue, *.svelte, tailwind.config.*"
---

# Design-System: Oxford Pine & Botanical Mineral (Read- / Operate-Modus)

## 1. OKLCH-Farbsystem (100 % sRGB In-Gamut, ≤10 % Akzentanteil)
Verwende niemals reines `#000000` oder `#FFFFFF` als Grundfläche und kein grelles Giftgrün. Akzentfarben bleiben streng auf ≤10 % der sichtbaren Fläche beschränkt (Restrained-Strategie). Standardstart ist der augenschonende Oxford-Pine-Dunkelmodus, mit direktem Hell-/Dunkel-Umschalter in der Kopfzeile.

### Hellmodus (`:root` – Botanical Mineral & Deep Pine)
```css
:root {
  --bg-canvas: oklch(0.974 0.005 155);      /* #F4F8F5 */
  --bg-surface: oklch(0.993 0.003 155);     /* #FBFEFC */
  --bg-subtle: oklch(0.942 0.009 155);      /* #E7EFEA */
  --border-subtle: oklch(0.870 0.012 155);  /* #CEDAD2 */
  --ink-primary: oklch(0.215 0.015 162);    /* #131D19 */
  --ink-secondary: oklch(0.445 0.018 162);  /* #4B5B54 */
  --accent-primary: oklch(0.435 0.095 160); /* #166246 */
  --accent-btn-bg: oklch(0.410 0.095 160);  /* #135A40 */
  --accent-on: oklch(0.985 0.003 155);      /* #F8FBF9 */
  --feedback-warn: oklch(0.495 0.100 62);   /* #8A531B – ruhiges Ocker statt Stress-Rot */
  --feedback-ok: oklch(0.435 0.095 160);    /* #166246 */
  --highlight-bg: oklch(0.938 0.062 95);    /* #F7EBBC */
  --highlight-ink: oklch(0.215 0.015 162);  /* #131D19 */
}
```

### Dunkelmodus (`[data-theme="dark"]` – Oxford Pine Slate, Anti-Glare, Elevation NUR über hellere Flächen)
- Body-Kontrast unter APCA `Lc -90` (keine Halation), Secondary mindestens `Lc -60`.
- Im Dunkelmodus **keine** schweren Schatten zur Tiefenstaffelung – Hierarchie entsteht ausschließlich über hellere Flächen (`--bg-canvas` -> `--bg-surface` -> `--bg-subtle`) + `1px solid var(--border-subtle)`.

```css
[data-theme="dark"] {
  --bg-canvas: oklch(0.182 0.014 164);      /* #0E1613 */
  --bg-surface: oklch(0.224 0.016 164);     /* #15201C */
  --bg-subtle: oklch(0.266 0.018 164);      /* #1D2B26 */
  --border-subtle: oklch(0.328 0.018 162);  /* #2B3B35 */
  --ink-primary: oklch(0.892 0.008 158);    /* #D6DFDA */
  --ink-secondary: oklch(0.768 0.012 158);  /* #ADB9B3 */
  --accent-primary: oklch(0.765 0.105 160); /* #6BC79E */
  --accent-btn-bg: oklch(0.435 0.095 160);  /* #166246 */
  --accent-on: oklch(0.985 0.003 155);      /* #F8FBF9 */
  --feedback-warn: oklch(0.795 0.105 72);   /* #E6B16E */
  --feedback-ok: oklch(0.765 0.105 160);    /* #6BC79E */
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
