"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  CircleDot,
  Lock,
  ShieldCheck,
} from "lucide-react";

export type BadgeVariant =
  | "neutral"
  | "accent"
  | "highlight"
  | "mastered"
  | "warning"
  | "locked";

interface StatusBadgeProps {
  variant?: BadgeVariant;
  label: string;
  className?: string;
}

/**
 * Signaling Discipline (AGENTS.md §2):
 * Status is NEVER communicated by color alone — always paired with a clear icon/shape + text.
 */
export function StatusBadge({
  variant = "neutral",
  label,
  className = "",
}: StatusBadgeProps) {
  const styles: Record<BadgeVariant, string> = {
    neutral:
      "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-hairline)]",
    accent:
      "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25",
    highlight:
      "bg-[var(--highlight)] text-[var(--text-primary)] border-[var(--highlight-border)]",
    mastered:
      "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--text-primary)]/30",
    warning:
      "bg-[var(--highlight)] text-[var(--text-primary)] border-[var(--accent)]/40",
    locked:
      "bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-hairline)]",
  };

  const renderIcon = () => {
    switch (variant) {
      case "mastered":
        return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
      case "accent":
        return <CircleDot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
      case "warning":
        return <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
      case "locked":
        return <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
      case "highlight":
        return <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
      default:
        return <Circle className="h-3 w-3 shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-tight ${styles[variant]} ${className}`}
    >
      {renderIcon()}
      <span>{label}</span>
    </span>
  );
}
