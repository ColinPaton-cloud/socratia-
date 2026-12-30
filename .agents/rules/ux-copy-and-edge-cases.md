---
trigger: model_decision
description: Regeln für sachliche deutsche Studierenden-UX-Copy, verbotene KI-Marketing-Floskeln und die verpflichtende 5-Zustands-Matrix (Empty, Loading, Error, Offline, Stress/Overflow) in allen Ansichten.
---

# UX-Copy & 5-Zustands-Matrix

## 1. Sachliche, präzise UX-Copy (Studierenden-Perspektive)
- **Tonalität:** Ruhig, respektvoll, direkt – wie ein gutes Fachbuch oder ein präzises Laborwerkzeug.
- **Sentence Case:** Normale Groß-/Kleinschreibung in Überschriften, Labels und Buttons (keine Großbuchstaben-Banner).
- **Aktive Verben + konkretes Objekt:** Buttons benennen exakt die Aktion und ihr Ziel (z. B. `Stapel löschen` / `Abbrechen`, `Skript importieren`, `Antwort prüfen`, `Sitzung beenden` – niemals generisches `OK`, `Los geht's!` oder `Weiter`).
- **Verbotene AI-Floskeln (sofort ersetzen):**
  - „entfesseln“, „auf das nächste Level heben“, „nahtlos“, „Lernreise“, „revolutionär“, „magisch“, „KI-gestützt“ als Füllwort.
  - „Ups!“, „Woohoo!“, „Super gemacht!“, „Fantastische Frage!“.
  - Erzwungene Marketing-Kontraste („Kein Tool. Eine Plattform.“).
  - Inflationäre Gedankenstriche als Stilmittel in UI-Texten.

## 2. Verpflichtende 5-Zustands-Matrix pro Ansicht
Jede Hauptansicht (Lernmodus, Skript-Split-View, Übungslabor, Prüfungs-Check) muss alle fünf Zustände explizit und sauber abbilden:

1. **Empty State (Leerzustand):**
   - Erklärt in ein bis zwei sachlichen Sätzen, was hier passiert, und bietet eine direkte, konkrete Primäraktion (`Skript importieren` bzw. `Beispieldaten laden`), ohne leere Rahmen-Boxen oder Fake-Metriken.
2. **Loading State (Ladezustand):**
   - Erscheint erst nach **200 ms Verzögerung** (kein Flackern bei schnellen lokalen Aktionen < 200 ms).
   - Nutzt maßhaltige Skeleton-Flächen in den exakten Abmessungen des Zielinhalts (kein Layout-Shift, keine dekorativen Spinner-Texte).
3. **Error State (Fehlerzustand):**
   - Nennt die konkrete Ursache in verständlichem Deutsch (z. B. Netzwerkfehler, Dateiformat, Rate-Limit).
   - Enthält explizit den beruhigenden Hinweis zur **lokalen Datensicherheit** (*„Dein bisheriger Lernstand bleibt lokal im Browser gespeichert.“*).
   - Bietet eine direkte Wiederholen-Aktion (`Erneut versuchen`).
4. **Offline State (Offline-Betrieb):**
   - Erkennbar über einen ruhigen, nicht-pulsierenden Statushinweis bei fehlender Verbindung (`navigator.onLine === false`).
   - Alle lokalen Funktionen (Skript lesen, FSRS-Karten abrufen, deterministische Rechenprüfung, Prüfungs-Check, Notizen/Markierungen) bleiben uneingeschränkt nutzbar; nur KI-Nachfragen weisen sachlich auf den Offline-Modus hin.
5. **Stress- & Overflow-Handling:**
   - Überlange Fachbegriffe (≥ 45 Zeichen, z. B. *Donaudampfschifffahrtsgesellschaftskapitän* / *Wettbewerbsbeschränkungsrechtfertigungstatbestand*) brechen sauber via `overflow-wrap: anywhere` / `hyphens: auto`, ohne das Layout zu sprengen.
   - Breite LaTeX-Formeln, Codeblöcke und Tabellen scrollen **lokal innerhalb ihres Containers** (`overflow-x: auto`), niemals die gesamte Seite (0 px Horizontal-Overflow auf `390px` Mobile und `1440px` Desktop).
