# Socratia — Evidenzbasierte KI-Lernumgebung für Studierende

> **Deterministische Lernwissenschaft steuert die KI — nicht umgekehrt.**

**Socratia** verwandelt Vorlesungsskripte (PDF, Markdown & LaTeX) in eine ruhige, split-attention-freie Lernumgebung. Anders als generische KI-Chatbots, die Studierenden das Denken abnehmen, erzwingt Socratia alle pädagogischen Schutzmechanismen, Lernmodelle und Quellenbindungen **deterministisch in TypeScript (`src/lib/`) außerhalb des Sprachmodells**.

---

## Kernarchitektur (Bounded-Tutor)

```mermaid
flowchart TB
  subgraph Client["Client (Next.js App Router · Local-First IndexedDB)"]
    UI["4 Bereiche: Heute · Kurse & Skripte · Übungslabor · Prüfungs-Check (No-AI)"]
    FSRS["fsrsScheduler.ts (ts-fsrs DSR + Interleaving)"]
    BKT["bktModel.ts (P(known) + Scaffolding-Fading)"]
    VAL["domainValidators.ts (MINT/VWL Zahlen-, Vorzeichen- & Einheitenprüfung)"]
  end

  subgraph Server["Serverseitige Route Handler (Rate-Limited)"]
    SM["tutorStateMachine.ts (Attempt-Gate + 4-Stufen-Hint-Ladder)"]
    LEAK["leakFilter.ts (Context-Isolation + Answer-Leak & Anti-Sycophancy Guard)"]
    CITE["citationContract.ts (Zod-Schema + Abstention-Pfad)"]
    LLM["Gemini API (@google/genai) + Deterministischer Demo-Fallback"]
    SM --> LEAK --> LLM --> CITE --> LEAK
  end

  UI --> FSRS
  UI --> BKT
  UI --> VAL
  UI -- "0 KI-Calls aus Prüfungs-Check!" --> SM
```

### Evidenzbasierte Didaktik-Invarianten
- **Attempt-before-Help & 4-Stufen-Hint-Ladder (`tutorStateMachine.ts`):** Blockiert direkte Lösungsanfragen auf Stufe 0, schaltet Hinweise maximal schrittweise von Stufe 1 bis 4 frei und koppelt die Lösungsbrücke (Stufe 4) zwingend an eine leicht abgewandelte **Transfer-Kontrollaufgabe**.
- **Zweistufiger Schutz vor Answer Leakage & Sycophancy (`leakFilter.ts`):** Auf den Stufen 0–2 gelangt `modelSolution` gar nicht erst in den LLM-Prompt-Kontext; ein deterministischer Post-Filter verwirft Ausgaben mit Endergebnis-Leaks und entfernt schmeichelnde Floskeln.
- **Strikter Quellen-Vertrag (`citationContract.ts`):** Jede LLM-Ausgabe wird gegen strikte `zod`-Schemas und reale Passage-IDs des Skripts validiert. Fehlen belegte Quellen, greift zwingend der **Abstention-Pfad**.
- **Inspektierbare Lernmodelle außerhalb des LLM:**
  - **Spaced Repetition (`fsrsScheduler.ts`):** Deterministisches DSR-Scheduling über `ts-fsrs` mit konfigurierbarer *Desired Retention* (70–97 %), *Easy Days* und automatischem **Concept-Interleaving**.
  - **Bayesian Knowledge Tracing (`bktModel.ts`):** Transparentes `P(known)` pro Konzept — wird **ausschließlich durch unassistierte Erstversuche** aktualisiert und steuert adaptives Scaffolding (*Worked Example → Completion Problem → Transfer*).
- **Fachspezifische Prüf-Engines (`domainValidators.ts`):** Deterministische Zahlen-, Bruch-, Vorzeichen- und Einheitenprüfung (MINT/VWL) *vor* dem LLM sowie atomare 4-Teile-Rubrik (*These, Beleg, Gegenargument, Quellenbindung*) für Geistes- und Rechtswissenschaften ohne Ghostwriting.
- **Strikter No-AI Prüfungs-Check:** Zeitversetzte Transferfragen komplett ohne KI, mit verpflichtendem **Confidence Rating (1–5)** zur metakognitiven Kalibrierung. Erst ein unassistierter, korrekter Erstversuch vergibt den Status **„Gemeistert“**.

---

## Funktionsübersicht

1. **Heute (FSRS & Interleaving):** Fällige Active-Recall-Karten mit Tastatur-Shortcuts (`Leertaste`, `1–4`) & Wischgesten, Desired Retention, Easy Days und strukturierte **25-Minuten-Lerneinheit** (5 Min. Warmup · 10 Min. Skript · 7 Min. Tutor · 3 Min. Feynman).
2. **Kurse & Skripte (2-Spalten-Arbeitsbereich):** Zwei realistische WiWi-Demokurse (*Mikroökonomie I* & *Wirtschaftsrecht*) + Multi-File-Upload (`.pdf`, `.md`, `.txt`, Drag & Drop, Anhängen an bestehende Themen), KaTeX-Formelsatz, umschaltbarer **Struktur-Blick** (Mayers Wissensstrukturen), Highlight-zu-FSRS-Karte per `layoutId`-Animation und einklappbarer Sokratischer Tutor mit klickbaren Quellen-Chips.
3. **Übungslabor:** Inspektierbares BKT-Modell inkl. manuellem Test-Umschalter, adaptives Scaffolding/Fading sowie **Feynman-Erklärmodus** mit atomarer JSON-Rubrik.
4. **Prüfungs-Check (No-AI):** 100 % KI-freier Transfer-Check mit Konfidenz-Kalibrierung und Kompetenz-Übersicht.
5. **„Calm Editorial“-Design:** Warm Paper Light Mode (`#FBF9F3`), Anti-Halation Dark Mode (`#121212` mit erhöhtem Fließtextgewicht & +12 % Zeilenhöhe), Fokusmodus (`F`), Command Palette (`Cmd/Ctrl+K`) und Framer-Motion-Federphysik.

---

## Tech-Stack

- **Framework & Sprache:** Next.js 15 (App Router), React 19, TypeScript (strict)
- **UI & Motion:** Tailwind CSS v4, Framer Motion (`SPRING_UI` / `SPRING_GESTURE`), KaTeX, Lucide Icons
- **Lernalgorithmen & Parsing:** `ts-fsrs`, `zod`, `unpdf`
- **KI & Sicherheit:** `@google/genai` (serverseitige Route Handler + deterministischer Demo-Fallback), IP-Rate-Limiting, HTTP-Security-Header
- **Persistenz & Tests:** IndexedDB (mit LocalStorage-Fallback hinter `LearningRepository`), Vitest (**25 Unit-Tests**)

---

## Lokal starten

```bash
npm install
cp .env.local.example .env.local
# Optional: GEMINI_API_KEY in .env.local eintragen (ohne Key läuft der deterministische Demo-Fallback)
npm run dev
```

### Tests & Build prüfen

```bash
npm test          # 25 automatisierte Vitest-Unit-Tests (State-Machine, Leak-Filter, BKT, FSRS, Validators, Rate-Limit)
npm run typecheck # Strikte TypeScript-Prüfung (tsc --noEmit)
npm run build     # Produktiver Next.js-Build
```

---

## Deployment auf Vercel

1. Repository auf GitHub pushen (`.env.local` ist über `.gitignore` ausgeschlossen).
2. Auf [vercel.com](https://vercel.com) neues Projekt aus dem GitHub-Repo importieren.
3. Unter **Settings → Environment Variables** optional `GEMINI_API_KEY` und `GEMINI_MODEL=gemini-3.5-flash-lite` hinterlegen.
4. Deployen — das eingebaute IP-Rate-Limiting (20 Gemini-Anfragen / 10 Min. pro IP, danach sanfter Demo-Fallback) schützt deinen API-Key im öffentlichen Betrieb.

---

## Lizenz

MIT — siehe [LICENSE](./LICENSE).
