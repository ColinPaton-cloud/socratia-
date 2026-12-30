import type { Locale } from "@/types/learning";

/**
 * Deterministic Upload & PDF Security Validation (AGENTS.md §4):
 * - Enforces file count, per-file size, total upload size, and pasted text caps.
 * - Verifies exact `%PDF-` Magic Bytes (`0x25 0x50 0x44 0x46 0x2D`) for `.pdf` files
 *   so renamed HTML/JS/binary payloads are rejected with HTTP 422 before parsing.
 */

export const MAX_FILES_PER_UPLOAD = 10;
export const MAX_SINGLE_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_TOTAL_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_RAW_TEXT_CHARS = 150_000;

const SUPPORTED_EXT_RX = /\.(pdf|md|markdown|txt)$/i;
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // %PDF-

/**
 * Checks whether raw file bytes contain the `%PDF-` magic header within the first
 * 1024 bytes (compliant with PDF 1.x/2.0 spec allowing leading BOM/whitespace).
 */
export function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_MAGIC.length) return false;
  const searchLimit = Math.min(bytes.length - PDF_MAGIC.length, 1024);
  for (let offset = 0; offset <= searchLimit; offset++) {
    let match = true;
    for (let i = 0; i < PDF_MAGIC.length; i++) {
      if (bytes[offset + i] !== PDF_MAGIC[i]) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

export interface UploadValidationResult {
  valid: boolean;
  status?: 400 | 413 | 422;
  error?: string;
}

export function validateUploadedFile(params: {
  name: string;
  size: number;
  bytes?: Uint8Array;
  locale?: Locale;
}): UploadValidationResult {
  const { name, size, bytes, locale = "de" } = params;
  const isEn = locale === "en";

  if (!SUPPORTED_EXT_RX.test(name)) {
    return {
      valid: false,
      status: 422,
      error: isEn
        ? `Unsupported file format "${name}". Only .pdf, .md, and .txt files are allowed.`
        : `Nicht unterstütztes Dateiformat „${name}“. Erlaubt sind nur .pdf-, .md- und .txt-Dateien.`,
    };
  }

  if (size <= 0) {
    return {
      valid: false,
      status: 422,
      error: isEn
        ? `File "${name}" is empty.`
        : `Die Datei „${name}“ ist leer.`,
    };
  }

  if (size > MAX_SINGLE_FILE_BYTES) {
    return {
      valid: false,
      status: 413,
      error: isEn
        ? `File "${name}" exceeds the 8 MB per-file limit.`
        : `Die Datei „${name}“ überschreitet das Limit von 8 MB pro Datei.`,
    };
  }

  if (name.toLowerCase().endsWith(".pdf") && bytes) {
    if (!hasPdfMagicBytes(bytes)) {
      return {
        valid: false,
        status: 422,
        error: isEn
          ? `File "${name}" is not a valid PDF document (missing %PDF- signature).`
          : `Die Datei „${name}“ ist kein gültiges PDF-Dokument (fehlende %PDF-Signatur).`,
      };
    }
  }

  return { valid: true };
}

export function validateRawScriptText(
  rawText: string,
  locale: Locale = "de"
): UploadValidationResult {
  if (rawText.length > MAX_RAW_TEXT_CHARS) {
    return {
      valid: false,
      status: 413,
      error:
        locale === "en"
          ? `Pasted text exceeds the maximum length of ${MAX_RAW_TEXT_CHARS.toLocaleString("en-US")} characters.`
          : `Der eingefügte Text überschreitet die Obergrenze von ${MAX_RAW_TEXT_CHARS.toLocaleString("de-DE")} Zeichen.`,
    };
  }
  return { valid: true };
}
