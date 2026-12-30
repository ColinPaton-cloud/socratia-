import { NextResponse } from "next/server";
import { z } from "zod";
import { advanceTutorState } from "@/lib/tutorStateMachine";
import {
  buildSafeTutorPromptContext,
  inspectAndSanitizeTutorOutput,
} from "@/lib/leakFilter";
import { enforceTutorCitationContract } from "@/lib/citationContract";
import {
  evaluateKeywordChecklist,
  validateQuantitativeAttempt,
  type QuantitativeDiagnostic,
} from "@/lib/domainValidators";
import { generateTutorReply } from "@/lib/geminiClient";
import { resolveLlmConfig } from "@/lib/llmProvider";
import {
  PracticeTaskApiSchema,
  ScriptChunkApiSchema,
  TutorSessionApiSchema,
} from "@/lib/apiSchemas";
import {
  checkRateLimit,
  extractClientIp,
  LLM_RATE_LIMIT,
} from "@/lib/rateLimit";
import { safeLogError } from "@/lib/sanitize";
import type {
  PracticeTask,
  ScriptChunk,
  TutorSessionState,
} from "@/types/learning";

export const maxDuration = 30;

const TutorRequestSchema = z.object({
  session: TutorSessionApiSchema,
  task: PracticeTaskApiSchema,
  chunks: z.array(ScriptChunkApiSchema).max(60),
  studentMessage: z.string().max(3000),
  requestNextHint: z.boolean().optional().default(false),
  locale: z.enum(["en", "de"]).optional().default("de"),
});

export async function GET() {
  const cfg = resolveLlmConfig();
  return NextResponse.json({
    geminiConfigured: cfg.configured,
    configured: cfg.configured,
    mode: cfg.provider,
    model: cfg.model,
    isLocal: cfg.isLocal,
    displayLabel: cfg.displayLabel,
  });
}

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(request);
    const rate = checkRateLimit(`llm:${ip}`, LLM_RATE_LIMIT);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Zu viele Anfragen in kurzer Zeit. Bitte warte einige Minuten, bevor du den Tutor erneut fragst.",
        },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Ungültiges JSON-Format in der Tutor-Anfrage." },
        { status: 400 }
      );
    }
    const parsed = TutorRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Ungültige Tutor-Anfrage." },
        { status: 400 }
      );
    }

    const session = parsed.data.session as unknown as TutorSessionState;
    const task = parsed.data.task as unknown as PracticeTask;
    const chunks = parsed.data.chunks as unknown as ScriptChunk[];
    const studentMessage = parsed.data.studentMessage;
    const requestNextHint = parsed.data.requestNextHint;
    const locale = parsed.data.locale;

    // 1. Deterministic domain check OUTSIDE the LLM before state transition
    let diagnostic: QuantitativeDiagnostic | undefined;
    let deterministicCorrect = false;
    let transferCheckCorrect = false;

    if (session.requiresTransferCheck && !session.transferCheckPassed) {
      if (task.transferControlTask.quantitativeCheck) {
        diagnostic = validateQuantitativeAttempt(
          studentMessage,
          task.transferControlTask.quantitativeCheck,
          locale
        );
        transferCheckCorrect = diagnostic.isCorrect;
      } else if (task.transferControlTask.expectedKeywords?.length) {
        const kwCheck = evaluateKeywordChecklist(studentMessage, [
          {
            id: "transfer",
            criterion: "Transfer-Kernbegriffe",
            expectedKeywords: task.transferControlTask.expectedKeywords,
          },
        ]);
        transferCheckCorrect = kwCheck.passed;
      }
    } else if (task.profile === "quantitative" && task.quantitativeCheck) {
      diagnostic = validateQuantitativeAttempt(
        studentMessage,
        task.quantitativeCheck,
        locale
      );
      deterministicCorrect = diagnostic.isCorrect;
    }

    // 2. Deterministic Bounded-Tutor State Machine
    const transition = advanceTutorState({
      session,
      studentMessage,
      requestNextHint,
      deterministicCorrect,
      transferCheckAttempt:
        session.requiresTransferCheck && !session.transferCheckPassed,
      transferCheckCorrect,
      locale,
    });

    // 3. Deterministic Level 0 Attempt-Gate block (zero LLM call!)
    if (transition.gateBlocked) {
      const anchorChunk = chunks.find((c) => c.id === task.passageId) ?? chunks[0];
      return NextResponse.json({
        nextSession: transition.nextSession,
        eligibleForBktUpdate: false,
        transitionReason: transition.transitionReason,
        reply: {
          feedback:
            transition.gateMessage ??
            "Bitte gib zuerst einen eigenen Denkansatz ein.",
          guidingQuestion:
            locale === "en"
              ? "Which term or relationship from the cited passage could be your first step?"
              : "Welcher Begriff oder welche Beziehung aus dem markierten Abschnitt könnte dein erster Schritt sein?",
          citations: anchorChunk
            ? [
                {
                  passageId: anchorChunk.id,
                  label: anchorChunk.sectionLabel,
                  quoteSnippet: anchorChunk.heading,
                },
              ]
            : [],
          abstained: false,
          leakFiltered: false,
          sycophancyFiltered: false,
          mode: "deterministic-gate" as const,
          deterministicDiagnostic: diagnostic?.summaryDe,
        },
      });
    }

    // 4. Deterministic Transfer-Check completion after Level 4
    if (transition.transitionReason === "TRANSFER_CHECK_PASSED") {
      const anchorChunk = chunks.find((c) => c.id === task.passageId) ?? chunks[0];
      return NextResponse.json({
        nextSession: transition.nextSession,
        eligibleForBktUpdate: false, // Assisted via Level 4 -> NEVER updates BKT
        transitionReason: transition.transitionReason,
        reply: {
          feedback:
            locale === "en"
              ? "Transfer control task solved accurately. Because the Level 4 solution bridge was used earlier, P(known) in the BKT model remains unchanged — only an unassisted first attempt in the No-AI Exam Check updates mastery."
              : "Transfer-Kontrollaufgabe korrekt gelöst. Da zuvor die Lösungsbrücke (Stufe 4) genutzt wurde, bleibt P(known) im BKT-Modell unverändert — erst ein unassistierter Erstversuch im Prüfungs-Check erhöht deinen Beherrschungsgrad.",
          guidingQuestion:
            locale === "en"
              ? "Ready to verify this concept independently in the No-AI Exam Check later?"
              : "Bereit, das Konzept später ohne Hilfe im Prüfungs-Check (No-AI) abzusichern?",
          citations: anchorChunk
            ? [
                {
                  passageId: anchorChunk.id,
                  label: anchorChunk.sectionLabel,
                  quoteSnippet: anchorChunk.heading,
                },
              ]
            : [],
          abstained: false,
          leakFiltered: false,
          sycophancyFiltered: false,
          mode: "deterministic-gate" as const,
          deterministicDiagnostic: diagnostic?.summaryDe,
        },
      });
    }

    // 5. Build leak-isolated prompt context (strips modelSolution on Levels 0–2)
    const safeContext = buildSafeTutorPromptContext({
      hintLevel: transition.targetHintLevel,
      task,
      chunks,
    });

    // 6. Generate reply (Gemini API or deterministic demo fallback on rate-limit/no-key)
    let { payload, mode } = await generateTutorReply({
      safeContext,
      task,
      chunks,
      studentMessage,
      solved: transition.nextSession.solved,
      diagnostic,
      forceDemoFallback: rate.downgradeToDemo,
      locale,
    });

    // 7. Enforce strict Citation Contract (empty citations -> Abstention)
    let contracted = enforceTutorCitationContract(payload, chunks, locale);

    // 8. Post-LLM Deterministic Answer-Leak & Anti-Sycophancy Filter
    let sanitized = inspectAndSanitizeTutorOutput({
      hintLevel: transition.targetHintLevel,
      task,
      solved: transition.nextSession.solved,
      feedback: contracted.feedback,
      guidingQuestion: contracted.guidingQuestion,
      nextStepHint: contracted.nextStepHint,
    });

    let leakFiltered = false;

    if (sanitized.blocked) {
      leakFiltered = true;
      // Retry once with explicit strict warning if the LLM leaked
      if (mode !== "demo-fallback") {
        const retry = await generateTutorReply({
          safeContext,
          task,
          chunks,
          studentMessage,
          solved: transition.nextSession.solved,
          diagnostic,
          strictRetryReason: `ANSWER_LEAK (${sanitized.matchedLeakToken ?? "value"})`,
          locale,
        });
        mode = retry.mode;
        contracted = enforceTutorCitationContract(retry.payload, chunks, locale);
        sanitized = inspectAndSanitizeTutorOutput({
          hintLevel: transition.targetHintLevel,
          task,
          solved: transition.nextSession.solved,
          feedback: contracted.feedback,
          guidingQuestion: contracted.guidingQuestion,
          nextStepHint: contracted.nextStepHint,
        });
      }

      // If still blocked, substitute deterministic leak-free nudge
      if (sanitized.blocked) {
        const anchorChunk =
          chunks.find((c) => c.id === task.passageId) ?? chunks[0];
        sanitized = {
          blocked: false,
          sycophancyStripped: sanitized.sycophancyStripped,
          sanitizedFeedback: `${diagnostic ? `${diagnostic.summaryDe} ` : ""}${task.conceptualHint}`,
          sanitizedGuidingQuestion: `Welcher Zwischenschritt folgt aus ${anchorChunk?.sectionLabel ?? "dem zitierten Abschnitt"}?`,
          sanitizedNextStepHint:
            transition.targetHintLevel >= 2 ? task.methodHint : undefined,
        };
      }
    }

    return NextResponse.json({
      nextSession: transition.nextSession,
      eligibleForBktUpdate: transition.eligibleForBktUpdate,
      bktCorrect: transition.bktCorrect,
      transitionReason: transition.transitionReason,
      reply: {
        feedback: sanitized.sanitizedFeedback,
        guidingQuestion: sanitized.sanitizedGuidingQuestion,
        nextStepHint: sanitized.sanitizedNextStepHint,
        citations: contracted.citations,
        abstained: contracted.abstained,
        leakFiltered,
        sycophancyFiltered: sanitized.sycophancyStripped,
        mode,
        deterministicDiagnostic: diagnostic?.summaryDe,
      },
    });
  } catch (err) {
    safeLogError("/api/tutor", err);
    return NextResponse.json(
      { error: "Interner Fehler im Tutor-Handler." },
      { status: 500 }
    );
  }
}
