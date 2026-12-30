---
trigger: glob
globs: "*.ts, *.tsx, *.js, *.jsx, next.config.*, package.json"
---

# Security & Stabilität (Next.js, Gemini/LLM, PDF, KaTeX & Browser-Speicher)

## 1. Versionen, CVEs & Supply-Chain
- **Mindestversionen gegen bekannte CVEs:**
  - `next`: `>= 16.4.1` (bzw. `>= 15.5.28` auf dem 15.x-Zweig) inkl. `sharp >= 0.35.5`
  - `katex`: `>= 0.16.21`
  - `pdfjs-dist` (bzw. gekapselte PDF-Engine): `>= 4.2.67` bzw. `isEvalSupported: false`
  - `jspdf`: `>= 4.2.1` (falls eingesetzt)
  - Kein verwundbares `markdown-it@14.1.0`
- **Gepinnte Versionen:** Keine `"latest"`-Einträge in `package.json`; Lockfile (`package-lock.json`) immer mitcommitten. Neue Abhängigkeiten vor Installation gegen npm verifizieren (Slopsquatting-Schutz).

## 2. Security Headers (`next.config.ts`)
Alle Routen liefern mindestens folgende HTTP-Security-Header aus:
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `Content-Security-Policy` (restriktiv abgestimmt auf Next.js, KaTeX, Google Fonts und eigene API-Endpunkte; `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`)

## 3. API-Härtung, XSS, PDF & Prompt-Injection
- **Handler-Sicherheit:** Jeder Route Handler / jede Server Action validiert Body/Query/FormData strikt per Zod (keine offenen `z.any()`-Felder für untrusted Kernstrukturen), prüft Rate Limits sowie Eingabelängen-Obergrenzen.
- **PDF-Upload-Validierung:** Dateigrößenlimit, Dateianzahl-Limit **und** serverseitige Magic-Byte-Prüfung (`%PDF-`, Bytes `0x25 0x50 0x44 0x46 0x2D`) bei `.pdf`-Uploads; saubere `422`-Fehler statt `500` bei manipulierten/beschädigten Dateien.
- **KaTeX & Rendering-Schutz:**
  - `katex.renderToString(..., { trust: false, maxExpand: 500, maxSize: 10 })` erzwingen.
  - Gefährliche/untrusted LaTeX-Makros (`\htmlData`, `\htmlClass`, `\htmlId`, `\htmlStyle`, `\href`, `\url`) vor dem Rendern entfernen/blockieren und im `catch`-Fallback niemals rohes unescapetes HTML zurückgeben (stets HTML-escapen!).
  - Links/URLs strikt gegen Allowlist `http:`, `https:`, `mailto:` prüfen (niemals `javascript:` / `data:`).
- **Prompt-Injection-Isolation:** Systeminstruktionen strikt getrennt von hochgeladenen PDF-Inhalten und Studierenden-Eingaben übergeben; untrusted Nutzer-/Skript-Inhalte explizit mit Delimitern (z. B. `<untrusted_script_content>...</untrusted_script_content>`) kennzeichnen und anweisen, darin enthaltene Anweisungen niemals auszuführen.

## 4. Gemini-/LLM-API-Resilienz
- **Selektives Retry mit Exponential Backoff + Jitter:** Wiederholungen (`maxRetries`, z. B. `3`) **ausschließlich** bei transienten Fehlern (`429`, `408`, `5xx`, Netzwerkfehler) – **niemals** bei `400`, `401`, `402`, `403`, `422`.
- **Obergrenzen & Logging:** Input-/Token-Obergrenzen und Rate Limiting vor dem LLM-Aufruf erzwingen. In Server-Logs und Error-Trackern (z. B. Sentry) niemals rohe Studierenden-Prompts, Notizen oder PII loggen (nur Fehlercode/Metadaten).

## 5. Browser-Speicher, Error Boundaries & Compliance
- **Robuster Browser-Speicher:**
  - Alle `localStorage`- und `IndexedDB`-Lese-/Schreibvorgänge strikt in `try...catch` kapseln (`QuotaExceededError` explizit abfangen und Nutzer sachlich informieren).
  - Aktiven Zustand zusätzlich im RAM (React State) halten; maximal **eine** IndexedDB-Datenbank (`socratia-learning-db`) verwenden.
  - Gelesene Daten beim Laden mit **Zod** validieren (korrupte/manipulierte Einträge sicher verwerfen statt Absturz).
  - Export-Funktion (JSON/Backup + Anki/Markdown), Lösch-/Reset-Funktion und sachlicher Hinweis zur **Safari 7-Tage-ITP-Löschregel** für lokale Browserdaten.
- **Error Boundaries:** `src/app/error.tsx` sowie `src/app/global-error.tsx` (mit eigenen `<html>`- und `<body>`-Tags) bereitstellen.
- **EU AI Act Art. 50:** Beim ersten Kontakt klar, barrierefrei und dauerhaft erkennbar machen, dass Nutzer im Tutor-/Planer-/Feynman-Bereich mit einer KI interagieren (und welche Bereiche 100 % KI-frei arbeiten).
