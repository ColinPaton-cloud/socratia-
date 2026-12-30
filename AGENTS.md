# Projekt-Verfassung: Socratia – Fokussierte Lern-App für Studierende

## 1. Produkt-Modus (Read- / Operate-Instrument)
- **Strikter Read-/Operate-Modus:** Socratia ist ein ruhiges, präzises Arbeitswerkzeug für konzentrierte 45-Minuten-Klausurvorbereitung (dichte Fachtexte, Formeln/Code, aktive Abfrage per Tastatur).
- **Kernprinzipien:** Maximale Lesbarkeit, Tastatur-First (`Space`, `1–4`, `/`, `Esc`), Local-First/Offline-Toleranz (IndexedDB), keinerlei „produktive Prokrastination“ durch überladene Dashboards oder Gamification-Ablenkung.
- **Unveränderliche Didaktik (Bounded-Tutor):**
  - Pädagogische Steuerung, Fortschritt, Antwort-Sperren (4-Stufen-Hint-Ladder + Attempt-Gate), Leak-Filter, Quellen-Vertrag (Zod + Abstention), `ts-fsrs` und `BKT` (`P(known)` nur bei unassistierten Erstversuchen) laufen deterministisch in TypeScript (`src/lib/`), niemals nur im LLM-Prompt.
  - **Anti-Sycophancy:** Niemals schmeichelnde Floskeln; sachlich präzise, respektvoll und fachlich unnachgiebig bei Denkfehlern.

## 2. Absolute Anti-Slop-Verbote (Match-and-Refuse)
Jede UI-Änderung, die gegen eines dieser Verbote verstößt, wird sofort verworfen und korrigiert:

- **Kein Gen-1-AI-Slop:**
  - Keine Violett-, Indigo- oder Pink-Verläufe.
  - Keine Neon-Glows auf Schwarz.
  - Keine radialen Hintergrund-Halos oder Cursor-Spotlights.
  - Kein Glassmorphism (`backdrop-filter: blur`) auf Arbeitsflächen oder Navigationselementen.
  - Kein Gradient-Text.
- **Kein Gen-2-AI-Slop:**
  - Kein reflexartiges Creme/Beige-Schema mit kursiver Display-Serife + Terrakotta-Button.
  - Kein Schwarz + Giftgrün und keine künstliche „Vintage-Bücher“-Deko (kein Punktraster, kein Rausch-Grain-Overlay).
- **Kein Layout-Slop:**
  - Keine identischen 3- oder 4-Spalten-Kartenraster.
  - **NIEMALS** verschachtelte Karten (*Cards inside Cards*).
  - Keine dicken farbigen Seitenstreifen (`border-l-2`/`border-l-4`) an abgerundeten Karten.
  - Keine erfundenen Demo-Metriken, Fake-Streaks oder Fake-Testimonials.
- **Kein Typo- & Icon-Slop:**
  - Kein `Inter` oder `Roboto` als Allzweck-Standard (nutze `Atkinson Hyperlegible Next`, optional `Alegreya` im Lese-Modus, `JetBrains Mono` auf `0.94em`).
  - Keine Großbuchstaben-Eyebrow-Labels (`UPPERCASE TRACKING`) oder Pill-Badges über Überschriften.
  - Keine einzeln farblich oder kursiv hervorgehobenen Wörter in Headlines (z. B. *„lernen?“* in Akzentfarbe).
  - Kein Blocksatz (`text-justify`) – Fließtext stets linksbündig bei maximal `66ch`.
  - **KEINE** Emojis als UI-Icons.
  - **Kein `Sparkles`-Icon** irgendwo in der Oberfläche.
- **Kein Motion-Slop:**
  - Keine Scroll-Fade-ins oder Initial-Mount-Einblendungen beim Laden.
  - Keine pulsierenden oder animierten Statuspunkte.
  - Kein Bounce- oder Elastic-Easing.
  - Kein `transition: all` (ausschließlich `transform` und `opacity` gezielt animieren).

## 3. Verknüpfte Detail-Regeln & Prüf-Skill
- Design-System & Tokens: `.agents/rules/design-system-study-ui.md`
- UX-Copy & 5-Zustands-Matrix: `.agents/rules/ux-copy-and-edge-cases.md`
- Visueller & statischer Audit-Skill: `.agents/skills/study-ui-audit/SKILL.md`
