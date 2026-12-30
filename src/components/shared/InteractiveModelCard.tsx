"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { SlidersHorizontal } from "@phosphor-icons/react";
import { useLearning } from "@/context/LearningContext";
import {
  computeAmorosoRobinson,
  computeTaxIncidenceModel,
} from "@/lib/econModels";
import { pick } from "@/lib/i18n";
import { SPRING_FLUID } from "@/lib/motion";

interface InteractiveModelCardProps {
  passageId: string;
}

/**
 * Dual-Coding interaktive SVG-Modelle räumlich direkt am zugehörigen Absatz
 * (Mayers Kontiguitätsprinzip, flache 1px-Gliederung, keine verschachtelten Karten).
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

  const sX1 = 10;
  const sP1 = Math.max(4, m.pStar + m.supplySlope * (sX1 - m.xStar));
  const sX2 = 175;
  const sP2 = Math.min(92, m.pStar + m.supplySlope * (sX2 - m.xStar));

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
    <div className="mt-6 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
          <SlidersHorizontal
            size={16}
            weight="regular"
            className="text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <span>
            {pick(
              locale,
              "Interactive model: Tax incidence & Harberger triangle",
              "Interaktives Modell: Steuerinzidenz und Harberger-Dreieck"
            )}
          </span>
        </div>
      </div>

      {/* Parameter-Regler */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-sm">
            <label
              htmlFor="tax-slider"
              className="text-[var(--ink-secondary)]"
            >
              {pick(locale, "Unit tax t", "Mengensteuer t")}
            </label>
            <span className="font-mono font-medium tabular-nums text-[var(--ink-primary)]">
              {tax} €
            </span>
          </div>
          <input
            id="tax-slider"
            type="range"
            min={0}
            max={20}
            step={1}
            value={tax}
            onChange={(e) => setTax(Number(e.target.value))}
            className="mt-2 h-10 w-full cursor-pointer accent-[var(--accent-primary)]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-sm">
            <label
              htmlFor="elasticity-slider"
              className="text-[var(--ink-secondary)]"
            >
              {pick(locale, "Demand elasticity |ε|", "Nachfrageelastizität |ε|")}
            </label>
            <span className="font-mono font-medium tabular-nums text-[var(--ink-primary)]">
              {elasticityMag.toFixed(1)} (
              {elasticityMag < 1
                ? pick(locale, "inelastic", "unelastisch")
                : pick(locale, "elastic", "elastisch")}
              )
            </span>
          </div>
          <input
            id="elasticity-slider"
            type="range"
            min={0.4}
            max={2.5}
            step={0.1}
            value={elasticityMag}
            onChange={(e) => setElasticityMag(Number(e.target.value))}
            className="mt-2 h-10 w-full cursor-pointer accent-[var(--accent-primary)]"
          />
        </div>
      </div>

      {/* Präzisions-SVG */}
      <div className="mt-3 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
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
          <line
            x1={padL}
            y1={padT}
            x2={padL}
            y2={padT + plotH}
            stroke="var(--border-subtle)"
            strokeWidth="1.2"
          />
          <line
            x1={padL}
            y1={padT + plotH}
            x2={W - padR}
            y2={padT + plotH}
            stroke="var(--border-subtle)"
            strokeWidth="1.2"
          />

          {m.tax > 0 && (
            <rect
              x={padL}
              y={pBuyerPx}
              width={Math.max(0, xTaxPx - padL)}
              height={Math.max(0, pStarPx - pBuyerPx)}
              fill="var(--highlight-bg)"
              fillOpacity="0.85"
            />
          )}

          {m.tax > 0 && (
            <rect
              x={padL}
              y={pStarPx}
              width={Math.max(0, xTaxPx - padL)}
              height={Math.max(0, pSellerPx - pStarPx)}
              fill="var(--border-subtle)"
              fillOpacity="0.45"
            />
          )}

          {m.tax > 0 && (
            <polygon
              points={dwlPoints}
              fill="var(--accent-primary)"
              fillOpacity="0.22"
              stroke="var(--accent-primary)"
              strokeWidth="1.5"
            />
          )}

          <line
            x1={padL}
            y1={pStarPx}
            x2={xStarPx}
            y2={pStarPx}
            stroke="var(--ink-secondary)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          <line
            x1={xStarPx}
            y1={pStarPx}
            x2={xStarPx}
            y2={padT + plotH}
            stroke="var(--ink-secondary)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          <line
            x1={mapX(sX1)}
            y1={mapY(sP1)}
            x2={mapX(sX2)}
            y2={mapY(sP2)}
            stroke="var(--ink-secondary)"
            strokeWidth="2"
          />
          <text
            x={mapX(sX2) - 4}
            y={mapY(sP2) - 6}
            fill="var(--ink-secondary)"
            fontSize="11"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            S
          </text>

          <line
            x1={mapX(dXAtMax)}
            y1={mapY(dPAtX1)}
            x2={mapX(dXAtMin)}
            y2={mapY(dPAtX2)}
            stroke="var(--ink-primary)"
            strokeWidth="2.2"
          />
          <text
            x={Math.min(W - padR - 2, mapX(dXAtMin) + 4)}
            y={Math.min(padT + plotH - 8, mapY(dPAtX2) - 8)}
            fill="var(--ink-primary)"
            fontSize="11"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            D(|ε|={elasticityMag.toFixed(1)})
          </text>

          {m.tax > 0 && (
            <motion.line
              initial={false}
              animate={{
                x1: xTaxPx,
                y1: pBuyerPx,
                x2: xTaxPx,
                y2: pSellerPx,
              }}
              transition={SPRING_FLUID}
              stroke="var(--accent-primary)"
              strokeWidth="2.4"
            />
          )}

          <motion.circle
            initial={false}
            animate={{ cx: xStarPx, cy: pStarPx }}
            transition={SPRING_FLUID}
            r="3.5"
            fill="var(--ink-primary)"
          />

          <text
            x={padL - 8}
            y={pStarPx + 3}
            fill="var(--ink-secondary)"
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
                fill="var(--ink-primary)"
                fontSize="10"
                fontFamily="var(--font-mono)"
                textAnchor="end"
              >
                pK
              </text>
              <text
                x={padL - 8}
                y={pSellerPx + 3}
                fill="var(--ink-secondary)"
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
            fill="var(--ink-secondary)"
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
              fill="var(--accent-primary)"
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
            fill="var(--ink-secondary)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            {pick(locale, "Quantity x", "Menge x")}
          </text>
          <text
            x={padL - 2}
            y={padT - 9}
            fill="var(--ink-secondary)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            {pick(locale, "Price p (€)", "Preis p (€)")}
          </text>
        </svg>
      </div>

      {/* Flache Kennzahlen-Leiste (keine verschachtelten Karten!) */}
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-4">
        <div>
          <dt className="text-xs text-[var(--ink-secondary)]">
            {pick(locale, "Consumer share", "Konsumentenlast")}
          </dt>
          <dd className="font-mono text-base font-semibold tabular-nums text-[var(--ink-primary)]">
            {m.consumerSharePct} %
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--ink-secondary)]">
            {pick(locale, "Producer share", "Produzentenlast")}
          </dt>
          <dd className="font-mono text-base font-semibold tabular-nums text-[var(--ink-secondary)]">
            {m.producerSharePct} %
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--ink-secondary)]">
            {pick(locale, "Quantity drop Δx", "Mengenrückgang Δx")}
          </dt>
          <dd className="font-mono text-base font-semibold tabular-nums text-[var(--ink-primary)]">
            -{m.deltaX}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--ink-secondary)]">
            {pick(locale, "Harberger DWL", "Wohlfahrtsverlust")}
          </dt>
          <dd className="font-mono text-base font-semibold tabular-nums text-[var(--accent-primary)]">
            {m.deadweightLoss} €
          </dd>
        </div>
      </dl>

      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
        {m.consumerSharePct >= 55
          ? pick(
              locale,
              `Because demand is relatively inelastic (|ε| = ${elasticityMag.toFixed(1)}), consumers bear ${m.consumerSharePct}% of the €${tax} tax wedge.`,
              `Da die Nachfrage relativ unelastisch ist (|ε| = ${elasticityMag.toFixed(1)}), tragen die Konsumenten ${m.consumerSharePct} % der ${tax}-€-Steuer.`
            )
          : pick(
              locale,
              `With elastic demand (|ε| = ${elasticityMag.toFixed(1)}), buyers evade easily — quantity drops by Δx = ${m.deltaX} and deadweight loss rises to ${m.deadweightLoss} €.`,
              `Bei elastischer Nachfrage (|ε| = ${elasticityMag.toFixed(1)}) weichen Käufer aus — die Menge sinkt um Δx = ${m.deltaX} und der Wohlfahrtsverlust steigt auf ${m.deadweightLoss} €.`
            )}
      </p>
    </div>
  );
}

function AmorosoRobinsonExplorer({ locale }: { locale: "en" | "de" }) {
  const [elasticityMag, setElasticityMag] = useState(2.0);
  const price = 80;
  const pt = useMemo(
    () => computeAmorosoRobinson({ price, elasticityMag }),
    [elasticityMag]
  );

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
    <div className="mt-6 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
          <SlidersHorizontal
            size={16}
            weight="regular"
            className="text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <span>
            {pick(
              locale,
              "Interactive model: Amoroso-Robinson marginal revenue (p = 80 €)",
              "Interaktives Modell: Amoroso-Robinson-Grenzumsatz (p = 80 €)"
            )}
          </span>
        </div>
        <span className="font-mono text-sm font-semibold tabular-nums text-[var(--accent-primary)]">
          R&apos;(x) = {pt.marginalRevenue} €
        </span>
      </div>

      <div className="mt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <label
            htmlFor="ar-elasticity-slider"
            className="text-[var(--ink-secondary)]"
          >
            {pick(locale, "Elasticity magnitude |ε|", "Elastizitätsbetrag |ε|")}
          </label>
          <span className="font-mono tabular-nums text-[var(--ink-primary)]">
            ε = {pt.elasticity.toFixed(2)} ·{" "}
            {pt.regime === "elastic"
              ? pick(locale, "Elastic (R' > 0)", "Elastisch (R' > 0)")
              : pt.regime === "unit_elastic"
                ? pick(locale, "Unit elastic (R' = 0)", "Einheitselastisch (R' = 0)")
                : pick(locale, "Inelastic (R' < 0)", "Unelastisch (R' < 0)")}
          </span>
        </div>
        <input
          id="ar-elasticity-slider"
          type="range"
          min={0.5}
          max={4.0}
          step={0.1}
          value={elasticityMag}
          onChange={(e) => setElasticityMag(Number(e.target.value))}
          className="mt-2 h-10 w-full cursor-pointer accent-[var(--accent-primary)]"
        />
      </div>

      <div className="mt-2 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
          <rect
            x={padL}
            y={padT}
            width={unitX - padL}
            height={plotH}
            fill="var(--highlight-bg)"
            fillOpacity="0.55"
          />
          <line
            x1={padL}
            y1={zeroY}
            x2={W - padR}
            y2={zeroY}
            stroke="var(--border-subtle)"
            strokeDasharray="4 3"
          />
          <line
            x1={unitX}
            y1={padT}
            x2={unitX}
            y2={padT + plotH}
            stroke="var(--feedback-warn)"
            strokeDasharray="3 3"
          />
          <path
            d={pathD}
            fill="none"
            stroke="var(--ink-primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <motion.circle
            initial={false}
            animate={{ cx: activeX, cy: activeY }}
            transition={SPRING_FLUID}
            r="5"
            fill="var(--accent-primary)"
            stroke="var(--bg-surface)"
            strokeWidth="1.5"
          />
          <text
            x={padL - 6}
            y={zeroY + 3}
            fill="var(--ink-secondary)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            0 €
          </text>
          <text
            x={unitX}
            y={padT + plotH + 16}
            fill="var(--accent-primary)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="middle"
          >
            |ε| = 1
          </text>
          <text
            x={W - padR}
            y={padT + plotH + 16}
            fill="var(--ink-secondary)"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="end"
          >
            |ε| = 4.0
          </text>
        </svg>
      </div>
    </div>
  );
}
