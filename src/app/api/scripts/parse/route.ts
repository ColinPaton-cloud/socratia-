import { NextResponse } from "next/server";
import {
  buildCourseFromRawScript,
  type RawSourceFile,
} from "@/lib/scriptParser";
import { enrichUploadedCourseWithGemini } from "@/lib/scriptEnricher";
import {
  checkRateLimit,
  extractClientIp,
  UPLOAD_RATE_LIMIT,
} from "@/lib/rateLimit";
import { safeLogError } from "@/lib/sanitize";
import {
  MAX_FILES_PER_UPLOAD,
  MAX_TOTAL_UPLOAD_BYTES,
  validateRawScriptText,
  validateUploadedFile,
} from "@/lib/uploadValidation";
import type { CourseProfile, Locale } from "@/types/learning";

export const maxDuration = 30;

async function extractFilePagesFromBytes(
  file: File,
  bytes: Uint8Array
): Promise<Array<{ pageNumber: number; text: string }>> {
  const filename = file.name.toLowerCase();
  if (filename.endsWith(".pdf")) {
    const { extractText } = await import("unpdf");
    const extracted = await extractText(bytes, { mergePages: false });
    const pageTexts = Array.isArray(extracted.text)
      ? extracted.text
      : [String(extracted.text ?? "")];
    return pageTexts.map((txt, idx) => ({
      pageNumber: idx + 1,
      text: txt,
    }));
  }

  const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  return [{ pageNumber: 1, text }];
}

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(request);
    const rate = checkRateLimit(`upload:${ip}`, UPLOAD_RATE_LIMIT);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Zu viele Uploads in kurzer Zeit. Bitte warte einige Minuten und versuche es erneut.",
        },
        { status: 429 }
      );
    }

    const formData = await request.formData();

    const localeRaw = String(formData.get("locale") ?? "de");
    const locale: Locale = localeRaw === "en" ? "en" : "de";

    // Support both multi-file "files" and legacy single "file" field
    const multiEntries = formData.getAll("files");
    const singleEntry = formData.get("file");
    const uploadedFiles: File[] = [];

    for (const entry of multiEntries) {
      if (entry instanceof File && entry.size > 0) {
        uploadedFiles.push(entry);
      }
    }
    if (
      uploadedFiles.length === 0 &&
      singleEntry instanceof File &&
      singleEntry.size > 0
    ) {
      uploadedFiles.push(singleEntry);
    }

    if (uploadedFiles.length > MAX_FILES_PER_UPLOAD) {
      return NextResponse.json(
        {
          error: `Maximal ${MAX_FILES_PER_UPLOAD} Dateien pro Upload-Vorgang erlaubt. Weitere Dateien lassen sich danach anhängen.`,
        },
        { status: 413 }
      );
    }

    let totalBytes = 0;
    for (const f of uploadedFiles) {
      totalBytes += f.size;
    }
    if (totalBytes > MAX_TOTAL_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          error:
            "Die Gesamtgröße dieses Uploads überschreitet 20 MB. Lade größere Skripte bitte in zwei Schritten hoch.",
        },
        { status: 413 }
      );
    }

    const rawText = formData.get("rawText");
    if (typeof rawText === "string" && rawText.length > 0) {
      const textCheck = validateRawScriptText(rawText, locale);
      if (!textCheck.valid) {
        return NextResponse.json(
          { error: textCheck.error },
          { status: textCheck.status ?? 413 }
        );
      }
    }

    const titleInput = String(formData.get("title") ?? "").trim().slice(0, 140);
    const subtitleInput = String(formData.get("subtitle") ?? "")
      .trim()
      .slice(0, 200);
    const profileRaw = String(formData.get("profile") ?? "quantitative");
    const profile: CourseProfile =
      profileRaw === "argumentative" ? "argumentative" : "quantitative";
    const enableAi = String(formData.get("enableAi") ?? "true") !== "false";

    const parsedFiles: RawSourceFile[] = [];
    let inferredTitle = titleInput;

    for (const file of uploadedFiles) {
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      // Deterministic format, size, and %PDF- Magic-Byte validation
      const fileCheck = validateUploadedFile({
        name: file.name,
        size: file.size,
        bytes,
        locale,
      });
      if (!fileCheck.valid) {
        return NextResponse.json(
          { error: fileCheck.error },
          { status: fileCheck.status ?? 422 }
        );
      }

      if (!inferredTitle) {
        inferredTitle = file.name.replace(/\.(pdf|md|markdown|txt)$/i, "");
      }

      try {
        const pages = await extractFilePagesFromBytes(file, bytes);
        parsedFiles.push({
          fileName: file.name,
          pages,
        });
      } catch (parseErr) {
        safeLogError("/api/scripts/parse:extract", parseErr);
        return NextResponse.json(
          {
            error:
              locale === "en"
                ? `Could not read "${file.name}" (the PDF may be corrupted or password-protected).`
                : `Die Datei „${file.name}“ konnte nicht gelesen werden (möglicherweise beschädigt oder passwortgeschützt).`,
          },
          { status: 422 }
        );
      }
    }

    if (typeof rawText === "string" && rawText.trim().length > 0) {
      parsedFiles.push({
        fileName: "Direkteingabe.md",
        pages: [{ pageNumber: 1, text: rawText }],
      });
      if (!inferredTitle) inferredTitle = "Eigenes Vorlesungsskript";
    }

    if (parsedFiles.length === 0) {
      return NextResponse.json(
        {
          error:
            "Bitte wähle mindestens eine Markdown-, Text- oder PDF-Datei aus.",
        },
        { status: 400 }
      );
    }

    const totalPages = parsedFiles.reduce((sum, f) => sum + f.pages.length, 0);
    const totalLength = parsedFiles.reduce(
      (sum, f) =>
        sum + f.pages.reduce((pSum, p) => pSum + p.text.trim().length, 0),
      0
    );

    if (totalLength < 20) {
      return NextResponse.json(
        {
          error:
            "Aus den hochgeladenen Dateien konnte kein verwertbarer Text extrahiert werden (z. B. reines Scan-PDF ohne Textebene).",
        },
        { status: 422 }
      );
    }

    const baseCourse = buildCourseFromRawScript({
      title: inferredTitle || "Hochgeladenes Thema",
      subtitle: subtitleInput || undefined,
      profile,
      files: parsedFiles,
    });

    const enriched = await enrichUploadedCourseWithGemini({
      course: baseCourse,
      locale,
      forceSkip: !enableAi || rate.downgradeToDemo,
    });

    return NextResponse.json({
      course: enriched.course,
      starterCards: enriched.starterCards,
      aiEnriched: enriched.aiEnriched,
      extractedFiles: parsedFiles.length,
      extractedPages: totalPages,
      chunkCount: enriched.course.chunks.length,
    });
  } catch (err) {
    safeLogError("/api/scripts/parse", err);
    return NextResponse.json(
      { error: "Skript(e) konnten nicht verarbeitet werden." },
      { status: 500 }
    );
  }
}
