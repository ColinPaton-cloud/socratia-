"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowDown, GitBranch, Table2 } from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";
import type { StructureView } from "@/types/learning";

interface StructureViewCardProps {
  view: StructureView;
}

export function StructureViewCard({ view }: StructureViewCardProps) {
  const { locale } = useLearning();
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={SPRING_UI}
      className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5"
    >
      <div className="mb-3 flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
        {view.kind === "causal_chain" ? (
          <GitBranch className="h-3.5 w-3.5 text-[var(--accent)]" />
        ) : (
          <Table2 className="h-3.5 w-3.5 text-[var(--accent)]" />
        )}
        <span>
          {view.kind === "causal_chain"
            ? pick(
                locale,
                "Structure View · Causal Chain",
                "Struktur-Blick · Kausalkette"
              )
            : pick(
                locale,
                "Structure View · Comparison Matrix",
                "Struktur-Blick · Vergleichsmatrix"
              )}
        </span>
      </div>

      <h4 className="font-sans text-sm font-semibold text-[var(--text-primary)]">
        {view.title}
      </h4>
      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
        {view.summary}
      </p>

      {view.kind === "causal_chain" ? (
        <div className="mt-4 space-y-2">
          {view.nodes.map((node, index) => (
            <div key={node.id} className="flex flex-col">
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs text-[var(--accent)]">
                    0{index + 1}
                  </span>
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    {node.title}
                  </span>
                </div>
                <p className="mt-1 pl-6 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {node.detail}
                </p>
              </div>
              {node.relationToNext && index < view.nodes.length - 1 && (
                <div className="flex items-center gap-2 py-1 pl-5 text-[11px] font-mono text-[var(--text-secondary)]">
                  <ArrowDown className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{node.relationToNext}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70">
                <th className="px-3.5 py-2.5 font-mono font-medium text-[var(--text-secondary)]">
                  {pick(locale, "Criterion", "Kriterium")}
                </th>
                <th className="px-3.5 py-2.5 font-semibold text-[var(--text-primary)]">
                  {view.leftHeader}
                </th>
                <th className="px-3.5 py-2.5 font-semibold text-[var(--text-primary)]">
                  {view.rightHeader}
                </th>
              </tr>
            </thead>
            <tbody>
              {view.rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="border-b border-[var(--border-hairline)] last:border-b-0"
                >
                  <td className="px-3.5 py-2.5 font-medium text-[var(--text-primary)]">
                    {row.criterion}
                  </td>
                  <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">
                    {row.leftValue}
                  </td>
                  <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">
                    {row.rightValue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
