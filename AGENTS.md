# Projekt-Verfassung: Evidenzbasierte Studierenden-Lern-App

## 1. Unveränderliche Didaktik- & Architektur-Regeln (Bounded-Tutor)
- **Kein reiner Systemprompt-Tutor:** Pädagogische Steuerung, Fortschritt und Antwortsperren gehören zwingend in deterministischen TypeScript-Code (`src/lib/`), niemals nur in den LLM-Prompt.
- **Attempt-before-Help & 4-Stufen-Hint-Ladder:** Der Tutor darf niemals direkt eine Komplettlösung ausgeben. Eine deterministische State-Machine verwaltet die Hinweis-Stufen 0 bis 4:
  - Stufe 0: Eigener Lösungsversuch erforderlich (Eingabefeld/Attempt-Gate).
  - Stufe 1: Konzeptueller Anstoß + Verweis auf die passende Skript-Stelle.
  - Stufe 2: Fehlerlokalisierung im eigenen Denkweg + Methodenhinweis.
  - Stufe 3: Konkreter nächster Teilschritt oder analoges Mini-Beispiel.
  - Stufe 4 (Bottom-Out): Vollständige Lösungsbrücke nach Blockade/Frustration, gekoppelt an eine verpflichtende, leicht abgewandelte Transfer-Kontrollaufgabe.
- **Schutz vor Answer Leakage:** Auf den Stufen 0 bis 2 darf die Musterlösung NICHT im LLM-Prompt-Kontext stehen. Ein nachgeschalteter deterministischer Filter verwirft jede Antwort, die das Endergebnis vorwegnimmt.
- **Strikter Quellen-Vertrag (Anti-Halluzination):** Jede LLM-Ausgabe erfolgt als strikt typisiertes JSON-Schema mit referenzierten Passage-IDs aus dem hochgeladenen Skript. Ist das Quellen-Array leer, greift zwingend ein Abstention-Pfad (Hinweis, dass die Information nicht im Skript steht).
- **Anti-Sycophancy (Sozial-epistemischer Mut):** Der Tutor nutzt niemals schmeichelnde Floskeln ("Tolle Frage!", "Da hast du absolut recht!", "Super Ansatz!"). Tonfall: ruhig, respektvoll, psychologisch sicher, aber sachlich unnachgiebig bei Denkfehlern – selbst wenn der Nutzer selbstbewusst Fachjargon verwendet.
- **Inspektierbares Lernmodell außerhalb des LLM:** Spaced Repetition läuft deterministisch über `ts-fsrs` (DSR-Modell). Das Wissensmodell (BKT / Beherrschungsgrad `P(known)`) wird ausschließlich durch unassistierte Erstversuche aktualisiert.

## 2. Design-Verfassung ("Calm Editorial" – Anti-KI-Design)
- **Explizit verboten:** Keine lila/blauen Farbverläufe, keine Neon-Glows, keine generischen Dashboard-Boxen mit harten Rahmen, keine permanenten überladenen Sidebars, keine dekorativen Maskottchen, kein Konfetti, keine Gamification-Dark-Patterns.
- **Farbsystem Light Mode (Warm Archival Parchment):** Hintergrund `#F8F6EF`, erhöhte Flächen `#FFFFFF` mit sehr feiner Haarlinie (`#DDD8C8`), Haupttext tiefes Tintengrün-Anthrazit `#17211C`, Sekundärtext `#4E5A53`.
- **Farbsystem Dark Mode (Oxford Botanical Study – Anti-Halation):** Hintergrund tiefes Bibliotheks-Grünschwarz `#0F1613` (niemals `#000000`), erhöhte Flächen Wald-Schiefer `#16201C`, Text warmes Pergament `#E4E0D5` (niemals `#FFFFFF`). Im Dark Mode Schriftgewicht für Fließtext leicht anheben (`400` -> `500`) und Zeilenhöhe um ~12 % erhöhen.
- **Signaling-Disziplin:** Genau EINE organische Akzentfarbe für Hauptaktionen (Mattes Antikes Messing `#D4A359` im Dark Mode, `#94651E` im Light Mode) und genau EINE sanfte Textmarker-Farbe (Sanftes Salbei `#26362C` Dark / `#E5EFE7` Light) für Schlüsselstellen. Niemals Status nur über Farbe kodieren (immer + Icon/Form).
- **Typografie & Cognitive Load:** Serifenschrift (z. B. Newsreader oder Source Serif 4) für Vorlesungstexte, klare Sans-Serif (Inter / Plus Jakarta Sans) für UI-Chrome, JetBrains Mono für Formeln/Tastenkürzel/Badges. Lesetexte strikt auf `55ch–68ch` Breite, `18px` Basisgröße und `1.6` Zeilenhöhe begrenzen. WCAG-Kontrast mindestens 4.5:1.
- **Split-Attention vermeiden:** Skript, Markierungen, interaktive Diagramme, Inline-Abrufkarten und sokratisches Feedback bleiben räumlich verbunden in einer maximal 2-spaltigen Ansicht (keine Fenster- oder Tab-Sprünge).

## 3. Motion-Verfassung (Fluid Spring Physics)
- **Nur funktionale Bewegung:** Keine rein dekorativen Animationen. Jede Bewegung muss räumliche Kontinuität oder direktes Feedback vermitteln.
- **Framer Motion mit Federphysik:** Keine starren `ease-in-out`-Dauern für interaktive UI-Elemente.
  - Standard-UI (Tabs, Drawer, Tutor-Panel, Karten-Aufklappen): Kritisch gedämpft (`damping: 30, stiffness: 380` bzw. `bounce: 0`), sanftes Einrasten ohne Spielzeug-Wackeln.
  - Gesten (z. B. Wischen/Bewerten von FSRS-Karten): Subtiler Bounce (`bounce: 0.15–0.2`) nur bei echter Nutzer-Bewegung.
- **Shared-Element-Kontinuität:** Nutze `layoutId` für gleitende Tab-Indikatoren und das Morphen einer Textmarkierung in eine Inline-Abrufkarte.
- **Performance & Barrierefreiheit:** Ausschließlich GPU-kompositierte `transform`- und `opacity`-Werte animieren (niemals `width`/`height`). Alle Übergänge müssen jederzeit unterbrechbar sein, auf `pointer-down` reagieren und `prefers-reduced-motion` strikt respektieren (Fallback auf kurze Opacity-Blenden).
