/**
 * Pure deterministic economic math engines for Dual-Coding interactive SVG diagrams
 * inside Microeconomics I (Mayer's Multimedia Principle).
 */

export interface TaxIncidenceResult {
  tax: number;
  demandSlope: number; // |dP/dX| for demand; larger = steeper = more inelastic
  supplySlope: number;
  xStar: number; // Pre-tax equilibrium quantity
  pStar: number; // Pre-tax equilibrium price
  xTax: number; // Post-tax equilibrium quantity
  deltaX: number; // Quantity contraction (x* - x_t)
  pBuyer: number; // Consumer price p_K
  pSeller: number; // Producer net price p_P
  consumerBurdenPerUnit: number;
  producerBurdenPerUnit: number;
  consumerSharePct: number;
  producerSharePct: number;
  taxRevenue: number;
  deadweightLoss: number; // Harberger triangle: 0.5 * t * deltaX
  pointElasticityMagnitude: number; // |ε| at pre-tax equilibrium
}

/**
 * Linear competitive market centered at (x* = 100, p* = 50):
 * - Supply: P_S(x) = pStar + b_S * (x - xStar) with b_S = 0.4
 * - Demand: P_D(x) = pStar - b_D * (x - xStar) where b_D = (pStar / xStar) / |ε|
 *
 * Varying |ε| rotates Demand around the exact pre-tax equilibrium (100, 50),
 * cleanly isolating how elasticity alone governs tax incidence & Harberger DWL!
 */
export function computeTaxIncidenceModel(params: {
  tax: number; // 0..24 €
  demandElasticityMag: number; // |ε| in [0.35, 3.0]
  supplySlope?: number;
}): TaxIncidenceResult {
  const xStar = 100;
  const pStar = 50;
  const bS = params.supplySlope ?? 0.4;
  const epsMag = Math.max(0.3, Math.min(3.5, params.demandElasticityMag));
  const bD = pStar / (xStar * epsMag); // since |ε| = (1/bD) * (p*/x*)
  const t = Math.max(0, Math.min(24, params.tax));

  const rawDeltaX = t / (bD + bS);
  const deltaX = Math.min(xStar * 0.92, rawDeltaX);
  const xTax = xStar - deltaX;

  const pBuyer = pStar + bD * deltaX;
  const pSeller = pStar - bS * deltaX;

  const consumerBurdenPerUnit = pBuyer - pStar;
  const producerBurdenPerUnit = pStar - pSeller;
  const totalUnitBurden = consumerBurdenPerUnit + producerBurdenPerUnit;

  const consumerSharePct =
    totalUnitBurden > 0
      ? Math.round((consumerBurdenPerUnit / totalUnitBurden) * 100)
      : Math.round((bD / (bD + bS)) * 100);
  const producerSharePct = 100 - consumerSharePct;

  const taxRevenue = Math.round(t * xTax * 10) / 10;
  const deadweightLoss = Math.round(0.5 * t * deltaX * 10) / 10;

  return {
    tax: t,
    demandSlope: bD,
    supplySlope: bS,
    xStar,
    pStar,
    xTax: Math.round(xTax * 10) / 10,
    deltaX: Math.round(deltaX * 10) / 10,
    pBuyer: Math.round(pBuyer * 10) / 10,
    pSeller: Math.round(pSeller * 10) / 10,
    consumerBurdenPerUnit: Math.round(consumerBurdenPerUnit * 10) / 10,
    producerBurdenPerUnit: Math.round(producerBurdenPerUnit * 10) / 10,
    consumerSharePct,
    producerSharePct,
    taxRevenue,
    deadweightLoss,
    pointElasticityMagnitude: Math.round(epsMag * 100) / 100,
  };
}

export interface AmorosoRobinsonPoint {
  price: number;
  elasticity: number; // negative e.g. -2.0
  marginalRevenue: number;
  regime: "elastic" | "unit_elastic" | "inelastic";
}

export function computeAmorosoRobinson(params: {
  price: number;
  elasticityMag: number; // |ε| in [0.4, 4.0]
}): AmorosoRobinsonPoint {
  const epsMag = Math.max(0.4, Math.min(4.0, params.elasticityMag));
  const elasticity = -epsMag;
  const marginalRevenue =
    Math.round(params.price * (1 + 1 / elasticity) * 10) / 10;

  let regime: "elastic" | "unit_elastic" | "inelastic" = "elastic";
  if (Math.abs(epsMag - 1) < 0.04) regime = "unit_elastic";
  else if (epsMag < 1) regime = "inelastic";

  return {
    price: params.price,
    elasticity: Math.round(elasticity * 100) / 100,
    marginalRevenue,
    regime,
  };
}
