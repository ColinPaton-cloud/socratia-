"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FilePlus2, FileText, FolderPlus, Sparkles, Trash2, Upload, X } from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import type { Course, CourseProfile } from "@/types/learning";

interface ScriptUploadModalProps {
  open: boolean;
  initialMode?: "new" | "append";
  onClose: () => void;
}

export function ScriptUploadModal({
  open,
  initialMode = "new",
  onClose,
}: ScriptUploadModalProps) {
  const { locale, localizedCourses, activeCourse, addCourse, appendToCourse } =
    useLearning();
  const [uploadMode, setUploadMode] = useState<"new" | "append">(
    localizedCourses.length === 0 ? "new" : initialMode
  );
  const [targetCourseId, setTargetCourseId] = useState<string>(
    activeCourse?.id ?? ""
  );
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [profile, setProfile] = useState<CourseProfile>("quantitative");
  const [rawText, setRawText] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [enableAi, setEnableAi] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setUploadMode(localizedCourses.length === 0 ? "new" : initialMode);
      setTargetCourseId(activeCourse?.id ?? "");
      setError(null);
    }
  }, [open, initialMode, activeCourse?.id, localizedCourses.length]);

  const resetForm = () => {
    setTitle("");
    setSubtitle("");
    setProfile("quantitative");
    setRawText("");
    setSelectedFiles([]);
    setError(null);
  };

  const handleAddFiles = (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    const incomingAll = Array.from(fileList);
    const supportedRx = /\.(pdf|md|markdown|txt)$/i;
    const incoming = incomingAll.filter((f) => supportedRx.test(f.name));
    const rejected = incomingAll.filter((f) => !supportedRx.test(f.name));

    if (rejected.length > 0) {
      setError(
        `Nicht unterstütztes Format übersprungen: ${rejected
          .map((f) => f.name)
          .join(", ")}. Unterstützt werden .pdf, .md und .txt.`
      );
    } else {
      setError(null);
    }

    if (incoming.length === 0) return;

    setSelectedFiles((prev) => {
      const existingKeys = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const uniqueNew = incoming.filter(
        (f) => !existingKeys.has(`${f.name}-${f.size}`)
      );
      return [...prev, ...uniqueNew];
    });
    if (uploadMode === "new" && !title && incoming[0]) {
      setTitle(incoming[0].name.replace(/\.(pdf|md|markdown|txt)$/i, ""));
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedFiles.length === 0 && rawText.trim().length < 25) {
      setError(
        "Bitte wähle eine oder mehrere .md-, .txt- oder .pdf-Dateien aus oder füge mindestens einen Absatz Text ein."
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      for (const file of selectedFiles) {
        formData.append("files", file);
      }
      if (rawText.trim()) formData.append("rawText", rawText);

      const targetCourse = localizedCourses.find((c) => c.id === targetCourseId);
      const effectiveTitle =
        uploadMode === "append" && targetCourse
          ? targetCourse.title
          : title.trim();
      const effectiveProfile =
        uploadMode === "append" && targetCourse
          ? targetCourse.profile
          : profile;

      if (effectiveTitle) formData.append("title", effectiveTitle);
      if (uploadMode === "new" && subtitle.trim()) {
        formData.append("subtitle", subtitle.trim());
      }
      formData.append("profile", effectiveProfile);
      formData.append("locale", locale);
      formData.append("enableAi", String(enableAi));

      const res = await fetch("/api/scripts/parse", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload fehlgeschlagen.");
        return;
      }

      if (uploadMode === "append" && targetCourse) {
        appendToCourse(
          targetCourse.id,
          data.course as Course,
          data.starterCards ?? []
        );
      } else {
        addCourse(data.course as Course, data.starterCards ?? []);
      }

      resetForm();
      onClose();
    } catch {
      setError("Netzwerkfehler beim Verarbeiten der Skripte.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 py-6 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={pick(
              locale,
              "Import lecture scripts",
              "Vorlesungsskripte importieren"
            )}
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={SPRING_UI}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">
                  {pick(
                    locale,
                    "Import Lecture Scripts",
                    "Vorlesungsskripte importieren"
                  )}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {pick(
                    locale,
                    "Upload one or multiple files (.pdf, .md, .txt) into a single topic — page anchors, filenames, and LaTeX formulas are preserved.",
                    "Lade eine oder mehrere Dateien (.pdf, .md, .txt) gemeinsam zu einem Thema hoch — Seitenanker, Dateinamen und LaTeX-Formeln bleiben erhalten."
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={pick(locale, "Close dialog", "Dialog schließen")}
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Destination Toggle: New Topic vs. Append to Existing Course */}
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => setUploadMode("new")}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  uploadMode === "new"
                    ? "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <FolderPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  {pick(locale, "Create New Topic", "Neues Thema anlegen")}
                </span>
              </button>
              <button
                type="button"
                disabled={localizedCourses.length === 0}
                onClick={() => setUploadMode("append")}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  uploadMode === "append"
                    ? "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  {pick(locale, "Append to Topic", "Zu Thema hinzufügen")}
                </span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {uploadMode === "append" ? (
                <div>
                  <label className="block text-xs font-medium text-[var(--text-primary)]">
                    {pick(
                      locale,
                      "Select target topic / course",
                      "Ziel-Thema / Kurs auswählen"
                    )}
                  </label>
                  <select
                    value={targetCourseId}
                    onChange={(e) => setTargetCourseId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  >
                    {localizedCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.chunks.length}{" "}
                        {pick(locale, "sections", "Abschnitte")})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-primary)]">
                        {pick(locale, "Topic / Course Title", "Thema / Kurstitel")}
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={pick(
                          locale,
                          "e.g. Macroeconomics II",
                          "z. B. Makroökonomie II"
                        )}
                        className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-primary)]">
                        {pick(locale, "Subtitle (optional)", "Untertitel (optional)")}
                      </label>
                      <input
                        type="text"
                        value={subtitle}
                        onChange={(e) => setSubtitle(e.target.value)}
                        placeholder={pick(
                          locale,
                          "e.g. Monetary Policy & IS-LM",
                          "z. B. Geldpolitik & IS-LM"
                        )}
                        className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
                      />
                    </div>
                  </div>

                  {/* Course Profile Selector */}
                  <div>
                    <span className="block text-xs font-medium text-[var(--text-primary)]">
                      {pick(
                        locale,
                        "Domain profile for validation & rubrics",
                        "Fachprofil für Prüf- & Rubrik-Logik"
                      )}
                    </span>
                    <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setProfile("quantitative")}
                        className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          profile === "quantitative"
                            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                        }`}
                      >
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {pick(
                            locale,
                            "STEM / Quantitative (Econ, Finance, Math)",
                            "MINT / Quantitativ (VWL, BWL, Mathe)"
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          {pick(
                            locale,
                            "Deterministic numeric, sign & unit checking before the LLM.",
                            "Deterministische Zahlen-, Vorzeichen- & Einheitenprüfung vor dem LLM."
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setProfile("argumentative")}
                        className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          profile === "argumentative"
                            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                        }`}
                      >
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {pick(
                            locale,
                            "Law / Humanities",
                            "Geistes- / Rechtswissenschaften"
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          {pick(
                            locale,
                            "Atomic rubric (Thesis, Evidence, Counterargument, Citations) without ghostwriting.",
                            "Atomare Rubrik (These, Beleg, Gegenargument, Quellenbindung) ohne Ghostwriting."
                          )}
                        </div>
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Multi-File Picker */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".md,.markdown,.txt,.pdf"
                  onChange={(e) => handleAddFiles(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleAddFiles(e.dataTransfer.files);
                  }}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-5 text-xs transition-colors ${
                    isDragging
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Upload className="h-4 w-4 text-[var(--accent)]" />
                  <span>
                    {isDragging
                      ? pick(locale, "Drop files here…", "Dateien hier ablegen…")
                      : selectedFiles.length > 0
                        ? pick(
                            locale,
                            "Add more files via click or drag & drop (.pdf, .md, .txt)",
                            "Weitere Dateien per Klick oder Drag & Drop hinzufügen (.pdf, .md, .txt)"
                          )
                        : pick(
                            locale,
                            "Select or drag & drop one or more files (.pdf, .md, .txt)",
                            "Eine oder mehrere Dateien per Klick oder Drag & Drop hinzufügen (.pdf, .md, .txt)"
                          )}
                  </span>
                </button>

                {selectedFiles.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5">
                    {selectedFiles.map((file, idx) => (
                      <li
                        key={`${file.name}-${file.size}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            {file.name}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[var(--text-secondary)]">
                            {Math.max(1, Math.round(file.size / 1024))} KB
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(idx)}
                          aria-label={`${file.name} entfernen`}
                          className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--accent)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Optional Direct Markdown Paste */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)]">
                  {pick(
                    locale,
                    "Optional: Paste Markdown / LaTeX notes directly",
                    "Optional: Markdown / Notizen (z. B. aus NotebookLM) direkt einfügen"
                  )}
                </label>
                <textarea
                  rows={3}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="## 1. Money Multiplier&#10;The money multiplier is $m = \frac{1}{r}$ ..."
                  className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
                />
              </div>

              {/* AI Enrichment Toggle */}
              <label className="flex cursor-pointer items-start gap-3 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-3">
                <input
                  type="checkbox"
                  checked={enableAi}
                  onChange={(e) => setEnableAi(e.target.checked)}
                  className="mt-0.5 accent-[var(--accent)]"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>
                      {pick(
                        locale,
                        "AI Study Synthesis (Generate starter FSRS cards, tailored tutor tasks & exam questions)",
                        "KI-Skript-Synthese (erzeugt direkt FSRS-Abrufkarten, passende Tutor-Aufgaben & Prüfungsfragen)"
                      )}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {pick(
                      locale,
                      "Strictly grounded in uploaded passages via Zod schema; gracefully falls back offline.",
                      "Strikt an hochgeladene Passage-IDs gebunden (Zod-Schema); offline automatischer Fallback."
                    )}
                  </p>
                </div>
              </label>

              {error && (
                <p className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--text-primary)]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {pick(locale, "Cancel", "Abbrechen")}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-accent rounded-[6px] px-4 py-2 font-mono text-xs font-semibold disabled:opacity-50"
                >
                  {submitting
                    ? pick(locale, "Processing files…", "Verarbeite Dateien…")
                    : uploadMode === "append"
                      ? pick(
                          locale,
                          `Append ${selectedFiles.length || 1} source(s)`,
                          `${selectedFiles.length || 1} Quelle(n) anhängen`
                        )
                      : selectedFiles.length > 1
                        ? pick(
                            locale,
                            `Create topic from ${selectedFiles.length} files`,
                            `${selectedFiles.length} Dateien als Thema anlegen`
                          )
                        : pick(locale, "Structure Script", "Skript strukturieren")}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
