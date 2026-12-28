# Socratia — Evidence-Based AI Learning Workspace

> **Deterministic learning science governs the AI — never the other way around.**

**Live Demo:** https://socratia-study.vercel.app/ · **Stack:** Next.js 15 · TypeScript · Tailwind v4 · Framer Motion · `ts-fsrs` · KaTeX · Provider-Agnostic LLM (Gemini / Ollama / OpenAI-Compatible) · **Tests:** 44/44 Vitest passing (incl. 5-Point Socratic Stress Test)

**Socratia** turns university lecture scripts (PDF, Markdown & LaTeX) into a calm, split-attention-free active learning environment. Unlike generic AI chatbots that do the thinking for students, Socratia enforces every pedagogical guardrail, citation contract, and cognitive learning model **deterministically in TypeScript (`src/lib/`) outside the LLM**.

Includes a **1-click `EN | DE` language switcher** (English default for international walkthroughs, full German mode for bilingual study — preserving all FSRS & BKT progress seamlessly).

---

## Core Architecture (Bounded-Tutor)

```mermaid
flowchart TB
  subgraph Client["Client (Next.js App Router · Local-First IndexedDB)"]
    UI["4 Areas: Today · Courses & Scripts · Practice Lab · Exam Check (No-AI)"]
    FSRS["fsrsScheduler.ts (ts-fsrs DSR + Concept Interleaving)"]
    BKT["bktModel.ts (P(known) + Adaptive Scaffolding Fading)"]
    VAL["domainValidators.ts (Deterministic STEM/Econ Numeric & Unit Checker)"]
  end

  subgraph Server["Server Route Handlers (IP Rate-Limited)"]
    SM["tutorStateMachine.ts (Attempt-Gate + 4-Stage Hint Ladder)"]
    LEAK["leakFilter.ts (Context Isolation + Answer-Leak & Anti-Sycophancy Guard)"]
    CITE["citationContract.ts (Zod Schema + Forced Abstention Path)"]
    LLM["llmProvider.ts (Gemini · Local Ollama · OpenAI-Compatible · Demo Fallback)"]
    SM --> LEAK --> LLM --> CITE --> LEAK
  end

  UI --> FSRS
  UI --> BKT
  UI --> VAL
  UI -- "0 AI calls from Exam Check!" --> SM
```

### Evidence-Based Pedagogical Invariants
- **Attempt-before-Help & 4-Stage Hint Ladder (`tutorStateMachine.ts`):** Deterministically blocks direct solution requests at Level 0, unlocks hints by at most +1 level per turn (conceptual nudge → error localization → partial step / analogous mini-example), and couples Level 4 (bottom-out solution bridge) with a mandatory varied **transfer control task**.
- **Two-Layer Answer-Leakage & Anti-Sycophancy Guard (`leakFilter.ts`):** `modelSolution` is strictly stripped from the LLM prompt context on Levels 0–2; a deterministic post-LLM filter blocks leaked final answers on Levels 0–3 and strips flattering filler phrases across both English and German.
- **Strict Citation Contract (`citationContract.ts`):** Every Tutor, Feynman, and Law/Humanities evaluation is validated against `zod` schemas and real `passageId`s from the uploaded script. Missing or hallucinated citations force a deterministic **Abstention path**.
- **Inspectable Cognitive Models Outside the LLM:**
  - **Spaced Repetition (`fsrsScheduler.ts`):** Deterministic DSR scheduling via `ts-fsrs` with configurable *Desired Retention* (70–97%), *Easy Days*, keyboard shortcuts (`Space`, `1–4`), swipe gestures, and automated **concept interleaving**.
  - **Bayesian Knowledge Tracing (`bktModel.ts`):** Transparent `P(known)` per concept — updated **exclusively by unassisted first attempts** — driving adaptive scaffolding (*Worked Example → Completion Problem → Free Transfer*).
- **Domain-Specific Validators (`domainValidators.ts`):** Deterministic number, fraction, sign, scaling, and unit verification (STEM / Economics) *before* the LLM, plus an atomic 4-part rubric (*Thesis, Evidence, Counterargument, Citation Anchor*) for Law / Humanities strictly without ghostwriting.
- **Zero-AI Exam Check:** Delayed transfer assessment completely isolated from all AI endpoints, featuring mandatory **Confidence Ratings (1–5)** for metacognitive calibration. Mastery is awarded only on an unassisted, accurate first attempt.

---

## Key Features

1. **Today (FSRS, Forgetting Curve & Export):** Due active-recall deck with concept interleaving, `Space` / `1–4` shortcuts, spring-physics swipe gestures, live **14-day FSRS Power-Law Forgetting Curve** $R(t) = (1 + t/9S)^{-1}$, Desired Retention slider, Easy Days, 1-click **Anki `.csv` & Markdown Handout export**, and a structured **25-Minute Study Protocol**.
2. **Courses & Scripts (Dual-Pane Manuscript Workspace):** Two preloaded bilingual courses (*Microeconomics I* & *Competition Law & Antitrust*) + multi-file upload (`.pdf`, `.md`, `.txt`, drag & drop, **Zod-validated AI synthesis** generating starter FSRS cards, tasks & exam questions), KaTeX math plates, **Interactive Dual-Coding SVG Models** (Harberger Deadweight Loss & Amoroso–Robinson sliders), toggleable **Structure Views**, highlight-to-FSRS-card morphing via `layoutId`, and collapsible Socratic Tutor with clickable citation chips.
3. **Practice Lab:** Inspectable BKT drawer with 40%/75% threshold markers & manual test override, Worked Examples with Self-Explanation checkpoints, Completion Problems, Free Transfer tasks, and **Feynman Explanation Mode**.
4. **Exam Check (No-AI):** 100% AI-free transfer check with mandatory confidence ratings (1–5), statistical **Brier Score** calibration, competency overview, and a 1-click closed-loop action to anchor misses as FSRS cards & open the script passage.
5. **Calm Editorial Craft:** Warm Paper Light Mode (`#FBF9F3`), Anti-Halation Dark Mode (`#121212` with elevated prose weight & +12% line-height), Focus Mode (`F`), Command Palette (`Cmd/Ctrl+K`), `EN | DE` switcher, and Framer Motion spring physics.

---

## Tech Stack

- **Framework & Language:** Next.js 15 (App Router), React 19, TypeScript (strict)
- **UI & Motion:** Tailwind CSS v4, Framer Motion (`SPRING_UI` / `SPRING_GESTURE`), KaTeX, Lucide Icons
- **Learning Science & Parsing:** `ts-fsrs`, `zod`, `unpdf`
- **AI & Public Hardening:** Provider-agnostic adapter (`src/lib/llmProvider.ts`: `@google/genai`, local **Ollama**, or any **OpenAI-compatible / custom LoRA** endpoint + deterministic Demo Fallback), sliding-window IP rate limiting, HTTP security headers
- **Persistence & Testing:** IndexedDB (with LocalStorage fallback behind `LearningRepository`), Vitest (**44 automated unit & 5-point Socratic stress tests**)

---

## Local Development & Connecting Your Own LLM

```bash
npm install
cp .env.example .env.local
npm run dev
```

Socratia runs with **zero vendor lock-in** — configure one option in `.env.local`:

- **Local Private LLM via Ollama (0 €, 100% offline):**
  ```env
  LLM_PROVIDER=ollama
  OLLAMA_MODEL=qwen2.5:7b
  ```
- **Custom OpenAI-Compatible / Fine-Tuned LoRA Server (LM Studio, vLLM, Groq, OpenRouter):**
  ```env
  LLM_PROVIDER=openai-compatible
  LLM_BASE_URL=http://127.0.0.1:1234/v1
  LLM_MODEL=qwen2.5-7b-instruct
  LLM_API_KEY=optional-token
  ```
- **Cloud Gemini API (default on Vercel):**
  ```env
  LLM_PROVIDER=gemini
  GEMINI_API_KEY=your-key
  GEMINI_MODEL=gemini-3.5-flash-lite
  ```

### Verification Commands

```bash
npm test          # 44 automated Vitest unit & 5-point Socratic stress tests
npm run typecheck # Strict TypeScript check (tsc --noEmit)
npm run build     # Production Next.js build
```

---

## Deploying to Vercel

1. Push this repository to GitHub (`.env.local` is excluded via `.gitignore`).
2. Import the repository on [vercel.com](https://vercel.com).
3. Add optional environment variables under **Settings → Environment Variables**:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
4. Deploy — built-in IP rate limiting (20 Gemini requests / 10 min per IP, followed by seamless deterministic Demo Fallback) protects your quota on public CV links.

---

## License

MIT — see [LICENSE](./LICENSE).
