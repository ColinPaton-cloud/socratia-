import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkRateLimit,
  extractClientIp,
  LLM_RATE_LIMIT,
} from "@/lib/rateLimit";
import { generateStarterGuideCourse } from "@/lib/starterGuideGenerator";

export const maxDuration = 30;

const GenerateRequestSchema = z.object({
  topic: z.string().min(2).max(200),
  contextSummary: z.string().max(1200).optional().default(""),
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
            "Zu viele Generierungen in kurzer Zeit. Bitte warte kurz und versuche es erneut.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = GenerateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Bitte gib ein gültiges Thema an." },
        { status: 400 }
      );
    }

    const result = await generateStarterGuideCourse({
      topic: parsed.data.topic,
      contextSummary: parsed.data.contextSummary,
      locale: parsed.data.locale,
      forceFallback: rate.downgradeToDemo,
    });

    return NextResponse.json({
      course: result.course,
      starterCards: result.starterCards,
      mode: result.mode,
    });
  } catch (err) {
    console.error("[/api/scripts/generate] error:", err);
    return NextResponse.json(
      { error: "Starter-Leitfaden konnte nicht erstellt werden." },
      { status: 500 }
    );
  }
}
