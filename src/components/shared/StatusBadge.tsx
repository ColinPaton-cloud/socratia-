"use client";

import React from "react";
import {
  CheckCircle,
  LockSimple,
  MinusCircle,
  WarningCircle,
} from "@phosphor-icons/react";

export type BadgeVariant =
  | "neutral"
  | "accent"
  | "mastered"
  | "warning"
  | "locked"
  | "highlight";

interface StatusBadgeProps {
  variant: BadgeVariant;
  label: string;
  className?: string;
}

/**
 * Status wird niemals nur über Farbe kodiert — immer Icon (Phosphor) + präziser Text.
 */
export function StatusBadge({
  variant,
  label,
  className = "",
}: StatusBadgeProps) {
  const styles: Record<BadgeVariant, string> = {
    neutral:
      "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]",
    accent:
      "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--accent-primary)]",
    mastered:
      "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--feedback-ok)]",
    warning:
      "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--feedback-warn)]",
    locked:
      "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]",
    highlight:
      "border-[var(--border-subtle)] bg-[var(--highlight-bg)] text-[var(--highlight-ink)]",
  };

  const renderIcon = () => {
    switch (variant) {
      case "mastered":
        return <CheckCircle size={15} weight="fill" aria-hidden="true" />;
      case "warning":
        return <WarningCircle size={15} weight="fill" aria-hidden="true" />;
      case "locked":
        return <LockSimple size={15} weight="regular" aria-hidden="true" />;
      default:
        return <MinusCircle size={15} weight="regular" aria-hidden="true" />;
    }
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-xs font-medium tabular-nums ${styles[variant]} ${className}`}
    >
      {renderIcon()}
      <span>{label}</span>
    </span>
  );
}
