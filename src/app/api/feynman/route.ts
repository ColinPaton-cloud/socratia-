import { NextResponse } from "next/server";
import { z } from "zod";
import {
  enforceArgumentativeCitationContract,
  enforceFeynmanCitationContract,
} from "@/lib/citationContract";
import { evaluateArgumentativePrecheck } from "@/lib/domainValidators";
import {
  generateArgumentativeRubricEvaluation,
  generateFeynmanEvaluation,
} from "@/lib/geminiClient";
import { stripSycophancy } from "@/lib/leakFilter";
import { ScriptChunkApiSchema } from "@/lib/apiSchemas";
import {
  checkRateLimit,
  extractClientIp,
  LLM_RATE_LIMIT,
} from "@/lib/rateLimit";
import { safeLogError } from "@/lib/sanitize";
import type { ScriptChunk } from "@/types/learning";

export const maxDuration = 30;

const FeynmanRequestSchema = z.object({
  mode: z.enum(["feynman", "argumentative"]),
  conceptTitle: z.string().min(1).max(200),
  taskPrompt: z.string().max(2000).optional(),
  submission: z.string().min(1).max(4000),
  preferredPassageId: z.string().max(120).optional(),
  chunks: z.array(ScriptChunkApiSchema).max(60),
  locale: z.enum(["en", "de"]).optional().default("de"),
});

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(request);
    const rate = checkRateLimit(`llm:${ip}`, LLM_RATE_LIMIT);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Zu viele Auswertungen in kurzer Zeit. Bitte warte kurz und versuche es erneut.",
        },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Ungültiges JSON-Format in der Anfrage." },
        { status: 400 }
      );
    }
    const parsed = FeynmanRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Bitte gib eine vollständige Erklärung oder Argumentation ein." },
        { status: 400 }
      );
    }

    const {
      mode,
      conceptTitle,
      taskPrompt,
      submission,
      preferredPassageId,
      chunks: rawChunks,
      locale,
    } = parsed.data;
    const chunks = rawChunks as ScriptChunk[];

    if (mode === "argumentative") {
      const precheck = evaluateArgumentativePrecheck(
        submission,
        taskPrompt ?? conceptTitle
      );
      if (!precheck.isSubstantive) {
        return NextResponse.json(
          { error: precheck.reason ?? "Zu kurze Argumentation." },
          { status: 422 }
        );
      }

      const { payload, mode: llmMode } =
        await generateArgumentativeRubricEvaluation({
          taskPrompt: taskPrompt ?? conceptTitle,
          submission,
          chunks,
          preferredPassageId,
          forceDemoFallback: rate.downgradeToDemo,
          locale,
        });

      const contracted = enforceArgumentativeCitationContract(
        payload,
        chunks,
        locale
      );

      return NextResponse.json({
        mode: llmMode,
        result: {
          ...contracted,
          praeziseRueckfrage: stripSycophancy(contracted.praeziseRueckfrage)
            .cleaned,
          mode: llmMode,
        },
      });
    }

    // Feynman explanation mode
    if (submission.trim().length < 20) {
      return NextResponse.json(
        {
          error:
            locale === "en"
              ? "Please explain the concept in at least one or two sentences so misconceptions and missing causal links can be audited."
              : "Bitte erkläre das Konzept in mindestens ein bis zwei eigenen Sätzen, damit Denkfehler und fehlende Kausalglieder präzise geprüft werden können.",
        },
        { status: 422 }
      );
    }

    const { payload, mode: llmMode } = await generateFeynmanEvaluation({
      conceptTitle,
      explanation: submission,
      chunks,
      preferredPassageId,
      forceDemoFallback: rate.downgradeToDemo,
      locale,
    });

    const contracted = enforceFeynmanCitationContract(payload, chunks, locale);

    return NextResponse.json({
      mode: llmMode,
      result: {
        ...contracted,
        korrektErfasst: contracted.korrektErfasst.map(
          (item) => stripSycophancy(item).cleaned
        ),
        praeziseRueckfrage: stripSycophancy(contracted.praeziseRueckfrage)
          .cleaned,
        mode: llmMode,
      },
    });
  } catch (err) {
    safeLogError("/api/feynman", err);
    return NextResponse.json(
      { error: "Auswertung konnte nicht abgeschlossen werden." },
      { status: 500 }
    );
  }
}
