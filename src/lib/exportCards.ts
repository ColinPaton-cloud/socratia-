import type { Course, Locale, RecallCard } from "@/types/learning";

/**
 * Client-safe exporters for Anki (.csv / UTF-8 with BOM + tags) and Markdown Study Handouts.
 */

function escapeCsvField(value: string): string {
  const cleaned = value.replace(/\r?\n/g, "<br>").replace(/"/g, '""');
  return `"${cleaned}"`;
}

export function buildAnkiCsv(cards: RecallCard[]): string {
  // Anki-compatible UTF-8 CSV with separator header and tags column
  const lines: string[] = [
    "#separator:comma",
    "#html:true",
    "#columns:Front,Back,Tags",
  ];

  for (const card of cards) {
    const front = card.sourceQuote
      ? `${card.front}<br><br><i>"${card.sourceQuote}"</i>`
      : card.front;
    const back = `${card.back}<br><br><small>${card.sectionLabel} · ${card.conceptTitle}</small>`;
    const tag = `socratia ${card.courseId} ${card.conceptTitle
      .toLowerCase()
      .replace(/[^a-z0-9äöüß]+/gi, "_")}`;

    lines.push(
      [escapeCsvField(front), escapeCsvField(back), escapeCsvField(tag)].join(
        ","
      )
    );
  }

  return `\uFEFF${lines.join("\n")}`;
}

export function buildCourseMarkdownHandout(
  course: Course,
  cards: RecallCard[],
  locale: Locale = "en"
): string {
  const isEn = locale === "en";
  const courseCards = cards.filter((c) => c.courseId === course.id);

  const out: string[] = [
    `# ${course.title}`,
    `> ${course.subtitle} · ${course.semester}`,
    "",
    `## ${isEn ? "Structured Script Passages" : "Strukturierte Skript-Passagen"}`,
    "",
  ];

  for (const chunk of course.chunks) {
    out.push(`### ${chunk.heading} (${chunk.sectionLabel})`);
    out.push("");
    out.push(chunk.content);
    out.push("");
    if (chunk.inlineRecall) {
      out.push(
        `**${isEn ? "Self-Test" : "Selbsttest"}:** ${chunk.inlineRecall.question}`
      );
      out.push(
        `*${isEn ? "Reference" : "Musterantwort"}:* ${chunk.inlineRecall.answer}`
      );
      out.push("");
    }
  }

  if (courseCards.length > 0) {
    out.push(
      `## ${isEn ? "Anchored FSRS Recall Cards" : "Verankerte FSRS-Abrufkarten"} (${courseCards.length})`
    );
    out.push("");
    for (const c of courseCards) {
      out.push(`- **Q (${c.sectionLabel}):** ${c.front}`);
      out.push(`  - **A:** ${c.back}`);
    }
  }

  return out.join("\n");
}

export function triggerTextDownload(
  content: string,
  fileName: string,
  mimeType: string
): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
