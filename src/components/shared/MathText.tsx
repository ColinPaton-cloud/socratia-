"use client";

import React, { useMemo } from "react";
import katex from "katex";

interface MathTextProps {
  text: string;
  className?: string;
}

type Segment =
  | { type: "display-math"; content: string }
  | { type: "inline-math"; content: string }
  | { type: "text"; content: string };

function renderKatexHtml(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return tex;
  }
}

function tokenizeInline(paragraph: string): Segment[] {
  const segments: Segment[] = [];
  const regex = /(\$\$[\s\S]+?\$\$|\$(?!\s)[^$\n]+?(?<!\s)\$)/g;
  let lastIdx = 0;

  for (const match of paragraph.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIdx) {
      segments.push({ type: "text", content: paragraph.slice(lastIdx, idx) });
    }
    const token = match[0];
    if (token.startsWith("$$") && token.endsWith("$$")) {
      segments.push({
        type: "display-math",
        content: token.slice(2, -2),
      });
    } else {
      segments.push({
        type: "inline-math",
        content: token.slice(1, -1),
      });
    }
    lastIdx = idx + token.length;
  }

  if (lastIdx < paragraph.length) {
    segments.push({ type: "text", content: paragraph.slice(lastIdx) });
  }

  return segments;
}

function renderFormattedText(raw: string): React.ReactNode[] {
  // Lightweight safe formatting for **bold** and *italic* without raw HTML injection
  const parts = raw.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Renders lecture prose with clean KaTeX inline ($...$) and block ($$...$$) formulas
 * plus lightweight bold/italic emphasis.
 */
export function MathText({ text, className = "" }: MathTextProps) {
  const blocks = useMemo(() => {
    return text
      .replace(/\r\n/g, "\n")
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [text]);

  return (
    <div className={className}>
      {blocks.map((block, bIdx) => {
        const trimmed = block.trim();
        if (trimmed.startsWith("$$") && trimmed.endsWith("$$")) {
          const html = renderKatexHtml(trimmed.slice(2, -2), true);
          return (
            <div
              key={bIdx}
              className="my-4"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        const segments = tokenizeInline(block);
        return (
          <p key={bIdx} className={bIdx > 0 ? "mt-4" : ""}>
            {segments.map((seg, sIdx) => {
              if (seg.type === "display-math") {
                return (
                  <span
                    key={sIdx}
                    className="block my-3"
                    dangerouslySetInnerHTML={{
                      __html: renderKatexHtml(seg.content, true),
                    }}
                  />
                );
              }
              if (seg.type === "inline-math") {
                return (
                  <span
                    key={sIdx}
                    className="inline-block align-baseline mx-0.5"
                    dangerouslySetInnerHTML={{
                      __html: renderKatexHtml(seg.content, false),
                    }}
                  />
                );
              }
              return (
                <React.Fragment key={sIdx}>
                  {renderFormattedText(seg.content)}
                </React.Fragment>
              );
            })}
          </p>
        );
      })}
    </div>
  );
}
