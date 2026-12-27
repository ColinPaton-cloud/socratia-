import type {
  ConceptDefinition,
  Course,
  CourseProfile,
  ExamQuestion,
  PracticeTask,
  ScriptChunk,
  StructureView,
} from "@/types/learning";

/**
 * Deterministic Script Parser & Chunker for Markdown, Plain Text, and extracted PDF pages.
 * Supports single or multiple source files per topic/course AND merging new files into
 * an existing course while preserving LaTeX ($...$, $$...$$), Passage-IDs, and source labels.
 */

export interface RawSourceFile {
  fileName: string;
  pages: Array<{ pageNumber: number; text: string }>;
}

export interface RawUploadedScript {
  title: string;
  subtitle?: string;
  profile: CourseProfile;
  files?: RawSourceFile[];
  /** Legacy single-source fallback */
  pages?: Array<{ pageNumber: number; text: string }>;
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[äöüß]/g, (ch) =>
        ({ ä: "ae", ö: "oe", ü: "ue", ß: "ss" }[ch] ?? ch)
      )
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 28) || "skript"
  );
}

function formatShortFileName(fileName: string): string {
  const trimmed = fileName.trim();
  if (trimmed.length <= 24) return trimmed;
  const dot = trimmed.lastIndexOf(".");
  if (dot > 0 && trimmed.length - dot <= 6) {
    const ext = trimmed.slice(dot);
    return `${trimmed.slice(0, 20 - ext.length)}…${ext}`;
  }
  return `${trimmed.slice(0, 22)}…`;
}

function extractKeyTerms(text: string): string[] {
  const terms = new Set<string>();

  for (const match of text.matchAll(/\*\*([^*]{3,42})\*\*/g)) {
    terms.add(match[1].trim());
  }

  if (terms.size < 3) {
    const words =
      text.match(/(?<![\p{L}])[\p{Lu}][\p{Ll}]{5,28}(?![\p{L}])/gu) ?? [];
    for (const w of words) {
      if (
        ![
          "Dieser",
          "Diese",
          "Dieses",
          "Dabei",
          "Daher",
          "Jedoch",
          "Beispiel",
        ].includes(w)
      ) {
        terms.add(w);
      }
      if (terms.size >= 5) break;
    }
  }

  return Array.from(terms).slice(0, 5);
}

function inferStructureView(
  heading: string,
  content: string
): StructureView | undefined {
  const sentences = content
    .replace(/\$\$[\s\S]*?\$\$/g, "")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25);

  if (
    /\b(versus|vs\.|hingegen|im gegensatz|unterschied|vergleich|während)\b/i.test(
      content
    ) &&
    sentences.length >= 2
  ) {
    return {
      kind: "comparison_matrix",
      title: `Vergleichsstruktur: ${heading}`,
      summary:
        "Gegenüberstellung der zentralen Unterscheidungsmerkmale dieses Abschnitts.",
      leftHeader: "Ausprägung A",
      rightHeader: "Ausprägung B",
      rows: [
        {
          criterion: "Kernaussage",
          leftValue: sentences[0].slice(0, 110),
          rightValue: (sentences[1] ?? sentences[0]).slice(0, 110),
        },
        {
          criterion: "Wirkung / Konsequenz",
          leftValue: (sentences[2] ?? "Siehe Textpassage links").slice(0, 110),
          rightValue: (
            sentences[3] ?? "Kontrastbedingung im Abschnitt prüfen"
          ).slice(0, 110),
        },
      ],
    };
  }

  if (sentences.length >= 2) {
    const nodes = sentences.slice(0, 3).map((s, idx) => ({
      id: `node-${idx + 1}`,
      title:
        idx === 0
          ? "Ausgangsbedingung"
          : idx === 1
            ? "Mechanismus"
            : "Folge / Ergebnis",
      detail: s.slice(0, 130),
      relationToNext:
        idx < Math.min(2, sentences.length - 1) ? "führt zu" : undefined,
    }));

    return {
      kind: "causal_chain",
      title: `Kausalstruktur: ${heading}`,
      summary:
        "Verdichtete Wirkungskette aus dem Sinnabschnitt (Mayers Wissensstruktur).",
      nodes,
    };
  }

  return undefined;
}

export function buildCourseFromRawScript(raw: RawUploadedScript): Course {
  const now = new Date().toISOString();
  const uniqueSuffix = `${Date.now().toString(36).slice(-4)}${Math.random()
    .toString(36)
    .slice(2, 4)}`;
  const baseSlug = `${slugify(raw.title)}-${uniqueSuffix}`;

  const sourceFilesList: RawSourceFile[] =
    raw.files && raw.files.length > 0
      ? raw.files
      : raw.pages
        ? [{ fileName: `${raw.title}.md`, pages: raw.pages }]
        : [];

  const includeFileNameInLabel =
    sourceFilesList.length > 1 ||
    (sourceFilesList.length === 1 &&
      Boolean(sourceFilesList[0].fileName) &&
      sourceFilesList[0].fileName !== "Direkteingabe.md");

  const chunks: ScriptChunk[] = [];
  const concepts: ConceptDefinition[] = [];

  let order = 1;
  const maxChunksPerImport = 48;

  for (const file of sourceFilesList) {
    const shortName = formatShortFileName(file.fileName);

    for (const page of file.pages) {
      const normalizedText = page.text.replace(/\r\n/g, "\n").trim();
      if (!normalizedText) continue;

      const rawSections = normalizedText
        .split(/\n(?=#{1,3}\s+)/)
        .flatMap((sec) => {
          if (sec.length <= 1300) return [sec];
          const paras = sec.split(/\n{2,}/);
          const grouped: string[] = [];
          let buffer = "";
          for (const p of paras) {
            if (buffer.length + p.length > 950 && buffer.length > 200) {
              grouped.push(buffer.trim());
              buffer = p;
            } else {
              buffer = buffer ? `${buffer}\n\n${p}` : p;
            }
          }
          if (buffer.trim()) grouped.push(buffer.trim());
          return grouped;
        })
        .map((s) => s.trim())
        .filter((s) => s.length >= 25);

      for (const section of rawSections) {
        const lines = section.split("\n");
        let heading = `Abschnitt ${order}`;
        let body = section;

        const headingMatch = lines[0].match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
          heading = headingMatch[1].trim();
          body = lines.slice(1).join("\n").trim() || heading;
        } else if (
          lines[0].length < 72 &&
          lines.length > 1 &&
          !lines[0].endsWith(".")
        ) {
          heading = lines[0].trim();
          body = lines.slice(1).join("\n").trim();
        }

        const passageId = `${baseSlug}-p${order}`;
        const conceptId = `${baseSlug}-c${order}`;
        const keyTerms = extractKeyTerms(body);
        const firstSentence =
          body
            .replace(/\$\$[\s\S]*?\$\$/g, "")
            .split(/(?<=[.!?])\s+/)[0]
            ?.trim() ?? body.slice(0, 140);

        const sectionLabel = includeFileNameInLabel
          ? `${shortName} · S. ${page.pageNumber}`
          : `Abschnitt ${order} · S. ${page.pageNumber}`;

        chunks.push({
          id: passageId,
          order,
          pageNumber: page.pageNumber,
          sourceFileName: file.fileName,
          sectionLabel,
          heading,
          conceptId,
          conceptTitle: heading,
          content: body,
          keyTerms,
          structureView: inferStructureView(heading, body),
          inlineRecall: {
            id: `${passageId}-recall`,
            conceptId,
            question: `Was ist der zentrale Mechanismus bzw. die Kernaussage von „${heading}“?`,
            answer: firstSentence,
          },
        });

        concepts.push({
          id: conceptId,
          courseId: baseSlug,
          title: heading,
          passageId,
          relatedConceptIds: [],
        });

        order += 1;
        if (order > maxChunksPerImport) break;
      }
      if (order > maxChunksPerImport) break;
    }
    if (order > maxChunksPerImport) break;
  }

  if (chunks.length === 0) {
    const passageId = `${baseSlug}-p1`;
    const conceptId = `${baseSlug}-c1`;
    const firstFile = sourceFilesList[0];
    chunks.push({
      id: passageId,
      order: 1,
      pageNumber: 1,
      sourceFileName: firstFile?.fileName,
      sectionLabel: firstFile
        ? `${formatShortFileName(firstFile.fileName)} · S. 1`
        : "Abschnitt 1 · S. 1",
      heading: raw.title,
      conceptId,
      conceptTitle: raw.title,
      content:
        sourceFilesList
          .flatMap((f) => f.pages.map((p) => p.text))
          .join("\n\n")
          .trim() ||
        "Der hochgeladene Text konnte nur teilweise extrahiert werden.",
      keyTerms: [raw.title],
    });
    concepts.push({
      id: conceptId,
      courseId: baseSlug,
      title: raw.title,
      passageId,
      relatedConceptIds: [],
    });
  }

  for (let i = 0; i < concepts.length; i++) {
    concepts[i].relatedConceptIds = concepts
      .filter((_, idx) => idx !== i)
      .slice(0, 3)
      .map((c) => c.id);
  }

  const tasks: PracticeTask[] = chunks.slice(0, 4).map((chunk) => ({
    id: `${chunk.id}-task`,
    courseId: baseSlug,
    conceptId: chunk.conceptId,
    conceptTitle: chunk.conceptTitle,
    passageId: chunk.id,
    profile: raw.profile,
    title: `Anwendung: ${chunk.heading}`,
    prompt:
      raw.profile === "quantitative"
        ? `Erläutere und wende den zentralen Zusammenhang aus „${chunk.heading}“ (${chunk.sectionLabel}) auf ein konkretes Rechen- oder Kausalbeispiel an.`
        : `Formuliere zu „${chunk.heading}“ (${chunk.sectionLabel}) eine strukturierte Stellungnahme mit klarer These, Skript-Beleg und möglichem Gegenargument.`,
    modelSolution: `Kerngedanke gemäß ${chunk.sectionLabel}: ${chunk.inlineRecall?.answer ?? chunk.content.slice(0, 220)}`,
    forbiddenAnswerTokens: chunk.keyTerms.slice(0, 2),
    analogousMiniExample: `Übertrage die Struktur aus ${chunk.sectionLabel} zuerst auf einen vereinfachten 2-Variablen-Fall und prüfe Ursache → Wirkung.`,
    transferControlTask: {
      prompt: `Wende das Prinzip aus „${chunk.heading}“ nun auf eine veränderte Ausgangssituation an: Welche Konsequenz ergibt sich, wenn sich die zentrale Rahmenbedingung umkehrt?`,
      expectedKeywords: chunk.keyTerms.slice(0, 3),
      modelAnswer: `Bei Umkehrung der Rahmenbedingung dreht sich der in ${chunk.sectionLabel} beschriebene Wirkungsmechanismus entsprechend um.`,
    },
    workedExampleSteps: [
      {
        stepNumber: 1,
        title: "Kernbegriffe aus dem Skript isolieren",
        body: `Aus ${chunk.sectionLabel} entnehmen wir die Schlüsselgrößen: ${chunk.keyTerms.join(", ") || chunk.heading}.`,
      },
      {
        stepNumber: 2,
        title: "Wirkungszusammenhang herstellen",
        body: chunk.inlineRecall?.answer ?? chunk.content.slice(0, 200),
        selfExplanationQuestion: `Warum ist dieser Zusammenhang aus ${chunk.sectionLabel} für die nachfolgende Folgerung notwendig?`,
        selfExplanationExpectedKeywords: chunk.keyTerms.slice(0, 2),
        selfExplanationModelAnswer: `Ohne den Mechanismus aus ${chunk.sectionLabel} lässt sich die Folge nicht kausal aus den Annahmen ableiten.`,
      },
    ],
    completionSteps: [
      {
        stepNumber: 1,
        title: "Ausgangsannahme (vorgegeben)",
        prompt: "Grundlage aus dem Vorlesungsskript:",
        prefilled: `Gemäß ${chunk.sectionLabel} betrachten wir ${chunk.heading}.`,
        isBlank: false,
      },
      {
        stepNumber: 2,
        title: "Zwischenschritt selbst ergänzen",
        prompt: `Welche zentrale Bedingung oder Größe (${chunk.keyTerms.slice(0, 2).join(" / ")}) verbindet Ursache und Wirkung?`,
        isBlank: true,
        expectedKeywords: chunk.keyTerms.slice(0, 2),
      },
    ],
    conceptualHint: `Lies ${chunk.sectionLabel} („${chunk.heading}“) gezielt nach der definierten Ursache-Wirkungs-Beziehung.`,
    methodHint: `Zerlege deine Antwort in (1) relevante Definition aus ${chunk.sectionLabel}, (2) Kausalschritt und (3) konkrete Schlussfolgerung.`,
  }));

  const examQuestions: ExamQuestion[] = chunks.slice(0, 4).map((chunk) => ({
    id: `${chunk.id}-exam`,
    courseId: baseSlug,
    conceptId: chunk.conceptId,
    conceptTitle: chunk.conceptTitle,
    passageId: chunk.id,
    profile: raw.profile,
    title: `Transfer-Check: ${chunk.heading}`,
    prompt: `Erkläre ohne Hilfsmittel den Wirkungszusammenhang in „${chunk.heading}“ und begründe, welche Folge eine Veränderung der zentralen Annahme hätte.`,
    rubricChecklist: [
      {
        id: "k1",
        criterion: "Zentrale Fachbegriffe aus dem Abschnitt korrekt verwendet",
        expectedKeywords:
          chunk.keyTerms.length > 0 ? chunk.keyTerms : [chunk.heading],
      },
      {
        id: "k2",
        criterion: "Kausale Begründung / Folge explizit formuliert",
        expectedKeywords: [
          "weil",
          "daher",
          "führt",
          "sinkt",
          "steigt",
          "folge",
          "bedingt",
          "dadurch",
        ],
      },
    ],
    referenceExplanation:
      chunk.inlineRecall?.answer ?? chunk.content.slice(0, 240),
  }));

  const fileNames = sourceFilesList.map((f) => f.fileName);

  return {
    id: baseSlug,
    title: raw.title,
    subtitle:
      raw.subtitle ||
      `${fileNames.length} ${fileNames.length === 1 ? "Datei" : "Dateien"} · ${chunks.length} Sinnabschnitte`,
    semester: "Eigenes Skript",
    profile: raw.profile,
    sourceFiles: fileNames,
    isDemo: false,
    createdAt: now,
    concepts,
    chunks,
    tasks,
    examQuestions,
  };
}

/**
 * Deterministically appends newly uploaded files (chunks, concepts, tasks, examQuestions)
 * into an existing Course/Topic without overwriting or colliding with existing passages.
 */
export function mergeParsedContentIntoCourse(
  existing: Course,
  incoming: Course
): Course {
  const startOrder =
    existing.chunks.reduce((max, c) => Math.max(max, c.order), 0) + 1;

  const reorderedChunks: ScriptChunk[] = incoming.chunks.map((chunk, idx) => ({
    ...chunk,
    order: startOrder + idx,
  }));

  const reboundConcepts: ConceptDefinition[] = incoming.concepts.map((c) => ({
    ...c,
    courseId: existing.id,
  }));

  const mergedConcepts = [...existing.concepts, ...reboundConcepts];

  // Cross-link concepts across all files of this topic for FSRS Interleaving
  const linkedConcepts: ConceptDefinition[] = mergedConcepts.map(
    (concept, idx) => ({
      ...concept,
      relatedConceptIds: mergedConcepts
        .filter((_, otherIdx) => otherIdx !== idx)
        .slice(0, 4)
        .map((c) => c.id),
    })
  );

  const reboundTasks: PracticeTask[] = incoming.tasks.map((t) => ({
    ...t,
    courseId: existing.id,
    profile: existing.profile,
  }));

  const reboundExams: ExamQuestion[] = incoming.examQuestions.map((q) => ({
    ...q,
    courseId: existing.id,
    profile: existing.profile,
  }));

  const mergedSourceFiles = Array.from(
    new Set([...(existing.sourceFiles ?? []), ...(incoming.sourceFiles ?? [])])
  );

  const mergedChunks = [...existing.chunks, ...reorderedChunks];

  return {
    ...existing,
    sourceFiles: mergedSourceFiles,
    subtitle: existing.isDemo
      ? `${existing.subtitle} · +${incoming.sourceFiles?.length ?? 1} Datei(en)`
      : `${mergedSourceFiles.length} ${mergedSourceFiles.length === 1 ? "Datei" : "Dateien"} · ${mergedChunks.length} Sinnabschnitte`,
    concepts: linkedConcepts,
    chunks: mergedChunks,
    tasks: [...existing.tasks, ...reboundTasks],
    examQuestions: [...existing.examQuestions, ...reboundExams],
  };
}
