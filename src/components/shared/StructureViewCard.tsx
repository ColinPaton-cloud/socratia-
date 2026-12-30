"use client";

import React from "react";
import { ArrowDown, GitBranch, Table } from "@phosphor-icons/react";
import type { StructureView } from "@/types/learning";

interface StructureViewCardProps {
  view: StructureView;
}

/**
 * Struktur-Blick nach Mayers Wissensstrukturen (Kausalkette & Vergleichsmatrix).
 * Flache Einbettung ohne verschachtelte Karten; Tabellen scrollen lokal horizontal.
 */
export function StructureViewCard({ view }: StructureViewCardProps) {
  return (
    <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
        {view.kind === "causal_chain" ? (
          <GitBranch
            size={16}
            weight="regular"
            className="shrink-0 text-[var(--accent-primary)]"
            aria-hidden="true"
          />
        ) : (
          <Table
            size={16}
            weight="regular"
            className="shrink-0 text-[var(--accent-primary)]"
            aria-hidden="true"
          />
        )}
        <span>{view.title}</span>
      </div>
      <p className="mt-1 text-sm text-[var(--ink-secondary)]">{view.summary}</p>

      {view.kind === "causal_chain" ? (
        <ol className="mt-4 space-y-2">
          {view.nodes.map((node, index) => (
            <li key={node.id}>
              <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--accent-primary)]">
                    0{index + 1}
                  </span>
                  <span className="text-sm font-semibold text-[var(--ink-primary)]">
                    {node.title}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {node.detail}
                </p>
              </div>
              {index < view.nodes.length - 1 && (
                <div className="flex items-center gap-2 py-1 pl-4 text-xs text-[var(--ink-secondary)]">
                  <ArrowDown
                    size={14}
                    weight="regular"
                    className="text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  {node.relationToNext && (
                    <span className="font-mono">{node.relationToNext}</span>
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-[6px] border border-[var(--border-subtle)]">
          <table className="w-full min-w-[420px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--ink-secondary)]">
                <th className="px-3.5 py-2.5">Kriterium</th>
                <th className="px-3.5 py-2.5">{view.leftHeader}</th>
                <th className="px-3.5 py-2.5">{view.rightHeader}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {view.rows.map((row) => (
                <tr key={row.criterion}>
                  <td className="px-3.5 py-2.5 font-medium text-[var(--ink-primary)]">
                    {row.criterion}
                  </td>
                  <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">
                    {row.leftValue}
                  </td>
                  <td className="px-3.5 py-2.5 text-[var(--ink-secondary)]">
                    {row.rightValue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
