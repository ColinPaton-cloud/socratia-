---
name: security-release-audit
description: Umfassende Security-, Resilienz- und Compliance-Release-Prüfung (CVE-Check via npm ls, Secret-Scan, API-/Zod-/Rate-Limit-Audit, XSS/KaTeX/PDF-Härtung, Storage-Resilienz, EU AI Act Art. 50 und Live-Browser-Unhappy-Path-Tests in walkthrough.md).
---

# Security-Release-Audit

Führe diese Checkliste vor jedem Produktions-Release bzw. nach Security-/API-/Storage-Änderungen vollständig aus und dokumentiere alle realen Command-Outputs und Browser-Ergebnisse in `walkthrough.md`.

## 1. Dependencies & Supply-Chain
- `npm ls next sharp katex unpdf pdfjs-dist jspdf markdown-it` ausführen und echten Output sichern.
- Prüfen: `next >= 15.5.28` (oder `>= 16.4.1`), `sharp >= 0.35.5`, `katex >= 0.16.21`, keine `"latest"`-Wildcards in `package.json`, kein verwundbares `markdown-it@14.1.0`, `package-lock.json` aktuell und committet.

## 2. Secret- & Leak-Scan
- Repository & Client-Bundle auf geleakte Secrets prüfen (`NEXT_PUBLIC_` nur für nicht-sensitive URLs, keine `GEMINI_API_KEY`, `service_role`, `sb_secret_`, `AIza`, `sk-`, `eyJ`-Tokens in `src/` oder Client-Chunks).
- Sicherstellen, dass `.env.local` nicht von Git verfolgt wird (`git ls-files | grep env`).
- Serverseitige Secret-Module mit `server-only` (oder strikter Server-Route-Grenze) schützen.

## 3. API-Routen, Server Actions & Auth
- Alle Handler unter `src/app/api/` prüfen:
  - Strikte Zod-Validierung ohne unsichere `z.any()`-Durchleitungen für untrusted Payloads.
  - Rate Limiting + Input-/Dateigrößen-Obergrenzen direkt im Handler.
  - Falls Auth/DB vorhanden: serverseitiges `getUser()`/`getClaims()`, Ownership-Check und RLS.
  - Kein PII-/Prompt-Logging in `console.error`/`console.warn`.

## 4. XSS, KaTeX, PDF & Prompt-Injection
- Alle `dangerouslySetInnerHTML`-Stellen prüfen: ausschließlich sanitisiertes KaTeX mit `trust: false`, Blockieren von `\htmlData`/`\href`/etc., escaptem Fehler-Fallback; URL-Allowlist (`http:`, `https:`, `mailto:`).
- PDF-Uploads serverseitig auf Dateigröße, Dateianzahl und `%PDF-`-Magic-Bytes prüfen.
- Prompt-Aufbau prüfen: klare Trennung von Systeminstruktion und untrusted PDF-/Nutzerdaten.
- Security Headers in `next.config.ts` prüfen (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`, `Content-Security-Policy`).

## 5. Resilienz, Browser-Speicher & Compliance
- LLM-Retry/Backoff: Exponential Backoff + Jitter + `maxRetries` nur bei `429`, `408`, `5xx` (nicht bei `400`, `402`, `403`).
- `src/app/error.tsx` und `src/app/global-error.tsx` (mit `<html>` + `<body>`) vorhanden.
- Browser-Speicher: `try...catch` (`QuotaExceededError`), RAM-State, max. eine IndexedDB, Zod-Validierung beim Laden, Backup-Export + Löschfunktion + Safari-7-Tage-ITP-Hinweis.
- **EU AI Act Art. 50:** Barrierefreier, klar sichtbarer KI-Hinweis beim ersten Kontakt.

## 6. Automatisierte Tests & Live-Browser-Verifikation (`/browser`)
- `npm test && npm run typecheck && npm run build` fehlerfrei ausführen.
- Lokal via `/browser` auf **Desktop (`1440×900`)** und **Mobile (`390×844`)** prüfen:
  - `0` Konsolenfehler, `0` unerwartete fehlgeschlagene Netzwerk-Requests.
  - Unhappy Paths testen: ungültige Datei hochladen (z. B. gefälschte `.pdf` ohne `%PDF-`), leere/zu lange Eingabe, Fehlerzustand mit Retry-Button, Offline-Verhalten, sichtbarer `:focus-visible`-Ring.
  - Sichtbarkeit des EU-AI-Act-Art.-50-KI-Hinweises beim ersten Kontakt per Screenshot belegen.
- Ergebnisse, echte Command-Outputs und Screenshots in `walkthrough.md` festhalten.
