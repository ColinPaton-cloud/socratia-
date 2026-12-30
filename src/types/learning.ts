export type Locale = "en" | "de";

export type NavigationTab = "today" | "courses" | "lab" | "exam";

export type CourseProfile = "quantitative" | "argumentative";

export type HintLevel = 0 | 1 | 2 | 3 | 4;

export type ScaffoldingMode = "worked_example" | "completion" | "transfer";

export interface PassageCitation {
  passageId: string;
  label: string; // e.g. "Abschnitt 2 · S. 4"
  quoteSnippet: string;
}

export interface CausalNode {
  id: string;
  title: string;
  detail: string;
  relationToNext?: string;
}

export interface ComparisonRow {
  criterion: string;
  leftValue: string;
  rightValue: string;
}

export type StructureView =
  | {
      kind: "causal_chain";
      title: string;
      summary: string;
      nodes: CausalNode[];
    }
  | {
      kind: "comparison_matrix";
      title: string;
      summary: string;
      leftHeader: string;
      rightHeader: string;
      rows: ComparisonRow[];
    };

export interface InlineRecallPrompt {
  id: string;
  question: string;
  answer: string;
  conceptId: string;
}

export interface ScriptChunk {
  id: string; // Passage-ID e.g. "mikro-p1"
  order: number;
  pageNumber: number;
  sourceFileName?: string;
  sectionLabel: string; // e.g. "Abschnitt 1 · S. 1" or "VL2.pdf · S. 4"
  heading: string;
  conceptId: string;
  conceptTitle: string;
  content: string; // Markdown with KaTeX $...$ and $$...$$
  keyTerms: string[];
  structureView?: StructureView;
  inlineRecall?: InlineRecallPrompt;
}

export interface QuantitativeCheckSpec {
  expectedValue: number;
  tolerance: number;
  acceptedUnits: string[]; // empty array = dimensionless
  unitRequired: boolean;
  signMatters: boolean;
  intermediateSteps?: {
    id: string;
    label: string;
    expectedValue: number;
    tolerance: number;
    hintKeyword: string;
  }[];
}

export interface WorkedExampleStep {
  stepNumber: number;
  title: string;
  body: string;
  selfExplanationQuestion?: string;
  selfExplanationExpectedKeywords?: string[];
  selfExplanationModelAnswer?: string;
}

export interface CompletionStep {
  stepNumber: number;
  title: string;
  prompt: string;
  prefilled?: string;
  isBlank: boolean;
  expectedAnswer?: string;
  expectedKeywords?: string[];
  quantitativeCheck?: QuantitativeCheckSpec;
}

export interface PracticeTask {
  id: string;
  courseId: string;
  conceptId: string;
  conceptTitle: string;
  passageId: string;
  profile: CourseProfile;
  title: string;
  prompt: string;
  /** Strictly stripped on Hint Levels 0–2 by leakFilter.ts */
  modelSolution: string;
  /** Values/phrases forbidden in Tutor outputs on Hint Levels 0–3 */
  forbiddenAnswerTokens: string[];
  /** Analogous mini-example safe to show on Hint Level 3 */
  analogousMiniExample: string;
  /** Mandatory transfer control task unlocked after Hint Level 4 bottom-out */
  transferControlTask: {
    prompt: string;
    quantitativeCheck?: QuantitativeCheckSpec;
    expectedKeywords?: string[];
    modelAnswer: string;
  };
  quantitativeCheck?: QuantitativeCheckSpec;
  workedExampleSteps: WorkedExampleStep[];
  completionSteps: CompletionStep[];
  conceptualHint: string;
  methodHint: string;
}

export interface ExamQuestion {
  id: string;
  courseId: string;
  conceptId: string;
  conceptTitle: string;
  passageId: string;
  profile: CourseProfile;
  title: string;
  prompt: string;
  quantitativeCheck?: QuantitativeCheckSpec;
  /** For argumentative / conceptual deterministic self-audit rubric in No-AI Exam */
  rubricChecklist?: {
    id: string;
    criterion: string;
    expectedKeywords: string[];
  }[];
  referenceExplanation: string;
}

export interface ConceptDefinition {
  id: string;
  courseId: string;
  title: string;
  passageId: string;
  relatedConceptIds: string[];
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  semester: string;
  profile: CourseProfile;
  sourceFiles?: string[];
  isDemo?: boolean;
  createdAt: string;
  concepts: ConceptDefinition[];
  chunks: ScriptChunk[];
  tasks: PracticeTask[];
  examQuestions: ExamQuestion[];
}

/** Serializable FSRS Card state (mirrors ts-fsrs Card fields cleanly) */
export interface SerializedFsrsCard {
  due: string; // ISO string
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  state: number; // 0 New, 1 Learning, 2 Review, 3 Relearning
  last_review?: string;
}

export interface RecallCard {
  id: string;
  courseId: string;
  conceptId: string;
  conceptTitle: string;
  passageId: string;
  sectionLabel: string;
  sourceQuote?: string; // Highlighted excerpt from script
  front: string;
  back: string;
  createdFromHighlight?: boolean;
  createdAt: string;
  fsrs: SerializedFsrsCard;
}

export interface FsrsSettings {
  desiredRetention: number; // 0.70 - 0.97
  easyDays: number[]; // 0 = Sun, 1 = Mon, ..., 6 = Sat
}

export interface BktAuditEntry {
  id: string;
  timestamp: string;
  source: "practice_lab" | "tutor" | "exam_no_ai";
  correct: boolean;
  isFirstAttempt: boolean;
  usedHints: boolean;
  aiAssisted: boolean;
  previousPKnown: number;
  newPKnown: number;
  applied: boolean;
  skippedReason?: string;
}

export interface BktConceptState {
  conceptId: string;
  courseId: string;
  conceptTitle: string;
  pKnown: number;
  pInit: number;
  pTransit: number;
  pSlip: number;
  pGuess: number;
  mastered: boolean;
  masteredAt?: string;
  unassistedFirstAttempts: number;
  unassistedCorrectFirstAttempts: number;
  history: BktAuditEntry[];
}

export interface ExamAttemptRecord {
  id: string;
  questionId: string;
  courseId: string;
  conceptId: string;
  timestamp: string;
  answerText: string;
  confidence: 1 | 2 | 3 | 4 | 5;
  isCorrect: boolean;
  isFirstAttempt: boolean;
  diagnosticNote: string;
}

export type LlmExecutionMode =
  | "gemini"
  | "ollama"
  | "openai-compatible"
  | "demo-fallback";

export interface TutorMessage {
  id: string;
  role: "student" | "tutor";
  content: string;
  guidingQuestion?: string;
  nextStepHint?: string;
  hintLevel: HintLevel;
  citations: PassageCitation[];
  abstained?: boolean;
  leakFiltered?: boolean;
  sycophancyFiltered?: boolean;
  mode?: LlmExecutionMode | "deterministic-gate";
  deterministicDiagnostic?: string;
  timestamp: string;
}

export interface TutorSessionState {
  taskId: string;
  courseId: string;
  conceptId: string;
  hintLevel: HintLevel;
  attemptCount: number;
  usedAnyHint: boolean;
  requiresTransferCheck: boolean;
  transferCheckPassed: boolean;
  solved: boolean;
  messages: TutorMessage[];
}

export interface RubricCriterionResult {
  erfuellt: "vollstaendig" | "teilweise" | "fehlend";
  begruendung: string;
}

export interface FeynmanEvaluationResult {
  korrektErfasst: string[];
  fehlendeKausalglieder: string[];
  konkreteDenkfehler: string[];
  praeziseRueckfrage: string;
  citations: PassageCitation[];
  abstained: boolean;
  mode: LlmExecutionMode;
}

export interface ArgumentativeEvaluationResult {
  these: RubricCriterionResult;
  beleg: RubricCriterionResult;
  gegenargument: RubricCriterionResult;
  quellenbindung: RubricCriterionResult;
  praeziseRueckfrage: string;
  citations: PassageCitation[];
  abstained: boolean;
  mode: LlmExecutionMode;
}

export interface StudySessionPhase {
  id: "warmup" | "script" | "tutor" | "feynman";
  label: string;
  durationMinutes: number;
  targetTab: NavigationTab;
  description: string;
}

export interface ActiveStudySession {
  active: boolean;
  startedAt: number;
  phaseIndex: number; // 0..3
  phaseStartedAt: number;
  paused: boolean;
  elapsedBeforePauseMs: number;
}

export interface PersistedLearningState {
  version: number;
  courses: Course[];
  cards: RecallCard[];
  bktStates: Record<string, BktConceptState>;
  examAttempts: ExamAttemptRecord[];
  fsrsSettings: FsrsSettings;
  activeCourseId: string;
  theme: "light" | "dark";
  readingFont?: "sans" | "serif";
  locale: Locale;
}
