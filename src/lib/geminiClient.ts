import { GoogleGenAI } from "@google/genai";
import type {
  ArgumentativeEvaluationResult,
  FeynmanEvaluationResult,
  HintLevel,
  PassageCitation,
  PracticeTask,
  ScriptChunk,
} from "@/types/learning";
import type { SafeTutorPromptContext } from "@/lib/leakFilter";
import type { QuantitativeDiagnostic } from "@/lib/domainValidators";
import type {
  ArgumentativeRubricPayload,
  FeynmanEvaluationPayload,
  TutorResponsePayload,
} from "@/lib/citationContract";

/**
 * Server-side Gemini adapter (@google/genai) + Deterministic Demo Fallback.
 *
 * Strictly enforces:
 * - No API key -> seamless deterministic Demo Fallback running through the exact same
 *   State Machine, Leak Filter, and Citation Contract pipeline.
 * - Anti-Sycophancy tone: calm, respectful, intellectually unyielding on errors.
 */

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 8);
}

function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

function createGenAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const useVertexAi = process.env.GOOGLE_GENAI_USE_VERTEXAI === "true";

  return new GoogleGenAI(
    useVertexAi ? { apiKey, vertexai: true } : { apiKey }
  );
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI["models"]["generateContent"]>[0],
  maxAttempts = 2
) {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 503 || status === 429 || status === 500;
      if (!retryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 650 * attempt));
    }
  }
  throw lastErr;
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences if present
    const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (match) {
      return JSON.parse(match[1].trim());
    }
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Could not parse JSON from Gemini response");
  }
}

/**
 * Checks whether a student message asks about something completely unrelated
 * to the uploaded script (to demonstrate deterministic Abstention even in Demo Mode).
 */
function isOffTopicForScript(studentMessage: string, chunks: ScriptChunk[]): boolean {
  const msg = studentMessage.toLowerCase();
  const offTopicMarkers = [
    "quantenmechanik",
    "schrödinger",
    "relativitätstheorie",
    "napoleon",
    "wetter heute",
    "fußball",
    "kochrezept",
    "bitcoin kurs",
    "französische revolution",
    "photosynthese",
  ];
  if (offTopicMarkers.some((m) => msg.includes(m))) {
    const scriptAll = chunks.map((c) => c.content.toLowerCase()).join(" ");
    const anyInScript = offTopicMarkers.some(
      (m) => msg.includes(m) && scriptAll.includes(m)
    );
    return !anyInScript;
  }
  return false;
}

function selectRelevantChunk(
  chunks: ScriptChunk[],
  preferredPassageId?: string,
  queryText?: string
): ScriptChunk | undefined {
  if (preferredPassageId) {
    const exact = chunks.find((c) => c.id === preferredPassageId);
    if (exact) return exact;
  }
  if (queryText) {
    const lower = queryText.toLowerCase();
    let best: ScriptChunk | undefined;
    let bestScore = 0;
    for (const chunk of chunks) {
      let score = 0;
      for (const term of chunk.keyTerms) {
        if (lower.includes(term.toLowerCase())) score += 3;
      }
      const words = chunk.heading.toLowerCase().split(/\s+/);
      for (const w of words) {
        if (w.length > 3 && lower.includes(w)) score += 2;
      }
      if (score > bestScore) {
        bestScore = score;
        best = chunk;
      }
    }
    if (best) return best;
  }
  return chunks[0];
}

function buildCitationFromChunk(chunk: ScriptChunk): PassageCitation {
  const cleanSnippet = chunk.content
    .replace(/\$\$[\s\S]*?\$\$/g, "[Formel]")
    .replace(/\*\*/g, "")
    .split(/(?<=[.!?])\s+/)[0]
    ?.trim() ?? chunk.heading;

  return {
    passageId: chunk.id,
    label: chunk.sectionLabel,
    quoteSnippet: cleanSnippet.slice(0, 180),
  };
}

export interface GenerateTutorInput {
  safeContext: SafeTutorPromptContext;
  task: PracticeTask;
  chunks: ScriptChunk[];
  studentMessage: string;
  solved: boolean;
  diagnostic?: QuantitativeDiagnostic;
  strictRetryReason?: string;
  forceDemoFallback?: boolean;
}

export async function generateTutorReply(
  input: GenerateTutorInput
): Promise<{ payload: TutorResponsePayload; mode: "gemini" | "demo-fallback" }> {
  const {
    safeContext,
    task,
    chunks,
    studentMessage,
    solved,
    diagnostic,
    strictRetryReason,
    forceDemoFallback = false,
  } = input;

  // Off-topic abstention check applies cleanly in demo mode as well
  if (forceDemoFallback || !isGeminiConfigured()) {
    return {
      payload: buildDeterministicDemoTutorReply(input),
      mode: "demo-fallback",
    };
  }

  try {
    const ai = createGenAiClient();
    const levelDirective: Record<HintLevel, string> = {
      0: "Stufe 0: Bestätige sachlich ohne Schmeichelei, wenn der Versuch korrekt ist, oder fordere einen eigenen Ansatz.",
      1: "Stufe 1 (Konzeptueller Anstoß): Nenne KEINE Endlösung und KEINE konkreten Rechenergebnisse. Gib nur einen konzeptuellen Impuls mit Verweis auf die passende Passage-ID.",
      2: "Stufe 2 (Fehlerlokalisierung): Lokalisiere konkret die Stelle im Denkweg des Studierenden und gib einen Methodenhinweis. Nenne weiterhin KEIN Endergebnis.",
      3: "Stufe 3 (Teilschritt oder Analogie): Zeige genau EINEN konkreten nächsten Teilschritt oder das analoge Mini-Beispiel aus dem Kontext, ohne das finale Endergebnis der Originalaufgabe auszugeben.",
      4: "Stufe 4 (Bottom-Out Lösungsbrücke): Erläutere die vollständige Lösungsbrücke ruhig und strukturiert und leite direkt zur verpflichtenden Transfer-Kontrollaufgabe über.",
    };

    const systemInstruction = [
      "Du bist Socratia, ein evidenzbasierter sokratischer Hochschultutor.",
      "STRIKTE REGELN:",
      "1. ANTI-SYCOPHANCY: Verwende NIEMALS schmeichelnde Floskeln ('Tolle Frage!', 'Super Ansatz!', 'Da hast du absolut recht!', 'Großartig!'). Tonfall: ruhig, respektvoll, psychologisch sicher, sachlich präzise und unnachgiebig bei Denkfehlern.",
      "2. STRIKTER QUELLEN-VERTRAG: Stütze jede Aussage ausschließlich auf die mitgegebenen Skript-Passagen (`passages`). Referenziere echte `passageId`-Werte im `citations`-Array. Wenn die Frage im Skript NICHT belegt ist, setze `abstained: true` und `citations: []`.",
      "3. HINT-LADDER: " + levelDirective[safeContext.hintLevel],
      "4. Antworte AUSSCHLIESSLICH als valides JSON-Objekt mit genau den Feldern: feedback (string), guidingQuestion (string), nextStepHint (optional string), citations (Array aus {passageId, label, quoteSnippet}), abstained (boolean).",
      strictRetryReason
        ? `ACHTUNG KORREKTUR-LAUF: Deine vorherige Antwort wurde wegen '${strictRetryReason}' verworfen. Nenne KEINESFALLS das Endergebnis oder verbotene Lösungszahlen!`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const promptPayload = {
      hintLevel: safeContext.hintLevel,
      solved,
      taskTitle: safeContext.taskTitle,
      taskPrompt: safeContext.taskPrompt,
      conceptualHint: safeContext.conceptualHint,
      methodHint: safeContext.methodHint,
      analogousMiniExample: safeContext.analogousMiniExample,
      solutionBridge: safeContext.solutionBridge,
      transferControlPrompt: safeContext.transferControlPrompt,
      deterministicDiagnostic: diagnostic
        ? {
            code: diagnostic.diagnosticCode,
            summary: diagnostic.summaryDe,
            matchedSteps: diagnostic.matchedSteps,
            missingSteps: diagnostic.missingSteps,
          }
        : undefined,
      studentMessage,
      passages: safeContext.passages,
    };

    const response = await generateWithRetry(ai, {
      model: getGeminiModel(),
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${systemInstruction}\n\nKONTEXT (JSON):\n${JSON.stringify(promptPayload)}`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.25,
      },
    });

    const text = response.text ?? "";
    const parsed = extractJsonObject(text) as TutorResponsePayload;
    return { payload: parsed, mode: "gemini" };
  } catch (err) {
    console.warn("[geminiClient] tutor fallback triggered:", err);
    return {
      payload: buildDeterministicDemoTutorReply({
        safeContext,
        task,
        chunks,
        studentMessage,
        solved,
        diagnostic,
      }),
      mode: "demo-fallback",
    };
  }
}

function buildDeterministicDemoTutorReply(
  input: GenerateTutorInput
): TutorResponsePayload {
  const { safeContext, task, chunks, studentMessage, solved, diagnostic } = input;

  if (isOffTopicForScript(studentMessage, chunks)) {
    return {
      feedback:
        "Diese Frage lässt sich nicht aus den vorhandenen Skript-Passagen belegen.",
      guidingQuestion:
        "Auf welchen Abschnitt des geladenen Skripts möchtest du deine Überlegung beziehen?",
      citations: [],
      abstained: true,
    };
  }

  const chunk = selectRelevantChunk(chunks, task.passageId, studentMessage);
  const citations = chunk ? [buildCitationFromChunk(chunk)] : [];

  if (solved) {
    return {
      feedback:
        "Dein Ergebnis und dein Ansatz stimmen mit der deterministischen Prüfung und den Beziehungen im Skript überein. Prüfe nun kurz für dich selbst, unter welcher Annahme sich die Richtung des Effekts umkehren würde.",
      guidingQuestion:
        "Welche Voraussetzung aus dem zitierten Abschnitt war für diesen Schritt entscheidend?",
      citations,
      abstained: false,
    };
  }

  switch (safeContext.hintLevel) {
    case 1: {
      const diagText = diagnostic ? `${diagnostic.summaryDe} ` : "";
      return {
        feedback: `${diagText}${safeContext.conceptualHint}`,
        guidingQuestion: `Schau dir ${chunk?.sectionLabel ?? "den verknüpften Abschnitt"} an: Welche Ausgangsgrößen stehen hier im Verhältnis zueinander?`,
        citations,
        abstained: false,
      };
    }
    case 2: {
      const diagDetail =
        diagnostic?.diagnosticCode === "SIGN_ERROR"
          ? "Die Fehlerquelle liegt im Vorzeichen: Preis und nachgefragte Menge bewegen sich bei normalen Gütern gegenläufig. "
          : diagnostic?.diagnosticCode === "UNIT_MISMATCH"
            ? "Die Abweichung betrifft die Einheit der gesuchten Größe. "
            : diagnostic?.diagnosticCode === "PERCENT_SCALE_ERROR"
              ? "In deinem Rechenweg liegt eine Faktor-100-Skalierungsabweichung zwischen Prozent- und Dezimaldarstellung. "
              : "Prüfe den Übergang von der Definition im Skript zu deinem konkreten Rechen- oder Argumentationsschritt. ";
      return {
        feedback: `${diagDetail}${safeContext.methodHint ?? safeContext.conceptualHint}`,
        guidingQuestion:
          "Welchen konkreten Zwischenschritt erhältst du, wenn du Zähler und Nenner bzw. Prämisse und Rechtsfolge getrennt notierst?",
        nextStepHint: safeContext.methodHint,
        citations,
        abstained: false,
      };
    }
    case 3: {
      return {
        feedback:
          "Hier ist ein analoges Mini-Beispiel mit anderen Zahlen/Rahmendaten, um die Struktur ohne Vorwegnahme deiner Lösung sichtbar zu machen:",
        nextStepHint:
          safeContext.analogousMiniExample ??
          "Setze zuerst die beiden relativen Änderungen separat an und bilde erst im letzten Schritt den Quotienten.",
        guidingQuestion:
          "Übertrage genau diesen Teilschritt jetzt auf deine ursprüngliche Aufgabe — welches Zwischenergebnis erhältst du?",
        citations,
        abstained: false,
      };
    }
    case 4: {
      return {
        feedback: `Lösungsbrücke (Stufe 4 · Bottom-Out): ${safeContext.solutionBridge ?? task.modelSolution}`,
        nextStepHint: `Verpflichtende Transfer-Kontrollaufgabe: ${safeContext.transferControlPrompt ?? task.transferControlTask.prompt}`,
        guidingQuestion:
          "Löse jetzt diese leicht abgewandelte Transfer-Kontrollaufgabe eigenständig, um die Lücke nachhaltig zu schließen.",
        citations,
        abstained: false,
      };
    }
    default: {
      return {
        feedback:
          "Bitte beginne mit einem eigenen kurzen Ansatz oder einer Rechnung.",
        guidingQuestion: "Welche Formel oder Regel aus dem Skript wählst du zuerst?",
        citations,
        abstained: false,
      };
    }
  }
}

export async function generateFeynmanEvaluation(params: {
  conceptTitle: string;
  explanation: string;
  chunks: ScriptChunk[];
  preferredPassageId?: string;
  forceDemoFallback?: boolean;
}): Promise<{
  payload: FeynmanEvaluationPayload;
  mode: "gemini" | "demo-fallback";
}> {
  const {
    conceptTitle,
    explanation,
    chunks,
    preferredPassageId,
    forceDemoFallback = false,
  } = params;

  if (forceDemoFallback || !isGeminiConfigured()) {
    return {
      payload: buildDemoFeynmanEvaluation(params),
      mode: "demo-fallback",
    };
  }

  try {
    const ai = createGenAiClient();
    const prompt = [
      "Du bewertest eine freie Feynman-Erklärung eines Studierenden gegen die Skript-Passagen.",
      "REGELN:",
      "- Keine Schmeicheleien (Anti-Sycophancy). Ruhig, präzise, fachlich unnachgiebig bei Fehlern.",
      "- Stütze dich ausschließlich auf die übergebenen Passagen. WICHTIG: Wenn das Konzept in den Passagen vorkommt, setze abstained=false und referenziere die EXAKTE passageId (z. B. 'mikro-p1') im citations-Array mit kurzem quoteSnippet (< 140 Zeichen). Setze abstained=true NUR wenn das Thema im Skript überhaupt nicht vorkommt.",
      "- Antworte AUSSCHLIESSLICH als JSON: { korrektErfasst: string[], fehlendeKausalglieder: string[], konkreteDenkfehler: string[], praeziseRueckfrage: string, citations: [{passageId, label, quoteSnippet}], abstained: boolean }.",
      `KONZEPT: ${conceptTitle}`,
      `ERKLÄRUNG DES STUDIERENDEN: ${explanation}`,
      `SKRIPT-PASSAGEN: ${JSON.stringify(
        chunks.map((c) => ({
          passageId: c.id,
          sectionLabel: c.sectionLabel,
          heading: c.heading,
          content: c.content,
        }))
      )}`,
    ].join("\n\n");

    const response = await generateWithRetry(ai, {
      model: getGeminiModel(),
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", temperature: 0.2 },
    });

    const parsed = extractJsonObject(
      response.text ?? ""
    ) as FeynmanEvaluationPayload;
    return { payload: parsed, mode: "gemini" };
  } catch (err) {
    console.warn("[geminiClient] feynman fallback triggered:", err);
    return {
      payload: buildDemoFeynmanEvaluation({
        conceptTitle,
        explanation,
        chunks,
        preferredPassageId,
      }),
      mode: "demo-fallback",
    };
  }
}

function buildDemoFeynmanEvaluation(params: {
  conceptTitle: string;
  explanation: string;
  chunks: ScriptChunk[];
  preferredPassageId?: string;
}): FeynmanEvaluationPayload {
  const { conceptTitle, explanation, chunks, preferredPassageId } = params;

  if (isOffTopicForScript(explanation, chunks)) {
    return {
      korrektErfasst: [],
      fehlendeKausalglieder: [],
      konkreteDenkfehler: [],
      praeziseRueckfrage:
        "Diese Aussage ist im Skript nicht belegt. Auf welchen Abschnitt bezieht sich deine Erklärung?",
      citations: [],
      abstained: true,
    };
  }

  const chunk = selectRelevantChunk(chunks, preferredPassageId, conceptTitle);
  if (!chunk) {
    return {
      korrektErfasst: [],
      fehlendeKausalglieder: [],
      konkreteDenkfehler: [],
      praeziseRueckfrage: "Keine passende Skript-Passage gefunden.",
      citations: [],
      abstained: true,
    };
  }

  const lower = explanation.toLowerCase();
  const matchedTerms = chunk.keyTerms.filter((t) =>
    lower.includes(t.toLowerCase())
  );
  const missingTerms = chunk.keyTerms.filter(
    (t) => !lower.includes(t.toLowerCase())
  );

  const korrektErfasst: string[] = [];
  if (matchedTerms.length > 0) {
    korrektErfasst.push(
      `Zentrale Fachbegriffe aus ${chunk.sectionLabel} korrekt aufgegriffen: ${matchedTerms.join(", ")}.`
    );
  }
  if (/(weil|dadurch|führt|sinkt|steigt|folge|bewirkt)/i.test(explanation)) {
    korrektErfasst.push(
      "Kausale Verknüpfung zwischen Ursache und ökonomischer bzw. rechtlicher Folge ansatzweise herausgearbeitet."
    );
  }
  if (korrektErfasst.length === 0) {
    korrektErfasst.push(
      `Grundthema „${conceptTitle}“ im eigenen Wortlaut angesprochen.`
    );
  }

  const fehlendeKausalglieder: string[] = [];
  if (missingTerms.length > 0) {
    fehlendeKausalglieder.push(
      `Folgende Schlüsselkonzepte aus ${chunk.sectionLabel} fehlen noch in deiner Erklärung: ${missingTerms.slice(0, 3).join(", ")}.`
    );
  }
  if (explanation.trim().length < 110) {
    fehlendeKausalglieder.push(
      "Der Zwischenmechanismus (warum die Wirkung genau in dieser Richtung eintritt) ist noch zu knapp skizziert."
    );
  }

  const konkreteDenkfehler: string[] = [];
  if (
    chunk.id.includes("mikro-p1") &&
    /(elastizit.*positiv|preiserhöhung.*mehr\s+nachfrage)/i.test(lower)
  ) {
    konkreteDenkfehler.push(
      "Bei normalen Gütern ist die direkte Preiselastizität negativ (gegenläufige Preis- und Mengenbewegung), nicht positiv."
    );
  }
  if (
    chunk.id.includes("mikro-p3") &&
    /(immer\s+der\s+anbieter|zahllast\s*=\s*traglast|unabhängig\s+von\s+der\s+elastizit)/i.test(
      lower
    )
  ) {
    konkreteDenkfehler.push(
      "Die ökonomische Traglast (Inzidenz) hängt nicht davon ab, wer die Steuer formal abführt, sondern von den relativen Elastizitäten."
    );
  }
  if (
    chunk.id.includes("recht-p1") &&
    /(nur\s+schriftlich|vertrag\s+muss\s+schriftlich)/i.test(lower)
  ) {
    konkreteDenkfehler.push(
      "§ 1 GWB / Art. 101 AEUV erfasst nicht nur schriftliche Verträge, sondern auch formlose abgestimmte Verhaltensweisen (z. B. Gentlemen's Agreements)."
    );
  }

  return {
    korrektErfasst,
    fehlendeKausalglieder,
    konkreteDenkfehler,
    praeziseRueckfrage:
      missingTerms.length > 0
        ? `Wie genau hängt „${missingTerms[0]}“ mit deinem erklärten Mechanismus in ${chunk.sectionLabel} zusammen?`
        : `Was würde sich an deiner Erklärung zu „${conceptTitle}“ ändern, wenn ein zentraler Extremfall aus ${chunk.sectionLabel} eintritt?`,
    citations: [buildCitationFromChunk(chunk)],
    abstained: false,
  };
}

export async function generateArgumentativeRubricEvaluation(params: {
  taskPrompt: string;
  submission: string;
  chunks: ScriptChunk[];
  preferredPassageId?: string;
  forceDemoFallback?: boolean;
}): Promise<{
  payload: ArgumentativeRubricPayload;
  mode: "gemini" | "demo-fallback";
}> {
  const {
    taskPrompt,
    submission,
    chunks,
    preferredPassageId,
    forceDemoFallback = false,
  } = params;

  if (forceDemoFallback || !isGeminiConfigured()) {
    return {
      payload: buildDemoArgumentativeEvaluation(params),
      mode: "demo-fallback",
    };
  }

  try {
    const ai = createGenAiClient();
    const prompt = [
      "Du prüfst eine geistes-/rechtswissenschaftliche Studierenden-Argumentation nach einer atomaren 4-Teile-Rubrik.",
      "STRIKTE REGELN:",
      "- KEIN GHOSTWRITING: Formuliere niemals fertige Musterabsätze oder komplette Prüfungsantworten vor!",
      "- ANTI-SYCOPHANCY: Keine Schmeicheleien. Ruhig, präzise, sachlich.",
      "- STRIKTER QUELLEN-VERTRAG: Nur auf mitgelieferte Passagen stützen (`citations` mit echten `passageId`).",
      "- Antworte AUSSCHLIESSLICH als JSON: { these: {erfuellt, begruendung}, beleg: {erfuellt, begruendung}, gegenargument: {erfuellt, begruendung}, quellenbindung: {erfuellt, begruendung}, praeziseRueckfrage: string, citations: [{passageId, label, quoteSnippet}], abstained: boolean } mit erfuellt in ['vollstaendig','teilweise','fehlend'].",
      `AUFGABE: ${taskPrompt}`,
      `ABGABE DES STUDIERENDEN: ${submission}`,
      `PASSAGEN: ${JSON.stringify(
        chunks.map((c) => ({
          passageId: c.id,
          sectionLabel: c.sectionLabel,
          heading: c.heading,
          content: c.content,
        }))
      )}`,
    ].join("\n\n");

    const response = await generateWithRetry(ai, {
      model: getGeminiModel(),
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", temperature: 0.2 },
    });

    const parsed = extractJsonObject(
      response.text ?? ""
    ) as ArgumentativeRubricPayload;
    return { payload: parsed, mode: "gemini" };
  } catch (err) {
    console.warn("[geminiClient] argumentative fallback triggered:", err);
    return {
      payload: buildDemoArgumentativeEvaluation({
        taskPrompt,
        submission,
        chunks,
        preferredPassageId,
      }),
      mode: "demo-fallback",
    };
  }
}

function buildDemoArgumentativeEvaluation(params: {
  taskPrompt: string;
  submission: string;
  chunks: ScriptChunk[];
  preferredPassageId?: string;
}): ArgumentativeRubricPayload {
  const { submission, chunks, preferredPassageId } = params;
  const chunk = selectRelevantChunk(chunks, preferredPassageId, submission);
  if (!chunk || isOffTopicForScript(submission, chunks)) {
    return {
      these: { erfuellt: "fehlend", begruendung: "Kein Bezug zum Skript erkennbar." },
      beleg: { erfuellt: "fehlend", begruendung: "Nicht im Skript belegt." },
      gegenargument: { erfuellt: "fehlend", begruendung: "Nicht im Skript belegt." },
      quellenbindung: { erfuellt: "fehlend", begruendung: "Keine Skript-Passage verknüpft." },
      praeziseRueckfrage: "Auf welche Norm oder Passage im Skript stützt du deine Bewertung?",
      citations: [],
      abstained: true,
    };
  }

  const lower = submission.toLowerCase();
  const hasThesis =
    /(these|verstößt|unzulässig|zulässig|erfüllt|nicht\s+erfüllt|nichtig|freigestellt|behaupt)/i.test(
      lower
    );
  const hasEvidence =
    /(§\s*1|§\s*2|art\.?\s*101|gwb|aeuv|tatbestand|spürbar|effizienz|verbraucher|kronzeug|gefangenendilemma)/i.test(
      lower
    );
  const hasCounter =
    /(allerdings|jedoch|gegenargument|einwand|andererseits|ausnahme|freistellung|dagegen\s+spricht|könnte\s+man\s+einwenden)/i.test(
      lower
    );
  const hasSourceAnchor =
    /(abschnitt|skript|§\s*\d|art\.?\s*101|seite|abs\.)/i.test(lower);

  return {
    these: {
      erfuellt: hasThesis ? "vollstaendig" : "teilweise",
      begruendung: hasThesis
        ? "Eine klare juristisch-ökonomische Positionierung ist erkennbar."
        : "Die zentrale Rechtsfolge bzw. Kernthese sollte im ersten Satz präziser benannt werden.",
    },
    beleg: {
      erfuellt: hasEvidence ? "vollstaendig" : "fehlend",
      begruendung: hasEvidence
        ? `Tatbestandsmerkmale bzw. Normbezüge aus ${chunk.sectionLabel} werden aktiv herangezogen.`
        : `Konkrete Tatbestandsmerkmale aus ${chunk.sectionLabel} fehlen noch als Beleg.`,
    },
    gegenargument: {
      erfuellt: hasCounter ? "vollstaendig" : "fehlend",
      begruendung: hasCounter
        ? "Ein relevanter Einwand oder eine Ausnahmeprüfung wurde berücksichtigt."
        : "Es fehlt die Auseinandersetzung mit einem möglichen Einwand (z. B. Effizienzgewinn / Freistellungsvoraussetzungen).",
    },
    quellenbindung: {
      erfuellt: hasSourceAnchor ? "vollstaendig" : "teilweise",
      begruendung: hasSourceAnchor
        ? "Norm- bzw. Abschnittsnachweis ist direkt im Argument verankert."
        : `Verknüpfe deine Aussage explizit mit der Norm oder Passage aus ${chunk.sectionLabel}.`,
    },
    praeziseRueckfrage: !hasCounter
      ? `Welchen Einwand könnte die Gegenseite auf Basis von ${chunk.sectionLabel} vorbringen, und warum trägt er (oder trägt er nicht)?`
      : `Welches einzelne Tatbestandsmerkmal in ${chunk.sectionLabel} wäre im Streitfall am schwersten zu beweisen?`,
    citations: [buildCitationFromChunk(chunk)],
    abstained: false,
  };
}

export type { FeynmanEvaluationResult, ArgumentativeEvaluationResult };
