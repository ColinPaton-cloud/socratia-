"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Sliders } from "lucide-react";
import { useLearning } from "@/context/LearningContext";
import {
  computeAmorosoRobinson,
  computeTaxIncidenceModel,
} from "@/lib/econModels";
import { pick } from "@/lib/i18n";
import { SPRING_UI } from "@/lib/motion";

interface InteractiveModelCardProps {
  passageId: string;
}

/**
 * Dual-Coding Interactive SVG Models embedded directly inside the lecture prose
 * (Mayer's Multimedia Principle · Zero Split-Attention).
 * - mikro-p3: Supply–Demand Tax Incidence & Harberger Deadweight Loss Simulator
 * - mikro-p2: Amoroso–Robinson Marginal Revenue Explorer
 */
export function InteractiveModelCard({ passageId }: InteractiveModelCardProps) {
  const { locale } = useLearning();

  if (passageId === "mikro-p3") {
    return <TaxIncidenceSimulator locale={locale} />;
  }
  if (passageId === "mikro-p2") {
    return <AmorosoRobinsonExplorer locale={locale} />;
  }
  return null;
}

function TaxIncidenceSimulator({ locale }: { locale: "en" | "de" }) {
  const [tax, setTax] = useState(12);
  const [elasticityMag, setElasticityMag] = useState(0.8);

  const m = useMemo(
    () =>
      computeTaxIncidenceModel({
        tax,
        demandElasticityMag: elasticityMag,
      }),
    [tax, elasticityMag]
  );

  // SVG coordinate space: 0..420 x 0..246
  const padL = 44;
  const padR = 24;
  const padT = 26;
  const padB = 34;
  const W = 420;
  const H = 246;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const mapX = (x: number) => padL + (x / 180) * plotW;
  const mapY = (p: number) => padT + plotH - (p / 100) * plotH;

  // Supply curve endpoints clipped to plot bounds
  const sX1 = 10;
  const sP1 = Math.max(4, m.pStar + m.supplySlope * (sX1 - m.xStar));
  const sX2 = 175;
  const sP2 = Math.min(92, m.pStar + m.supplySlope * (sX2 - m.xStar));

  // Demand curve endpoints clipped cleanly to [6..92] price range
  const dPMin = 6;
  const dPMax = 92;
  const dXAtMax = Math.max(
    8,
    Math.min(172, m.xStar - (dPMax - m.pStar) / m.demandSlope)
  );
  const dPAtX1 = Math.min(
    92,
    Math.max(6, m.pStar - m.demandSlope * (dXAtMax - m.xStar))
  );
  const dXAtMin = Math.max(
    8,
    Math.min(172, m.xStar - (dPMin - m.pStar) / m.demandSlope)
  );
  const dPAtX2 = Math.min(
    92,
    Math.max(6, m.pStar - m.demandSlope * (dXAtMin - m.xStar))
  );

  const xStarPx = mapX(m.xStar);
  const pStarPx = mapY(m.pStar);
  const xTaxPx = mapX(m.xTax);
  const pBuyerPx = mapY(Math.min(96, m.pBuyer));
  const pSellerPx = mapY(Math.max(4, m.pSeller));

  const dwlPoints = `${xTaxPx},${pBuyerPx} ${xStarPx},${pStarPx} ${xTaxPx},${pSellerPx}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_UI}
      className="mt-6 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
          <Sliders className="h-3.5 w-3.5" />
          <span>
            {pick(
              locale,
              "Interactive Model · Tax Incidence & Harberger Triangle",
              "Interaktives Modell · Steuerinzidenz & Harberger-Dreieck"
            )}
          </span>
        </div>
        <span className="font-mono text-[10px] text-[var(--text-muted)]">
          Dual Coding · Live SVG
        </span>
      </div>

      {/* Sliders */}
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-[var(--text-secondary)]">
              {pick(locale, "Unit Tax t", "Mengensteuer t")}
            </span>
            <span className="font-semibold tabular-nums text-[var(--accent)]">
              {tax} €
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={20}
            step={1}
            value={tax}
            onChange={(e) => setTax(Number(e.target.value))}
            aria-label={pick(locale, "Unit tax t", "Mengensteuer t")}
            className="mt-2 w-full accent-[var(--accent)]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-[var(--text-secondary)]">
              {pick(locale, "Demand Elasticity |ε|", "Nachfrageelastizität |ε|")}
            </span>
            <span className="font-semibold tabular-nums text-[var(--text-primary)]">
              {elasticityMag.toFixed(1)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-muted)]">
                (
                {elasticityMag < 1
                  ? pick(locale, "inelastic", "unelastisch")
                  : pick(locale, "elastic", "elastisch")}
                )
              </span>
            </span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.5}
            step={0.1}
            value={elasticityMag}
            onChange={(e) => setElasticityMag(Number(e.target.value))}
            aria-label={pick(
              locale,
              "Demand elasticity magnitude",
              "Betrag der Nachfrageelastizität"
            )}
            className="mt-2 w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      {/* Precision SVG Diagram */}
      <div className="mt-4 overflow-hidden rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label={pick(
            locale,
            "Supply and demand diagram showing consumer tax burden, producer tax burden, and Harberger deadweight loss triangle",
            "Angebots-Nachfrage-Diagramm mit Konsumenten- und Produzenten-Traglast sowie Harberger-Dreieck"
          )}
        >
          {/* Axes */}
          <line
            x1={padL}
            y1={padT}
            x2={padL}
            y2={padT + plotH}
            stroke="var(--border-strong)"
            strokeWidth="1.2"
          />
          <line
            x1={padL}
            y1={padT + plotH}
            x2={W - padR}
            y2={padT + plotH}
            stroke="var(--border-strong)"
            strokeWidth="1.2"
          />

          {/* Consumer Tax Burden Band (Warm Highlighter · Spring-interpolated) */}
          {m.tax > 0 && (
            <motion.rect
              x={padL}
              animate={{
                y: pBuyerPx,
                width: Math.max(0, xTaxPx - padL),
                height: Math.max(0, pStarPx - pBuyerPx),
              }}
              transition={SPRING_UI}
              fill="var(--highlight)"
              fillOpacity="0.65"
            />
          )}

          {/* Producer Tax Burden Band */}
          {m.tax > 0 && (
            <motion.rect
              x={padL}
              y={pStarPx}
              animate={{
                width: Math.max(0, xTaxPx - padL),
                height: Math.max(0, pSellerPx - pStarPx),
              }}
              transition={SPRING_UI}
              fill="var(--border-strong)"
              fillOpacity="0.35"
            />
          )}

          {/* Harberger Deadweight Loss Triangle (Terracotta · Spring-interpolated) */}
          {m.tax > 0 && (
            <motion.polygon
              animate={{ points: dwlPoints }}
              transition={SPRING_UI}
              fill="var(--accent)"
              fillOpacity="0.32"
              stroke="var(--accent)"
              strokeWidth="1.4"
            />
          )}

          {/* Equilibrium guide lines */}
          <line
            x1={padL}
            y1={pStarPx}
            x2={xStarPx}
            y2={pStarPx}
            stroke="var(--text-muted)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          <line
            x1={xStarPx}
            y1={pStarPx}
            x2={xStarPx}
            y2={padT + plotH}
            stroke="var(--text-muted)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {/* Supply Curve */}
          <line
            x1={mapX(sX1)}
            y1={mapY(sP1)}
            x2={mapX(sX2)}
            y2={mapY(sP2)}
            stroke="var(--text-secondary)"
            strokeWidth="2"
          />
          <text
            x={mapX(sX2) - 4}
            y={mapY(sP2) - 6}
            fill="var(--text-secondary)"
            fontSize="11"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            S
          </text>

          {/* Demand Curve (glides smoothly on elasticity slider) */}
          <motion.line
            animate={{
              x1: mapX(dXAtMax),
              y1: mapY(dPAtX1),
              x2: mapX(dXAtMin),
              y2: mapY(dPAtX2),
            }}
            transition={SPRING_UI}
            stroke="var(--text-primary)"
            strokeWidth="2.2"
          />
          <text
            x={Math.min(W - padR - 2, mapX(dXAtMin) + 4)}
            y={Math.min(padT + plotH - 8, mapY(dPAtX2) - 8)}
            fill="var(--text-primary)"
            fontSize="11"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            D(|ε|={elasticityMag.toFixed(1)})
          </text>

          {/* Tax Wedge vertical marker */}
          {m.tax > 0 && (
            <motion.line
              animate={{
                x1: xTaxPx,
                y1: pBuyerPx,
                x2: xTaxPx,
                y2: pSellerPx,
              }}
              transition={SPRING_UI}
              stroke="var(--accent)"
              strokeWidth="2.4"
            />
          )}

          {/* Equilibrium dot */}
          <circle
            cx={xStarPx}
            cy={pStarPx}
            r="3.5"
            fill="var(--text-primary)"
          />

          {/* Axis Labels */}
          <text
            x={padL - 8}
            y={pStarPx + 3}
            fill="var(--text-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            p*
          </text>
          {m.tax > 0 && (
            <>
              <text
                x={padL - 8}
                y={pBuyerPx + 3}
                fill="var(--text-primary)"
                fontSize="10"
                fontFamily="var(--font-mono)"
                textAnchor="end"
              >
                pK
              </text>
              <text
                x={padL - 8}
                y={pSellerPx + 3}
                fill="var(--text-secondary)"
                fontSize="10"
                fontFamily="var(--font-mono)"
                textAnchor="end"
              >
                pP
              </text>
            </>
          )}
          <text
            x={xStarPx}
            y={padT + plotH + 14}
            fill="var(--text-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="middle"
          >
            x*
          </text>
          {m.tax > 0 && (
            <text
              x={xTaxPx}
              y={padT + plotH + 14}
              fill="var(--accent)"
              fontSize="10"
              fontFamily="var(--font-mono)"
              textAnchor="middle"
            >
              xt
            </text>
          )}
          <text
            x={W - padR}
            y={padT + plotH + 26}
            fill="var(--text-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            {pick(locale, "Quantity x", "Menge x")}
          </text>
          <text
            x={padL - 2}
            y={padT - 9}
            fill="var(--text-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            {pick(locale, "Price p (€)", "Preis p (€)")}
          </text>
        </svg>
      </div>

      {/* Live Numeric Readout Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            {pick(locale, "Consumer Share", "Konsumenten-Last")}
          </div>
          <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
            {m.consumerSharePct}%
          </div>
        </div>
        <div className="rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            {pick(locale, "Producer Share", "Produzenten-Last")}
          </div>
          <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[var(--text-secondary)]">
            {m.producerSharePct}%
          </div>
        </div>
        <div className="rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            {pick(locale, "Quantity Drop Δx", "Mengenrückgang Δx")}
          </div>
          <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
            -{m.deltaX}
          </div>
        </div>
        <div className="rounded-[4px] border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-3 py-2">
          <div className="font-mono text-[10px] uppercase text-[var(--accent)]">
            {pick(locale, "Harberger DWL", "Wohlfahrtsverlust")}
          </div>
          <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[var(--accent)]">
            {m.deadweightLoss} €
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
        {m.consumerSharePct >= 55
          ? pick(
              locale,
              `Because demand is relatively inelastic (|ε| = ${elasticityMag.toFixed(1)}), consumers bear ${m.consumerSharePct}% of the €${tax} tax wedge.`,
              `Da die Nachfrage relativ unelastisch ist (|ε| = ${elasticityMag.toFixed(1)}), tragen die Konsumenten ${m.consumerSharePct} % der ${tax}-€-Steuer.`
            )
          : pick(
              locale,
              `With elastic demand (|ε| = ${elasticityMag.toFixed(1)}), buyers evade easily — quantity drops sharply (Δx = ${m.deltaX}) and deadweight loss rises to ${m.deadweightLoss} €.`,
              `Bei elastischer Nachfrage (|ε| = ${elasticityMag.toFixed(1)}) weichen Käufer aus — die Menge bricht stark ein (Δx = ${m.deltaX}) und der Wohlfahrtsverlust steigt auf ${m.deadweightLoss} €.`
            )}
      </p>
    </motion.div>
  );
}

function AmorosoRobinsonExplorer({ locale }: { locale: "en" | "de" }) {
  const [elasticityMag, setElasticityMag] = useState(2.0);
  const price = 80;
  const pt = useMemo(
    () => computeAmorosoRobinson({ price, elasticityMag }),
    [elasticityMag]
  );

  // Build curve R'(ε) = 80 * (1 - 1/|ε|) for |ε| in [0.5, 4.0]
  const W = 400;
  const H = 155;
  const padL = 42;
  const padR = 18;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const mapX = (e: number) => padL + ((e - 0.5) / 3.5) * plotW;
  const mapY = (mr: number) => padT + plotH - ((mr + 80) / 160) * plotH;

  const pathD = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 50; i++) {
      const e = 0.5 + (i / 50) * 3.5;
      const mr = price * (1 - 1 / e);
      pts.push(
        `${i === 0 ? "M" : "L"}${mapX(e).toFixed(1)},${mapY(mr).toFixed(1)}`
      );
    }
    return pts.join(" ");
  }, []);

  const zeroY = mapY(0);
  const unitX = mapX(1.0);
  const activeX = mapX(elasticityMag);
  const activeY = mapY(pt.marginalRevenue);

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_UI}
      className="mt-6 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
          <Sliders className="h-3.5 w-3.5" />
          <span>
            {pick(
              locale,
              "Interactive Model · Amoroso–Robinson Marginal Revenue (p = 80 €)",
              "Interaktives Modell · Amoroso-Robinson Grenzumsatz (p = 80 €)"
            )}
          </span>
        </div>
        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--accent)]">
          R&apos;(x) = {pt.marginalRevenue} €
        </span>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[var(--text-secondary)]">
            {pick(locale, "Elasticity Magnitude |ε|", "Elastizitäts-Betrag |ε|")}
          </span>
          <span className="tabular-nums text-[var(--text-primary)]">
            ε = {pt.elasticity.toFixed(2)} ·{" "}
            {pt.regime === "elastic"
              ? pick(locale, "Elastic (R' > 0 · Profitable Zone)", "Elastisch (R' > 0 · Monopolbereich)")
              : pt.regime === "unit_elastic"
                ? pick(locale, "Unit Elastic (Revenue Max: R' = 0)", "Einheitselastisch (Umsatzmaximum: R' = 0)")
                : pick(locale, "Inelastic (R' < 0 · Never Optimal)", "Unelastisch (R' < 0 · Nie optimal)")}
          </span>
        </div>
        <input
          type="range"
          min={0.5}
          max={4.0}
          step={0.1}
          value={elasticityMag}
          onChange={(e) => setElasticityMag(Number(e.target.value))}
          aria-label={pick(locale, "Elasticity magnitude", "Betrag der Elastizität")}
          className="mt-2 w-full accent-[var(--accent)]"
        />
      </div>

      <div className="mt-3 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
          {/* Inelastic forbidden zone shading */}
          <rect
            x={padL}
            y={padT}
            width={unitX - padL}
            height={plotH}
            fill="var(--highlight)"
            fillOpacity="0.35"
          />
          {/* Zero line R'(x) = 0 */}
          <line
            x1={padL}
            y1={zeroY}
            x2={W - padR}
            y2={zeroY}
            stroke="var(--border-strong)"
            strokeDasharray="4 3"
          />
          {/* Unit elastic vertical line |ε| = 1 */}
          <line
            x1={unitX}
            y1={padT}
            x2={unitX}
            y2={padT + plotH}
            stroke="var(--highlight-border)"
            strokeDasharray="3 3"
          />
          {/* Curve (ink-draw on open) */}
          <motion.path
            d={pathD}
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.3 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
          {/* Current marker (glides with Spring Physics) */}
          <motion.circle
            animate={{ cx: activeX, cy: activeY }}
            transition={SPRING_UI}
            r="5"
            fill="var(--accent)"
            stroke="var(--bg-surface)"
            strokeWidth="1.5"
          />
          <text
            x={padL - 6}
            y={zeroY + 3}
            fill="var(--text-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            0 €
          </text>
          <text
            x={unitX}
            y={padT + plotH + 16}
            fill="var(--accent)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="middle"
          >
            |ε|=1
          </text>
          <text
            x={W - padR}
            y={padT + plotH + 16}
            fill="var(--text-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            |ε|=4.0
          </text>
        </svg>
      </div>
    </motion.div>
  );
}
