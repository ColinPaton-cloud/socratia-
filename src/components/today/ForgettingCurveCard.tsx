"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, CaretDown, ChartLine } from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import {
  buildConceptRetentionProfiles,
  computeFsrsRetrievability,
} from "@/lib/forgettingCurve";
import { pick } from "@/lib/i18n";
import { EASE_PRECISE, SPRING_FLUID } from "@/lib/motion";

/**
 * FSRS Power-Law Forgetting Curve SVG Chart:
 *   R(t, S) = (1 + t / (9 * S))^(-1)
 */
export function ForgettingCurveCard({
  defaultOpen = false,
}: {
  defaultOpen?: boolean;
} = {}) {
  const { locale, localizedCards, state, scrollToPassage } = useLearning();
  const desiredRetention = state.fsrsSettings.desiredRetention;
  const [open, setOpen] = useState(defaultOpen);

  const [nowDate, setNowDate] = useState<Date | null>(null);

  useEffect(() => {
    setNowDate(new Date());
  }, []);

  const profiles = useMemo(
    () => buildConceptRetentionProfiles(localizedCards, desiredRetention, nowDate),
    [localizedCards, desiredRetention, nowDate]
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeProfile =
    profiles.find((p) => p.conceptId === selectedId) ?? profiles[0];

  if (profiles.length === 0 || !activeProfile) return null;

  const W = 640;
  const H = 190;
  const padL = 44;
  const padR = 20;
  const padT = 16;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxDays = 14;

  const mapX = (day: number) => padL + (day / maxDays) * plotW;
  const mapY = (r: number) =>
    padT + plotH - ((Math.max(0.5, r) - 0.5) / 0.5) * plotH;

  const buildCurvePath = (stability: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 42; i++) {
      const day = (i / 42) * maxDays;
      const r = computeFsrsRetrievability(day, stability);
      pts.push(
        `${i === 0 ? "M" : "L"}${mapX(day).toFixed(1)},${mapY(r).toFixed(1)}`
      );
    }
    return pts.join(" ");
  };

  const thresholdY = mapY(desiredRetention);
  const interceptDays = Math.min(
    maxDays,
    Math.max(0, 9 * activeProfile.avgStabilityDays * (1 / desiredRetention - 1))
  );

  return (
    <section className="border-b border-[var(--border-subtle)] pb-4">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-3 text-left sm:min-h-[40px]"
      >
        <div className="flex items-center gap-2.5">
          <ChartLine
            size={18}
            weight={open ? "fill" : "regular"}
            className="text-[var(--accent-primary)]"
          />
          <span className="text-sm font-medium text-[var(--ink-primary)]">
            {pick(
              locale,
              "14-day retrievability forecast",
              "14-Tage-Erinnerungsprognose"
            )}
          </span>
          <span className="hidden font-mono text-xs tabular-nums text-[var(--ink-secondary)] sm:inline">
            · {activeProfile.conceptTitle} (~{interceptDays.toFixed(1)}d)
          </span>
        </div>

        <CaretDown
          size={16}
          weight="regular"
          className={`text-[var(--ink-secondary)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_FLUID}
            className="mt-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                R(t) = (1 + t / 9S)⁻¹ · {pick(locale, "Target", "Ziel")}{" "}
                {Math.round(desiredRetention * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  scrollToPassage(activeProfile.passageId, activeProfile.courseId)
                }
                className="pressable inline-flex min-h-[44px] items-center gap-1 rounded-[4px] px-2 font-mono text-xs text-[var(--accent-primary)] hover:underline sm:min-h-[40px]"
              >
                <span>
                  {pick(locale, "Open script passage", "Skriptstelle öffnen")}
                </span>
                <ArrowUpRight size={14} weight="regular" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="h-auto w-full min-w-[320px]"
                role="img"
                aria-label={pick(
                  locale,
                  "FSRS 14-day forgetting curve comparing concept stability against desired retention",
                  "FSRS 14-Tage-Vergessenskurve mit Vergleich zur Ziel-Behaltensquote"
                )}
              >
                {[0.6, 0.75, 0.9, 1.0].map((level) => {
                  const y = mapY(level);
                  return (
                    <g key={level}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={W - padR}
                        y2={y}
                        stroke="var(--border-subtle)"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={y + 3}
                        fill="var(--ink-secondary)"
                        fontSize="10"
                        fontFamily="var(--font-mono)"
                        textAnchor="end"
                      >
                        {Math.round(level * 100)}%
                      </text>
                    </g>
                  );
                })}

                <motion.g
                  initial={false}
                  animate={{ y: thresholdY }}
                  transition={SPRING_FLUID}
                >
                  <line
                    x1={padL}
                    y1={0}
                    x2={W - padR}
                    y2={0}
                    stroke="var(--accent-primary)"
                    strokeWidth="1.4"
                    strokeDasharray="5 4"
                  />
                  <text
                    x={W - padR - 4}
                    y={-5}
                    fill="var(--accent-primary)"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    textAnchor="end"
                  >
                    {pick(locale, "Target", "Ziel")}{" "}
                    {Math.round(desiredRetention * 100)}%
                  </text>
                </motion.g>

                {profiles.map((p) => {
                  if (p.conceptId === activeProfile.conceptId) return null;
                  return (
                    <path
                      key={p.conceptId}
                      d={buildCurvePath(p.avgStabilityDays)}
                      fill="none"
                      stroke="var(--border-subtle)"
                      strokeWidth="1.4"
                    />
                  );
                })}

                <motion.path
                  key={activeProfile.conceptId}
                  d={buildCurvePath(activeProfile.avgStabilityDays)}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.55, ease: EASE_PRECISE }}
                />

                <motion.circle
                  initial={false}
                  animate={{ cx: mapX(interceptDays), cy: thresholdY }}
                  transition={SPRING_FLUID}
                  r="4"
                  fill="var(--accent-primary)"
                  stroke="var(--bg-surface)"
                  strokeWidth="1.5"
                />

                {[0, 3, 7, 10, 14].map((day) => (
                  <text
                    key={day}
                    x={mapX(day)}
                    y={H - 8}
                    fill="var(--ink-secondary)"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    textAnchor="middle"
                  >
                    {day === 0 ? pick(locale, "Today", "Heute") : `+${day}d`}
                  </text>
                ))}
              </svg>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {profiles.slice(0, 5).map((p) => {
                  const active = p.conceptId === activeProfile.conceptId;
                  return (
                    <button
                      key={p.conceptId}
                      type="button"
                      onClick={() => setSelectedId(p.conceptId)}
                      className={`pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border px-2.5 font-mono text-xs sm:min-h-[40px] ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--bg-subtle)] font-medium text-[var(--ink-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      <span className="max-w-[160px] truncate">
                        {p.conceptTitle}
                      </span>
                      <span className="tabular-nums text-[var(--accent-primary)]">
                        S={p.avgStabilityDays}d
                      </span>
                    </button>
                  );
                })}
              </div>

              <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
                {pick(
                  locale,
                  `Reaches ${Math.round(desiredRetention * 100)}% in ~${interceptDays.toFixed(1)}d`,
                  `Erreicht ${Math.round(desiredRetention * 100)} % in ~${interceptDays.toFixed(1)}d`
                )}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
