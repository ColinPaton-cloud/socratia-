"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight } from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import {
  buildConceptRetentionProfiles,
  computeFsrsRetrievability,
} from "@/lib/forgettingCurve";
import { pick } from "@/lib/i18n";

/**
 * Scientific FSRS Power-Law Forgetting Curve SVG Chart:
 *   R(t, S) = (1 + t / (9 * S))^(-1)
 * Plots live memory stability trajectories per concept against the user's
 * configurable Desired Retention threshold (updates in real time!).
 */
export function ForgettingCurveCard() {
  const { locale, localizedCards, state, scrollToPassage } = useLearning();
  const desiredRetention = state.fsrsSettings.desiredRetention;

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
    <section className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent)]">
            <Activity className="h-3.5 w-3.5" />
            <span>
              {pick(
                locale,
                "FSRS Memory Decay Telemetry · R(t) = (1 + t / 9S)⁻¹",
                "FSRS-Vergessenskurve · R(t) = (1 + t / 9S)⁻¹"
              )}
            </span>
          </div>
          <h2 className="mt-1 font-serif text-xl font-medium text-[var(--text-primary)]">
            {pick(
              locale,
              "14-Day Retrievability Forecast",
              "14-Tage-Erinnerungsprognose"
            )}
          </h2>
        </div>

        <button
          type="button"
          onClick={() =>
            scrollToPassage(activeProfile.passageId, activeProfile.courseId)
          }
          className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
        >
          <span>
            {pick(locale, "Open fragile passage", "Fragile Passage öffnen")}
          </span>
          <ArrowUpRight className="h-3 w-3" />
        </button>
      </div>

      {/* SVG Power-Law Forgetting Curve */}
      <div className="mt-4 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label={pick(
            locale,
            "FSRS 14-day forgetting curve chart comparing concept memory stability against desired retention",
            "FSRS 14-Tage-Vergessenskurve mit Vergleich zur gewünschten Behaltenswahrscheinlichkeit"
          )}
        >
          {/* Horizontal reference grid (60%, 75%, 90%, 100%) */}
          {[0.6, 0.75, 0.9, 1.0].map((level) => {
            const y = mapY(level);
            return (
              <g key={level}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="var(--border-hairline)"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 3}
                  fill="var(--text-muted)"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                  textAnchor="end"
                >
                  {Math.round(level * 100)}%
                </text>
              </g>
            );
          })}

          {/* Desired Retention threshold line (moves live with slider!) */}
          <line
            x1={padL}
            y1={thresholdY}
            x2={W - padR}
            y2={thresholdY}
            stroke="var(--accent)"
            strokeWidth="1.4"
            strokeDasharray="5 4"
          />
          <text
            x={W - padR - 4}
            y={thresholdY - 5}
            fill="var(--accent)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            {pick(locale, "Target", "Ziel")} {Math.round(desiredRetention * 100)}%
          </text>

          {/* Background concept curves */}
          {profiles.map((p) => {
            if (p.conceptId === activeProfile.conceptId) return null;
            return (
              <path
                key={p.conceptId}
                d={buildCurvePath(p.avgStabilityDays)}
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth="1.3"
                strokeOpacity="0.65"
              />
            );
          })}

          {/* Selected concept highlighted curve */}
          <path
            d={buildCurvePath(activeProfile.avgStabilityDays)}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.4"
          />

          {/* Threshold intercept dot */}
          <circle
            cx={mapX(interceptDays)}
            cy={thresholdY}
            r="4"
            fill="var(--accent)"
            stroke="var(--bg-canvas)"
            strokeWidth="1.5"
          />

          {/* X-axis day labels */}
          {[0, 3, 7, 10, 14].map((day) => (
            <text
              key={day}
              x={mapX(day)}
              y={H - 8}
              fill="var(--text-muted)"
              fontSize="10"
              fontFamily="var(--font-mono)"
              textAnchor="middle"
            >
              {day === 0 ? pick(locale, "Today", "Heute") : `+${day}d`}
            </text>
          ))}
        </svg>
      </div>

      {/* Clickable Concept Selector Pills */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {profiles.slice(0, 5).map((p) => {
            const active = p.conceptId === activeProfile.conceptId;
            return (
              <button
                key={p.conceptId}
                type="button"
                onClick={() => setSelectedId(p.conceptId)}
                className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--text-primary)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span className="max-w-[170px] truncate">{p.conceptTitle}</span>
                <span className="tabular-nums text-[var(--accent)]">
                  S={p.avgStabilityDays}d
                </span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
          {pick(
            locale,
            `Hits ${Math.round(desiredRetention * 100)}% in ~${interceptDays.toFixed(1)}d`,
            `Erreicht ${Math.round(desiredRetention * 100)} % in ~${interceptDays.toFixed(1)}d`
          )}
        </span>
      </div>
    </section>
  );
}
