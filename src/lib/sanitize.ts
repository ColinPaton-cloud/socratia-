import katex from "katex";

/**
 * Security & Sanitization Primitives for Socratia (AGENTS.md §4):
 * - Untrusted AI responses and uploaded PDFs are NEVER trusted as raw HTML.
 * - KaTeX runs strictly with `trust: false`, dangerous HTML/URL macros stripped,
 *   and an HTML-escaped fallback on parse error.
 * - URLs are restricted to an explicit allowlist (`http:`, `https:`, `mailto:`).
 * - Server logs scrub error objects to avoid leaking prompts, notes, or API keys.
 */

const ALLOWED_URL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

const MAX_LATEX_LENGTH = 2000;

/**
 * Dangerous KaTeX / TeX macros that can emit HTML attributes, links, or perform macro abuse.
 */
const BLOCKED_LATEX_MACROS_RX =
  /\\(?:htmlData|htmlClass|htmlId|htmlStyle|href|url|includegraphics|include|input|write18|openin|openout|catcode|def|edef|gdef|xdef)\b/gi;

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Validates any external URL against a strict protocol allowlist (`http:`, `https:`, `mailto:`).
 * Blocks `javascript:`, `data:`, `vbscript:`, control characters, and malformed URLs.
 */
export function sanitizeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_URL_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Strips dangerous TeX/HTML macros and raw HTML tags from untrusted LaTeX input
 * before passing it into KaTeX.
 */
export function sanitizeLatexInput(rawTex: string): string {
  const bounded = rawTex.trim().slice(0, MAX_LATEX_LENGTH);
  return bounded
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/\b(?:javascript|vbscript)\s*:/gi, "")
    .replace(/data\s*:\s*text\/html/gi, "")
    .replace(BLOCKED_LATEX_MACROS_RX, "\\text{[blocked]}");
}

/**
 * Safely renders LaTeX to HTML via KaTeX with `trust: false`, bounded expansion,
 * macro stripping, and an HTML-escaped fallback on any error.
 */
export function renderSafeKatexHtml(tex: string, displayMode: boolean): string {
  const cleaned = sanitizeLatexInput(tex);
  try {
    return katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      maxExpand: 500,
      maxSize: 10,
    });
  } catch {
    return escapeHtml(cleaned);
  }
}

/**
 * Wraps untrusted user or PDF content in explicit XML-style delimiters to separate
 * data from system instructions (prompt-injection defense) and prevents closing-tag breakouts.
 */
export function wrapUntrustedPromptData(tag: string, rawText: string): string {
  const safeTag = tag.replace(/[^a-z0-9_-]/gi, "_");
  const escaped = rawText.replace(
    new RegExp(`</?${safeTag}\\b`, "gi"),
    (m) => m.replace("<", "&lt;")
  );
  return `<${safeTag}>\n${escaped}\n</${safeTag}>`;
}

/**
 * PII- and secret-safe server error logger.
 * Extracts only error name, optional HTTP status, and a scrubbed short message —
 * never logs raw student prompts, uploaded PDF text, or API credentials.
 */
export function safeLogError(scope: string, err: unknown): void {
  const name =
    err instanceof Error
      ? err.name
      : typeof err === "object" && err && "name" in err
        ? String((err as { name: unknown }).name)
        : "UnknownError";
  const status =
    typeof err === "object" && err && "status" in err
      ? Number((err as { status: unknown }).status)
      : undefined;
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : "Unexpected failure";

  // Scrub potential API keys / bearer tokens / JWTs
  const scrubbed = rawMessage
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_KEY]")
    .replace(/sk-[A-Za-z0-9_-]{16,}/g, "[REDACTED_KEY]")
    .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "[REDACTED_JWT]")
    .slice(0, 180);

  const statusPart = Number.isFinite(status) ? ` status=${status}` : "";
  console.error(`[${scope}] ${name}${statusPart}: ${scrubbed}`);
}
