"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  FilePlus,
  FileText,
  FolderSimplePlus,
  Trash,
  UploadSimple,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { MOTION_CLOSE, MOTION_OPEN } from "@/lib/motion";
import { DelayedSkeleton } from "@/components/shared/DelayedSkeleton";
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
  const { locale, isOffline, localizedCourses, activeCourse, addCourse, appendToCourse } =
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
        pick(
          locale,
          `Unsupported file format skipped: ${rejected.map((f) => f.name).join(", ")}. Supported formats: .pdf, .md, .txt.`,
          `Nicht unterstütztes Format übersprungen: ${rejected.map((f) => f.name).join(", ")}. Unterstützt werden .pdf, .md und .txt.`
        )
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
        pick(
          locale,
          "Select at least one .pdf, .md, or .txt file or paste at least one paragraph of notes.",
          "Wähle mindestens eine .pdf-, .md- oder .txt-Datei aus oder füge mindestens einen Absatz Text ein."
        )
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
      formData.append("enableAi", String(enableAi && !isOffline));

      const res = await fetch("/api/scripts/parse", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ??
            pick(locale, "Script import failed.", "Skript-Import fehlgeschlagen.")
        );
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
      setError(
        pick(
          locale,
          "Network error while processing the uploaded scripts.",
          "Netzwerkfehler beim Verarbeiten der hochgeladenen Skripte."
        )
      );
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
          transition={MOTION_CLOSE}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={pick(
              locale,
              "Import lecture scripts",
              "Vorlesungsskripte importieren"
            )}
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={MOTION_OPEN}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2 className="text-[1.25rem] font-semibold text-[var(--ink-primary)]">
                  {pick(
                    locale,
                    "Import lecture scripts",
                    "Vorlesungsskripte importieren"
                  )}
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  {pick(
                    locale,
                    "Upload one or more files (.pdf, .md, .txt) into a topic while keeping page anchors and LaTeX formulas intact.",
                    "Lade eine oder mehrere Dateien (.pdf, .md, .txt) zu einem Thema hoch. Seitenanker und LaTeX-Formeln bleiben erhalten."
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={pick(locale, "Close dialog", "Dialog schließen")}
                className="pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[6px] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:min-h-[40px] sm:min-w-[40px]"
              >
                <X size={18} weight="regular" />
              </button>
            </div>

            {/* Destination Toggle */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-[8px] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => setUploadMode("new")}
                className={`pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] px-3 text-xs font-medium sm:min-h-[40px] ${
                  uploadMode === "new"
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <FolderSimplePlus
                  size={16}
                  weight={uploadMode === "new" ? "fill" : "regular"}
                  className="text-[var(--accent-primary)]"
                />
                <span>
                  {pick(locale, "Create new topic", "Neues Thema anlegen")}
                </span>
              </button>
              <button
                type="button"
                disabled={localizedCourses.length === 0}
                onClick={() => setUploadMode("append")}
                className={`pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] px-3 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[40px] ${
                  uploadMode === "append"
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <FilePlus
                  size={16}
                  weight={uploadMode === "append" ? "fill" : "regular"}
                  className="text-[var(--accent-primary)]"
                />
                <span>
                  {pick(locale, "Append to topic", "Zu Thema hinzufügen")}
                </span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {uploadMode === "append" ? (
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-primary)]">
                    {pick(locale, "Target topic", "Ziel-Thema auswählen")}
                  </label>
                  <select
                    value={targetCourseId}
                    onChange={(e) => setTargetCourseId(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--ink-primary)] sm:min-h-[40px]"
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
                      <label className="block text-xs font-medium text-[var(--ink-primary)]">
                        {pick(locale, "Topic title", "Thema / Kurstitel")}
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
                        className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] sm:min-h-[40px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-primary)]">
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
                        className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] sm:min-h-[40px]"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-[var(--ink-primary)]">
                      {pick(
                        locale,
                        "Subject profile for verification & rubrics",
                        "Fachprofil für Prüf- & Rubrik-Logik"
                      )}
                    </span>
                    <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setProfile("quantitative")}
                        className={`pressable min-h-[44px] rounded-[6px] border px-3.5 py-2.5 text-left ${
                          profile === "quantitative"
                            ? "border-[var(--accent-primary)] bg-[var(--bg-subtle)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                        }`}
                      >
                        <div className="text-xs font-semibold text-[var(--ink-primary)]">
                          {pick(
                            locale,
                            "STEM / Quantitative (Econ, Math, CS)",
                            "MINT / Quantitativ (VWL, Mathe, Info)"
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                          {pick(
                            locale,
                            "Deterministic numeric, sign & unit checks.",
                            "Deterministische Zahlen-, Vorzeichen- & Einheitenprüfung."
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setProfile("argumentative")}
                        className={`pressable min-h-[44px] rounded-[6px] border px-3.5 py-2.5 text-left ${
                          profile === "argumentative"
                            ? "border-[var(--accent-primary)] bg-[var(--bg-subtle)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                        }`}
                      >
                        <div className="text-xs font-semibold text-[var(--ink-primary)]">
                          {pick(
                            locale,
                            "Law / Humanities",
                            "Geistes- / Rechtswissenschaften"
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                          {pick(
                            locale,
                            "Atomic 4-part rubric without ghostwriting.",
                            "Atomare 4-Teile-Rubrik ohne Ghostwriting."
                          )}
                        </div>
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* File Dropzone */}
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
                  className={`flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[6px] border border-dashed px-4 py-4 text-xs ${
                    isDragging
                      ? "border-[var(--accent-primary)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <UploadSimple size={16} weight="regular" className="text-[var(--accent-primary)]" />
                  <span>
                    {isDragging
                      ? pick(locale, "Drop files here…", "Dateien hier ablegen …")
                      : selectedFiles.length > 0
                        ? pick(
                            locale,
                            "Add more files (.pdf, .md, .txt)",
                            "Weitere Dateien hinzufügen (.pdf, .md, .txt)"
                          )
                        : pick(
                            locale,
                            "Select or drag files (.pdf, .md, .txt)",
                            "Dateien auswählen oder ablegen (.pdf, .md, .txt)"
                          )}
                  </span>
                </button>

                {selectedFiles.length > 0 && (
                  <ul className="mt-2.5 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                    {selectedFiles.map((file, idx) => (
                      <li
                        key={`${file.name}-${file.size}-${idx}`}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <FileText size={15} weight="regular" className="shrink-0 text-[var(--accent-primary)]" />
                          <span className="truncate font-medium text-[var(--ink-primary)]">
                            {file.name}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                            {Math.max(1, Math.round(file.size / 1024))} KB
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(idx)}
                          aria-label={pick(
                            locale,
                            `Remove ${file.name}`,
                            `${file.name} entfernen`
                          )}
                          className="pressable inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[4px] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--feedback-warn)]"
                        >
                          <Trash size={15} weight="regular" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-primary)]">
                  {pick(
                    locale,
                    "Optional: paste Markdown / LaTeX notes",
                    "Optional: Markdown / LaTeX-Notizen direkt einfügen"
                  )}
                </label>
                <textarea
                  rows={3}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="## 1. Geldmultiplikator&#10;Der Geldmultiplikator lautet $m = \frac{1}{r}$ ..."
                  className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-[6px] bg-[var(--bg-subtle)] px-3.5 py-3">
                <input
                  type="checkbox"
                  checked={enableAi && !isOffline}
                  disabled={isOffline}
                  onChange={(e) => setEnableAi(e.target.checked)}
                  className="mt-1 accent-[var(--accent-primary)]"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                    <Brain size={15} weight="regular" className="text-[var(--accent-primary)]" />
                    <span>
                      {pick(
                        locale,
                        "Generate starter FSRS cards, tutor tasks, and exam checks",
                        "Starter-FSRS-Karten, Tutor-Aufgaben und Prüfungsfragen erzeugen"
                      )}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    {pick(
                      locale,
                      "Grounded in uploaded passage IDs via Zod schema; parses cleanly offline without AI.",
                      "An hochgeladene Passage-IDs per Zod-Schema gebunden; offline wird das Skript lokal strukturiert."
                    )}
                  </p>
                </div>
              </label>

              {submitting && <DelayedSkeleton lines={2} />}

              {error && (
                <div
                  role="alert"
                  className="rounded-[6px] border border-[var(--feedback-warn)] bg-[var(--bg-canvas)] p-3 text-xs"
                >
                  <div className="flex items-start gap-2">
                    <WarningCircle
                      size={16}
                      weight="fill"
                      className="mt-0.5 shrink-0 text-[var(--feedback-warn)]"
                    />
                    <div>
                      <p className="font-medium text-[var(--ink-primary)]">
                        {error}
                      </p>
                      <p className="mt-1 text-[var(--ink-secondary)]">
                        {pick(
                          locale,
                          "Existing courses and progress remain safely stored locally in this browser.",
                          "Deine bisherigen Kurse und Lernstände bleiben lokal im Browser gespeichert."
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary pressable min-h-[44px] rounded-[6px] px-4 text-sm font-medium sm:min-h-[40px]"
                >
                  {pick(locale, "Cancel", "Abbrechen")}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-accent pressable min-h-[44px] rounded-[6px] px-4 text-sm font-medium disabled:opacity-45 sm:min-h-[40px]"
                >
                  {submitting
                    ? pick(locale, "Processing scripts…", "Skripte werden verarbeitet …")
                    : uploadMode === "append"
                      ? pick(
                          locale,
                          `Append ${selectedFiles.length || 1} source(s)`,
                          `${selectedFiles.length || 1} Quelle(n) anhängen`
                        )
                      : selectedFiles.length > 1
                        ? pick(
                            locale,
                            `Import ${selectedFiles.length} files`,
                            `${selectedFiles.length} Dateien importieren`
                          )
                        : pick(locale, "Import script", "Skript importieren")}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
