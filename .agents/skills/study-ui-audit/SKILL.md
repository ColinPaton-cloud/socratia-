---
name: study-ui-audit
description: Statischer Anti-Slop-Code-Scan und geschlossene visuelle Browser-Prüfung (/browser) in vier Zuständen (Desktop 1440x900 Hell/Dunkel & Mobile 390x844 Hell/Dunkel) samt Prüfprotokoll und Screenshots in walkthrough.md.
---

# Study-UI-Audit (Statischer Scan + Live-Browser-Verifikation)

Führe diesen Audit nach jeder UI-Implementierung vollständig aus und behebe gefundene Mängel direkt im Code, bevor das Ergebnis abgenommen wird.

## Phase 1: Statischer Quellcode-Scan (Match-and-Refuse)
Prüfe alle geänderten Dateien in `src/` auf Verstöße gegen `AGENTS.md`, `design-system-study-ui.md` und `ux-copy-and-edge-cases.md`:

1. **Verbotene Patterns (müssen 0 Treffer liefern):**
   - `Sparkles` oder `lucide-react` Icons (erlaubt sind ausschließlich `@phosphor-icons/react`)
   - `backdrop-blur` / `backdrop-filter` auf Arbeitsflächen oder Navigation
   - `transition-all` / `transition: all`
   - `bg-gradient-` / `linear-gradient` / `radial-gradient` (außer funktionale Datenvisualisierung)
   - `animate-pulse` / `animate-bounce` / `bounce:` > 0
   - `text-justify`
   - `Inter` oder `Roboto` in CSS/Fonts
   - Reines `#000000` / `#FFFFFF` als Canvas-Hintergrund
   - Verbotene Copy-Floskeln (`entfesseln`, `nächstes Level`, `nahtlos`, `Lernreise`, `revolutionär`, `Ups!`, `Woohoo!`)
   - Emojis in UI-Komponenten
2. **Pflicht-Checks im Code:**
   - Alle OKLCH-Tokens für `:root` und `[data-theme="dark"]` exakt vorhanden.
   - `tabular-nums lining-nums` auf allen Zählern, Timern und Tabellen.
   - Klickflächen ≥ `44px` (Mobile) / ≥ `40px` (Desktop).
   - `:focus-visible` Ring (`2px solid var(--accent-primary)`, `2px` Offset) und `scroll-margin-top: 72px`.
   - Alle 5 Zustände (Empty, Loading >200ms Skeleton, Error + Datensicherheitshinweis + Retry, Offline, Stress/Overflow) implementiert.

## Phase 2: Live-Browser-Prüfung via `/browser` (4 Pflicht-Zustände)
Prüfe die laufende Anwendung in exakt vier Viewport-/Theme-Kombinationen:

1. **Desktop Hellmodus:** `1440×900`, Standard-Hellmodus (`:root`)
2. **Desktop Dunkelmodus:** `1440×900`, `[data-theme="dark"]`
3. **Mobile Hellmodus:** `390×844`, Standard-Hellmodus
4. **Mobile Dunkelmodus:** `390×844`, `[data-theme="dark"]`

### Pflichtchecks im Browser
- **Konsole & Netzwerk:** `0` Konsolenfehler, `0` fehlgeschlagene Netzwerkanfragen (HTTP ≥ 400).
- **Horizontal-Overflow:** `document.documentElement.scrollWidth <= window.innerWidth` auf `390px` und `1440px` (auch bei langen Fachbegriffen & breiten LaTeX-Formeln, die lokal scrollen müssen).
- **Zeilenlänge:** Fließtext in der Lesespalte maximal `≤ 75` Zeichen pro Zeile (Ziel `≤ 66ch`).
- **Tastatur-Fokus:** Per `Tab` durch primäre Bedienelemente navigieren und sichtbaren `:focus-visible`-Ring bestätigen.
- **Lern-Shortcuts:** Funktion von `Space` (Antwort aufdecken), `1–4` (FSRS-Bewertung), `/` (Suche/Befehlsfokus) und `Esc` (Drawer/Dialog schließen) testen.
- **Zustände prüfen:** Empty State, Error-/Offline-Verhalten und Overflow-Verhalten (45-Zeichen-Begriff / breite Formel) verifizieren.

## Phase 3: Nachbesserung & Dokumentation
- Korrigiere jeden gefundenen Kontrast-, Fokus-, Overflow-, Konsolen- oder Anti-Slop-Mangel sofort im Code und prüfe erneut.
- Dokumentiere das vollständige Prüfprotokoll samt eingebetteten Screenshots aller vier Zustände (Desktop Hell/Dunkel & Mobile Hell/Dunkel) in `walkthrough.md`.
