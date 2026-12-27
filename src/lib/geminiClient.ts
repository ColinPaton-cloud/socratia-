import { GoogleGenAI } from "@google/genai";
import type {
  ArgumentativeEvaluationResult,
  FeynmanEvaluationResult,
  HintLevel,
  Locale,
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
  locale?: Locale;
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
    locale = "de",
  } = input;

  if (forceDemoFallback || !isGeminiConfigured()) {
    return {
      payload: buildDeterministicDemoTutorReply({ ...input, locale }),
      mode: "demo-fallback",
    };
  }

  try {
    const ai = createGenAiClient();
    const isEn = locale === "en";
    const levelDirective: Record<HintLevel, string> = isEn
      ? {
          0: "Level 0: Confirm factually without flattery if the attempt is correct, or prompt for an initial attempt.",
          1: "Level 1 (Conceptual Nudge): Do NOT reveal the final answer or calculated numbers. Give only a conceptual impulse referencing the matching passageId.",
          2: "Level 2 (Error Localization): Pinpoint the exact gap in the student's reasoning and give a method hint. Still NEVER reveal the final answer.",
          3: "Level 3 (Partial Step / Analogy): Show ONE concrete next sub-step or the analogous mini-example from context without giving the original task's final answer.",
          4: "Level 4 (Bottom-Out Solution Bridge): Calmly walk through the full solution bridge and transition directly to the mandatory transfer control task.",
        }
      : {
          0: "Stufe 0: Bestätige sachlich ohne Schmeichelei, wenn der Versuch korrekt ist, oder fordere einen eigenen Ansatz.",
          1: "Stufe 1 (Konzeptueller Anstoß): Nenne KEINE Endlösung und KEINE konkreten Rechenergebnisse. Gib nur einen konzeptuellen Impuls mit Verweis auf die passende Passage-ID.",
          2: "Stufe 2 (Fehlerlokalisierung): Lokalisiere konkret die Stelle im Denkweg des Studierenden und gib einen Methodenhinweis. Nenne weiterhin KEIN Endergebnis.",
          3: "Stufe 3 (Teilschritt oder Analogie): Zeige genau EINEN konkreten nächsten Teilschritt oder das analoge Mini-Beispiel aus dem Kontext, ohne das finale Endergebnis der Originalaufgabe auszugeben.",
          4: "Stufe 4 (Bottom-Out Lösungsbrücke): Erläutere die vollständige Lösungsbrücke ruhig und strukturiert und leite direkt zur verpflichtenden Transfer-Kontrollaufgabe über.",
        };

    const systemInstruction = isEn
      ? [
          "You are Socratia, an evidence-based Socratic university tutor. Respond strictly in ENGLISH.",
          "STRICT RULES:",
          "1. ANTI-SYCOPHANCY: NEVER use flattering filler ('Great question!', 'Awesome approach!', 'You're absolutely right!'). Tone: calm, respectful, psychologically safe, yet intellectually unyielding on errors.",
          "2. STRICT CITATION CONTRACT: Base every claim exclusively on the supplied script `passages`. Reference real `passageId` values in `citations` with short `quoteSnippet` (< 140 chars). If unsupported in the script, set `abstained: true` and `citations: []`.",
          "3. HINT LADDER: " + levelDirective[safeContext.hintLevel],
          "4. Output ONLY a valid JSON object with exact keys: feedback (string), guidingQuestion (string), nextStepHint (optional string), citations (array of {passageId, label, quoteSnippet}), abstained (boolean).",
          strictRetryReason
            ? `STRICT RETRY: Previous draft was rejected due to '${strictRetryReason}'. NEVER include the final numerical/text answer!`
            : "",
        ]
          .filter(Boolean)
          .join("\n")
      : [
          "Du bist Socratia, ein evidenzbasierter sokratischer Hochschultutor. Antworte auf DEUTSCH.",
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
  const {
    safeContext,
    task,
    chunks,
    studentMessage,
    solved,
    diagnostic,
    locale = "de",
  } = input;
  const isEn = locale === "en";

  if (isOffTopicForScript(studentMessage, chunks)) {
    return {
      feedback: isEn
        ? "This question cannot be verified from the uploaded script passages."
        : "Diese Frage lässt sich nicht aus den vorhandenen Skript-Passagen belegen.",
      guidingQuestion: isEn
        ? "Which section of the loaded script would you like to base your reasoning on?"
        : "Auf welchen Abschnitt des geladenen Skripts möchtest du deine Überlegung beziehen?",
      citations: [],
      abstained: true,
    };
  }

  const chunk = selectRelevantChunk(chunks, task.passageId, studentMessage);
  const citations = chunk ? [buildCitationFromChunk(chunk)] : [];

  if (solved) {
    return {
      feedback: isEn
        ? "Your result and reasoning match the deterministic check and the relationships in the script. Briefly verify for yourself under which assumption the direction of the effect would reverse."
        : "Dein Ergebnis und dein Ansatz stimmen mit der deterministischen Prüfung und den Beziehungen im Skript überein. Prüfe nun kurz für dich selbst, unter welcher Annahme sich die Richtung des Effekts umkehren würde.",
      guidingQuestion: isEn
        ? "Which assumption in the cited passage was decisive for this step?"
        : "Welche Voraussetzung aus dem zitierten Abschnitt war für diesen Schritt entscheidend?",
      citations,
      abstained: false,
    };
  }

  switch (safeContext.hintLevel) {
    case 1: {
      const diagText = diagnostic ? `${diagnostic.summaryDe} ` : "";
      return {
        feedback: `${diagText}${safeContext.conceptualHint}`,
        guidingQuestion: isEn
          ? `Review ${chunk?.sectionLabel ?? "the linked passage"}: which initial quantities are placed in a ratio here?`
          : `Schau dir ${chunk?.sectionLabel ?? "den verknüpften Abschnitt"} an: Welche Ausgangsgrößen stehen hier im Verhältnis zueinander?`,
        citations,
        abstained: false,
      };
    }
    case 2: {
      const diagDetail = isEn
        ? diagnostic?.diagnosticCode === "SIGN_ERROR"
          ? "The error lies in the sign: price and quantity demanded move in opposite directions for ordinary goods. "
          : diagnostic?.diagnosticCode === "UNIT_MISMATCH"
            ? "The discrepancy is in the unit of the target economic quantity. "
            : diagnostic?.diagnosticCode === "PERCENT_SCALE_ERROR"
              ? "There is a factor-of-100 scaling mismatch between percentage and decimal representation. "
              : "Check the transition from the definition in the script to your concrete calculation or legal argument step. "
        : diagnostic?.diagnosticCode === "SIGN_ERROR"
          ? "Die Fehlerquelle liegt im Vorzeichen: Preis und nachgefragte Menge bewegen sich bei normalen Gütern gegenläufig. "
          : diagnostic?.diagnosticCode === "UNIT_MISMATCH"
            ? "Die Abweichung betrifft die Einheit der gesuchten Größe. "
            : diagnostic?.diagnosticCode === "PERCENT_SCALE_ERROR"
              ? "In deinem Rechenweg liegt eine Faktor-100-Skalierungsabweichung zwischen Prozent- und Dezimaldarstellung. "
              : "Prüfe den Übergang von der Definition im Skript zu deinem konkreten Rechen- oder Argumentationsschritt. ";
      return {
        feedback: `${diagDetail}${safeContext.methodHint ?? safeContext.conceptualHint}`,
        guidingQuestion: isEn
          ? "What intermediate value do you get when you write numerator and denominator (or statutory element and consequence) separately?"
          : "Welchen konkreten Zwischenschritt erhältst du, wenn du Zähler und Nenner bzw. Prämisse und Rechtsfolge getrennt notierst?",
        nextStepHint: safeContext.methodHint,
        citations,
        abstained: false,
      };
    }
    case 3: {
      return {
        feedback: isEn
          ? "Here is an analogous mini-example with different numbers to reveal the structure without giving away your final answer:"
          : "Hier ist ein analoges Mini-Beispiel mit anderen Zahlen/Rahmendaten, um die Struktur ohne Vorwegnahme deiner Lösung sichtbar zu machen:",
        nextStepHint:
          safeContext.analogousMiniExample ??
          (isEn
            ? "Set up both relative changes separately first, then take their ratio in the final step."
            : "Setze zuerst die beiden relativen Änderungen separat an und bilde erst im letzten Schritt den Quotienten."),
        guidingQuestion: isEn
          ? "Apply that exact sub-step back to your original problem — what intermediate value do you obtain?"
          : "Übertrage genau diesen Teilschritt jetzt auf deine ursprüngliche Aufgabe — welches Zwischenergebnis erhältst du?",
        citations,
        abstained: false,
      };
    }
    case 4: {
      return {
        feedback: isEn
          ? `Solution Bridge (Level 4 · Bottom-Out): ${safeContext.solutionBridge ?? task.modelSolution}`
          : `Lösungsbrücke (Stufe 4 · Bottom-Out): ${safeContext.solutionBridge ?? task.modelSolution}`,
        nextStepHint: isEn
          ? `Mandatory Transfer Control Task: ${safeContext.transferControlPrompt ?? task.transferControlTask.prompt}`
          : `Verpflichtende Transfer-Kontrollaufgabe: ${safeContext.transferControlPrompt ?? task.transferControlTask.prompt}`,
        guidingQuestion: isEn
          ? "Now solve this slightly varied transfer control task independently to consolidate the concept."
          : "Löse jetzt diese leicht abgewandelte Transfer-Kontrollaufgabe eigenständig, um die Lücke nachhaltig zu schließen.",
        citations,
        abstained: false,
      };
    }
    default: {
      return {
        feedback: isEn
          ? "Please start with a short attempt or calculation of your own."
          : "Bitte beginne mit einem eigenen kurzen Ansatz oder einer Rechnung.",
        guidingQuestion: isEn
          ? "Which formula or rule from the script do you select first?"
          : "Welche Formel oder Regel aus dem Skript wählst du zuerst?",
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
  locale?: Locale;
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
    locale = "de",
  } = params;

  if (forceDemoFallback || !isGeminiConfigured()) {
    return {
      payload: buildDemoFeynmanEvaluation({ ...params, locale }),
      mode: "demo-fallback",
    };
  }

  try {
    const ai = createGenAiClient();
    const prompt =
      locale === "en"
        ? [
            "You evaluate a student's free-form Feynman explanation against the script passages. Respond strictly in ENGLISH.",
            "RULES:",
            "- Zero flattery (Anti-Sycophancy). Calm, precise, intellectually unyielding on errors.",
            "- Ground strictly in the provided passages. IMPORTANT: When the concept appears in the passages, set abstained=false and reference the EXACT passageId (e.g. 'mikro-p1') in citations with a concise quoteSnippet (< 140 chars). Set abstained=true ONLY if the topic is absent from the script.",
            "- Output ONLY valid JSON with exact keys: { korrektErfasst: string[], fehlendeKausalglieder: string[], konkreteDenkfehler: string[], praeziseRueckfrage: string, citations: [{passageId, label, quoteSnippet}], abstained: boolean }.",
            `CONCEPT: ${conceptTitle}`,
            `STUDENT EXPLANATION: ${explanation}`,
            `SCRIPT PASSAGES: ${JSON.stringify(
              chunks.map((c) => ({
                passageId: c.id,
                sectionLabel: c.sectionLabel,
                heading: c.heading,
                content: c.content,
              }))
            )}`,
          ].join("\n\n")
        : [
            "Du bewertest eine freie Feynman-Erklärung eines Studierenden gegen die Skript-Passagen. Antworte auf DEUTSCH.",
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
  locale?: Locale;
}): FeynmanEvaluationPayload {
  const {
    conceptTitle,
    explanation,
    chunks,
    preferredPassageId,
    locale = "de",
  } = params;
  const isEn = locale === "en";

  if (isOffTopicForScript(explanation, chunks)) {
    return {
      korrektErfasst: [],
      fehlendeKausalglieder: [],
      konkreteDenkfehler: [],
      praeziseRueckfrage: isEn
        ? "This claim is not supported by the script. Which section does your explanation refer to?"
        : "Diese Aussage ist im Skript nicht belegt. Auf welchen Abschnitt bezieht sich deine Erklärung?",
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
      praeziseRueckfrage: isEn
        ? "No matching script passage found."
        : "Keine passende Skript-Passage gefunden.",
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
      isEn
        ? `Key domain terms from ${chunk.sectionLabel} captured accurately: ${matchedTerms.join(", ")}.`
        : `Zentrale Fachbegriffe aus ${chunk.sectionLabel} korrekt aufgegriffen: ${matchedTerms.join(", ")}.`
    );
  }
  if (
    /(weil|dadurch|führt|sinkt|steigt|folge|bewirkt|because|therefore|leads|causes|rises|falls|results)/i.test(
      explanation
    )
  ) {
    korrektErfasst.push(
      isEn
        ? "Causal link between underlying mechanism and economic/legal outcome is articulated."
        : "Kausale Verknüpfung zwischen Ursache und ökonomischer bzw. rechtlicher Folge ansatzweise herausgearbeitet."
    );
  }
  if (korrektErfasst.length === 0) {
    korrektErfasst.push(
      isEn
        ? `Core concept "${conceptTitle}" addressed in your own words.`
        : `Grundthema „${conceptTitle}“ im eigenen Wortlaut angesprochen.`
    );
  }

  const fehlendeKausalglieder: string[] = [];
  if (missingTerms.length > 0) {
    fehlendeKausalglieder.push(
      isEn
        ? `Key concepts from ${chunk.sectionLabel} still missing in your explanation: ${missingTerms.slice(0, 3).join(", ")}.`
        : `Folgende Schlüsselkonzepte aus ${chunk.sectionLabel} fehlen noch in deiner Erklärung: ${missingTerms.slice(0, 3).join(", ")}.`
    );
  }
  if (explanation.trim().length < 110) {
    fehlendeKausalglieder.push(
      isEn
        ? "The intermediate causal step (why the effect moves in that exact direction) is still sketched too briefly."
        : "Der Zwischenmechanismus (warum die Wirkung genau in dieser Richtung eintritt) ist noch zu knapp skizziert."
    );
  }

  const konkreteDenkfehler: string[] = [];
  if (
    chunk.id.includes("mikro-p1") &&
    /(elastizit.*positiv|elasticity.*positive|preiserhöhung.*mehr\s+nachfrage)/i.test(
      lower
    )
  ) {
    konkreteDenkfehler.push(
      isEn
        ? "For ordinary goods, own-price elasticity is negative (price and quantity move in opposite directions), not positive."
        : "Bei normalen Gütern ist die direkte Preiselastizität negativ (gegenläufige Preis- und Mengenbewegung), nicht positiv."
    );
  }

  return {
    korrektErfasst,
    fehlendeKausalglieder,
    konkreteDenkfehler,
    praeziseRueckfrage:
      missingTerms.length > 0
        ? isEn
          ? `How exactly does "${missingTerms[0]}" connect to the mechanism you explained in ${chunk.sectionLabel}?`
          : `Wie genau hängt „${missingTerms[0]}“ mit deinem erklärten Mechanismus in ${chunk.sectionLabel} zusammen?`
        : isEn
          ? `How would your explanation of "${conceptTitle}" change under an extreme boundary case from ${chunk.sectionLabel}?`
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
  locale?: Locale;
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
    locale = "de",
  } = params;

  if (forceDemoFallback || !isGeminiConfigured()) {
    return {
      payload: buildDemoArgumentativeEvaluation({ ...params, locale }),
      mode: "demo-fallback",
    };
  }

  try {
    const ai = createGenAiClient();
    const prompt =
      locale === "en"
        ? [
            "You evaluate a law/humanities student argument against an atomic 4-part rubric. Respond strictly in ENGLISH.",
            "STRICT RULES:",
            "- NO GHOSTWRITING: Never draft finished model paragraphs or complete exam answers!",
            "- ANTI-SYCOPHANCY: Zero flattery. Calm, precise, objective.",
            "- STRICT CITATION CONTRACT: Ground only in the provided passages (`citations` with exact `passageId` and quoteSnippet < 140 chars).",
            "- Output ONLY valid JSON with exact keys: { these: {erfuellt, begruendung}, beleg: {erfuellt, begruendung}, gegenargument: {erfuellt, begruendung}, quellenbindung: {erfuellt, begruendung}, praeziseRueckfrage: string, citations: [{passageId, label, quoteSnippet}], abstained: boolean } where erfuellt is in ['vollstaendig','teilweise','fehlend'].",
            `TASK: ${taskPrompt}`,
            `STUDENT SUBMISSION: ${submission}`,
            `PASSAGES: ${JSON.stringify(
              chunks.map((c) => ({
                passageId: c.id,
                sectionLabel: c.sectionLabel,
                heading: c.heading,
                content: c.content,
              }))
            )}`,
          ].join("\n\n")
        : [
            "Du prüfst eine geistes-/rechtswissenschaftliche Studierenden-Argumentation nach einer atomaren 4-Teile-Rubrik. Antworte auf DEUTSCH.",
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
  locale?: Locale;
}): ArgumentativeRubricPayload {
  const { submission, chunks, preferredPassageId, locale = "de" } = params;
  const isEn = locale === "en";
  const chunk = selectRelevantChunk(chunks, preferredPassageId, submission);
  if (!chunk || isOffTopicForScript(submission, chunks)) {
    return {
      these: {
        erfuellt: "fehlend",
        begruendung: isEn ? "No link to script detected." : "Kein Bezug zum Skript erkennbar.",
      },
      beleg: {
        erfuellt: "fehlend",
        begruendung: isEn ? "Not supported in script." : "Nicht im Skript belegt.",
      },
      gegenargument: {
        erfuellt: "fehlend",
        begruendung: isEn ? "Not supported in script." : "Nicht im Skript belegt.",
      },
      quellenbindung: {
        erfuellt: "fehlend",
        begruendung: isEn ? "No script passage linked." : "Keine Skript-Passage verknüpft.",
      },
      praeziseRueckfrage: isEn
        ? "Which statutory rule or passage in the script supports your assessment?"
        : "Auf welche Norm oder Passage im Skript stützt du deine Bewertung?",
      citations: [],
      abstained: true,
    };
  }

  const lower = submission.toLowerCase();
  const hasThesis =
    /(these|thesis|violat|prohibit|unlawful|lawful|void|verstößt|unzulässig|zulässig|erfüllt|nichtig|freigestellt)/i.test(
      lower
    );
  const hasEvidence =
    /(§\s*1|§\s*2|art\.?\s*101|gwb|aeuv|tfeu|concerted|undertaking|efficiency|consumer|tatbestand|spürbar|effizienz|verbraucher)/i.test(
      lower
    );
  const hasCounter =
    /(however|although|counterargument|objection|defense|whereas|exemption|allerdings|jedoch|gegenargument|einwand|andererseits|ausnahme|freistellung)/i.test(
      lower
    );
  const hasSourceAnchor =
    /(section|script|art\.?\s*101|§\s*\d|p\.\s*\d|abschnitt|skript|seite)/i.test(
      lower
    );

  return {
    these: {
      erfuellt: hasThesis ? "vollstaendig" : "teilweise",
      begruendung: hasThesis
        ? isEn
          ? "A clear legal/economic position is articulated."
          : "Eine klare juristisch-ökonomische Positionierung ist erkennbar."
        : isEn
          ? "State your central legal conclusion more explicitly in the opening sentence."
          : "Die zentrale Rechtsfolge bzw. Kernthese sollte im ersten Satz präziser benannt werden.",
    },
    beleg: {
      erfuellt: hasEvidence ? "vollstaendig" : "fehlend",
      begruendung: hasEvidence
        ? isEn
          ? `Statutory elements from ${chunk.sectionLabel} are actively applied.`
          : `Tatbestandsmerkmale bzw. Normbezüge aus ${chunk.sectionLabel} werden aktiv herangezogen.`
        : isEn
          ? `Specific statutory elements from ${chunk.sectionLabel} are still missing as evidence.`
          : `Konkrete Tatbestandsmerkmale aus ${chunk.sectionLabel} fehlen noch als Beleg.`,
    },
    gegenargument: {
      erfuellt: hasCounter ? "vollstaendig" : "fehlend",
      begruendung: hasCounter
        ? isEn
          ? "A plausible defense or exemption objection is addressed."
          : "Ein relevanter Einwand oder eine Ausnahmeprüfung wurde berücksichtigt."
        : isEn
          ? "Consider and rebut a plausible counterargument (e.g., lack of binding contract or efficiency defense)."
          : "Es fehlt die Auseinandersetzung mit einem möglichen Einwand (z. B. Effizienzgewinn / Freistellungsvoraussetzungen).",
    },
    quellenbindung: {
      erfuellt: hasSourceAnchor ? "vollstaendig" : "teilweise",
      begruendung: hasSourceAnchor
        ? isEn
          ? "Statutory or section citation is directly anchored in the argument."
          : "Norm- bzw. Abschnittsnachweis ist direkt im Argument verankert."
        : isEn
          ? `Anchor your claim explicitly to the rule or passage in ${chunk.sectionLabel}.`
          : `Verknüpfe deine Aussage explizit mit der Norm oder Passage aus ${chunk.sectionLabel}.`,
    },
    praeziseRueckfrage: !hasCounter
      ? isEn
        ? `What objection could the opposing side raise based on ${chunk.sectionLabel}, and why does it succeed or fail?`
        : `Welchen Einwand könnte die Gegenseite auf Basis von ${chunk.sectionLabel} vorbringen, und warum trägt er (oder trägt er nicht)?`
      : isEn
        ? `Which single statutory element in ${chunk.sectionLabel} would be hardest to prove in litigation?`
        : `Welches einzelne Tatbestandsmerkmal in ${chunk.sectionLabel} wäre im Streitfall am schwersten zu beweisen?`,
    citations: [buildCitationFromChunk(chunk)],
    abstained: false,
  };
}

export type { FeynmanEvaluationResult, ArgumentativeEvaluationResult };
