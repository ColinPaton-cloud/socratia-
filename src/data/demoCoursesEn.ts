import type { Course } from "@/types/learning";

/**
 * English counterpart of the two university-grade Economics & Competition Law demo courses.
 * IDs match DEMO_COURSES (German) 1:1 so switching EN <-> DE preserves all FSRS cards,
 * BKT P(known) mastery states, and exam history instantaneously without data loss.
 */

export const DEMO_COURSES_EN: Course[] = [
  {
    id: "mikro-1",
    title: "Microeconomics I",
    subtitle: "Price Elasticity, Marginal Revenue & Tax Incidence",
    semester: "Fall · Economics Core",
    profile: "quantitative",
    isDemo: true,
    createdAt: "2026-10-15T09:00:00.000Z",
    concepts: [
      {
        id: "mikro-c-elastizitaet",
        courseId: "mikro-1",
        title: "Own-Price Elasticity of Demand",
        passageId: "mikro-p1",
        relatedConceptIds: ["mikro-c-amoroso", "mikro-c-inzidenz"],
      },
      {
        id: "mikro-c-amoroso",
        courseId: "mikro-1",
        title: "Amoroso–Robinson Relation",
        passageId: "mikro-p2",
        relatedConceptIds: ["mikro-c-elastizitaet", "mikro-c-inzidenz"],
      },
      {
        id: "mikro-c-inzidenz",
        courseId: "mikro-1",
        title: "Tax Incidence & Deadweight Loss",
        passageId: "mikro-p3",
        relatedConceptIds: ["mikro-c-elastizitaet", "mikro-c-amoroso"],
      },
    ],
    chunks: [
      {
        id: "mikro-p1",
        order: 1,
        pageNumber: 1,
        sectionLabel: "Section 1 · p. 1",
        heading: "1. Own-Price Elasticity of Demand",
        conceptId: "mikro-c-elastizitaet",
        conceptTitle: "Own-Price Elasticity of Demand",
        content: `The **own-price elasticity of demand** measures the relative change in quantity demanded $x$ resulting from a marginal relative change in the good's own price $p$. Because it is defined as the ratio of two percentage changes, it is completely **dimensionless** (independent of currency or quantity units):

$$\\varepsilon_{x,p} = \\frac{\\partial x}{\\partial p} \\cdot \\frac{p}{x} \\approx \\frac{\\Delta x / x}{\\Delta p / p}$$

For ordinary goods, the demand curve slopes downward ($\\frac{\\partial x}{\\partial p} < 0$), so $\\varepsilon_{x,p}$ is negative. Pricing decisions hinge on the magnitude $|\\varepsilon_{x,p}|$: when quantity reacts more than proportionally ($|\\varepsilon_{x,p}| > 1$), demand is **elastic**; when quantity reacts less than proportionally ($|\\varepsilon_{x,p}| < 1$), demand is **inelastic**. The availability of close substitutes generally increases elasticity in magnitude.`,
        keyTerms: [
          "own-price elasticity",
          "dimensionless",
          "elastic demand",
          "inelastic demand",
          "substitutes",
        ],
        structureView: {
          kind: "comparison_matrix",
          title: "Comparison Matrix: Elastic vs. Inelastic Demand",
          summary:
            "Structured contrast of quantity and revenue effects following a price increase (Mayer's knowledge structures).",
          leftHeader: "Elastic (|ε| > 1)",
          rightHeader: "Inelastic (|ε| < 1)",
          rows: [
            {
              criterion: "Quantity response to +10% price",
              leftValue: "Quantity demanded falls by more than 10%",
              rightValue: "Quantity demanded falls by less than 10%",
            },
            {
              criterion: "Effect on total revenue R = p · x",
              leftValue: "Revenue decreases (quantity effect dominates)",
              rightValue: "Revenue increases (price effect dominates)",
            },
            {
              criterion: "Typical determinants",
              leftValue: "Many close substitutes, luxury goods, long horizon",
              rightValue: "Few substitutes, necessities, short horizon",
            },
          ],
        },
        inlineRecall: {
          id: "mikro-p1-inline",
          conceptId: "mikro-c-elastizitaet",
          question:
            "Why is price elasticity dimensionless, and what happens to total revenue after a price increase when $|\\varepsilon| = 0.4$?",
          answer:
            "Units cancel out in the ratio of relative changes. When $|\\varepsilon| = 0.4$ (inelastic), the positive price effect outweighs the smaller drop in quantity — total revenue rises.",
        },
      },
      {
        id: "mikro-p2",
        order: 2,
        pageNumber: 3,
        sectionLabel: "Section 2 · p. 3",
        heading: "2. Marginal Revenue & Amoroso–Robinson Relation",
        conceptId: "mikro-c-amoroso",
        conceptTitle: "Amoroso–Robinson Relation",
        content: `A firm with market power faces a downward-sloping inverse demand curve $p(x)$. Total revenue is $R(x) = p(x) \\cdot x$. Differentiating revenue with respect to output $x$ via the product rule and factoring out $p(x)$ yields the **Amoroso–Robinson relation**:

$$R'(x) = p(x) + x \\cdot \\frac{\\partial p}{\\partial x} = p(x) \\cdot \\left(1 + \\frac{1}{\\varepsilon_{x,p}}\\right)$$

A key causal implication follows directly: **marginal revenue** $R'(x)$ is positive if and only if demand is elastic ($\\varepsilon_{x,p} < -1$). At the **revenue maximum**, $R'(x) = 0$, which occurs strictly at $\\varepsilon_{x,p} = -1$. Consequently, a profit-maximizing monopolist facing positive marginal cost ($C'(x) > 0$) via $R'(x) = C'(x)$ will never operate on the inelastic portion of the demand curve.`,
        keyTerms: [
          "Amoroso–Robinson relation",
          "marginal revenue",
          "revenue maximum",
          "monopolist",
          "marginal cost",
        ],
        structureView: {
          kind: "causal_chain",
          title: "Causal Chain: Why a Monopolist Produces in the Elastic Region",
          summary:
            "Logical derivation from positive marginal cost to the elasticity constraint.",
          nodes: [
            {
              id: "ar-1",
              title: "Positive Marginal Cost",
              detail: "Producing an additional unit incurs positive cost: C'(x) > 0.",
              relationToNext: "requires at profit optimum",
            },
            {
              id: "ar-2",
              title: "Positive Marginal Revenue",
              detail: "Profit maximization requires R'(x) = C'(x) > 0.",
              relationToNext: "substitute into Amoroso–Robinson",
            },
            {
              id: "ar-3",
              title: "Bracket Term > 0",
              detail: "1 + 1/ε > 0 holds only for ε < -1 (elastic region).",
            },
          ],
        },
        inlineRecall: {
          id: "mikro-p2-inline",
          conceptId: "mikro-c-amoroso",
          question:
            "What exact value of price elasticity $\\varepsilon$ prevails at the revenue maximum $R'(x) = 0$?",
          answer:
            "At the revenue maximum, $1 + 1/\\varepsilon = 0$, so strictly $\\varepsilon = -1$ (unit-elastic point).",
        },
      },
      {
        id: "mikro-p3",
        order: 3,
        pageNumber: 6,
        sectionLabel: "Section 3 · p. 6",
        heading: "3. Unit Tax, Tax Incidence & Deadweight Loss",
        conceptId: "mikro-c-inzidenz",
        conceptTitle: "Tax Incidence & Deadweight Loss",
        content: `When the government levies a **unit tax** $t$ per unit sold, a wedge opens between the buyer price $p_K$ and seller price $p_P$ such that $p_K - p_P = t$. Crucially, **economic tax incidence** (who truly bears the burden) does not depend on statutory liability, but on relative elasticities: the **more inelastic side of the market** has fewer alternatives and bears the larger share of the tax burden.

Because equilibrium quantity falls from $x^*$ to $x_t$ ($\\Delta x = x^* - x_t$), mutually beneficial trades vanish. Under linear curves, the resulting **deadweight loss** (Harberger triangle) is:

$$\\text{DWL} = \\frac{1}{2} \\cdot t \\cdot \\Delta x$$

The more elastic supply and demand are, the more sharply quantity $\\Delta x$ contracts and the larger the social deadweight loss becomes.`,
        keyTerms: [
          "unit tax",
          "tax incidence",
          "more inelastic side",
          "deadweight loss",
          "Harberger triangle",
        ],
        structureView: {
          kind: "causal_chain",
          title: "Causal Chain: Introducing a Unit Tax t",
          summary:
            "From tax wedge to quantity contraction, incidence distribution, and efficiency loss.",
          nodes: [
            {
              id: "st-1",
              title: "Tax Wedge t",
              detail: "Gap between buyer price and seller net price: p_K - p_P = t.",
              relationToNext: "crowds out marginal trades",
            },
            {
              id: "st-2",
              title: "Quantity Contraction Δx",
              detail: "Equilibrium quantity drops from x* to x_t; inelastic side bears main burden.",
              relationToNext: "creates efficiency loss",
            },
            {
              id: "st-3",
              title: "Deadweight Loss (DWL)",
              detail: "Lost consumer and producer surplus: DWL = 0.5 · t · Δx.",
            },
          ],
        },
        inlineRecall: {
          id: "mikro-p3-inline",
          conceptId: "mikro-c-inzidenz",
          question:
            "Who bears the majority of a tobacco excise tax on strongly inelastic demand, even if manufacturers legally remit the tax?",
          answer:
            "Consumers bear most of the economic burden because their demand is inelastic and they cannot easily substitute away — regardless of statutory remittance by producers.",
        },
      },
    ],
    tasks: [
      {
        id: "mikro-task-elastizitaet",
        courseId: "mikro-1",
        conceptId: "mikro-c-elastizitaet",
        conceptTitle: "Own-Price Elasticity of Demand",
        passageId: "mikro-p1",
        profile: "quantitative",
        title: "Compute Price Elasticity from Price & Quantity Changes",
        prompt:
          "A campus café raises the price of filter coffee from €2.00 to €2.20. Daily quantity demanded falls from 200 cups to 150 cups. Calculate the own-price elasticity $\\varepsilon_{x,p}$ (point elasticity using the initial values).",
        modelSolution:
          "Relative price change: Δp/p = (2.20 - 2.00) / 2.00 = +0.10 (+10%). Relative quantity change: Δx/x = (150 - 200) / 200 = -0.25 (-25%). Ratio: ε_{x,p} = -0.25 / 0.10 = -2.5 (dimensionless, elastic demand).",
        forbiddenAnswerTokens: ["-2,5", "-2.5", "-5/2", "minus 2.5", "minus 2,5"],
        analogousMiniExample:
          "Analogous mini-example: If a ticket price increases from €10 to €12 (+20%) and demand falls from 100 to 70 (-30%), then ε = -0.30 / 0.20 = -1.5.",
        transferControlTask: {
          prompt:
            "Transfer Control Task: The price of a campus snack rises from €4.00 to €4.40 (+10%). Daily demand drops from 100 to 85 units. Compute the new price elasticity $\\varepsilon_{x,p}$.",
          quantitativeCheck: {
            expectedValue: -1.5,
            tolerance: 0.05,
            acceptedUnits: [],
            unitRequired: false,
            signMatters: true,
          },
          modelAnswer: "ε_{x,p} = (-15/100) / (0.40/4.00) = -0.15 / 0.10 = -1.5.",
        },
        quantitativeCheck: {
          expectedValue: -2.5,
          tolerance: 0.05,
          acceptedUnits: [],
          unitRequired: false,
          signMatters: true,
          intermediateSteps: [
            {
              id: "step-dp",
              label: "Relative price change (+0.10 or 10%)",
              expectedValue: 0.1,
              tolerance: 0.01,
              hintKeyword: "0.1",
            },
            {
              id: "step-dx",
              label: "Relative quantity change (-0.25 or -25%)",
              expectedValue: -0.25,
              tolerance: 0.01,
              hintKeyword: "-0.25",
            },
          ],
        },
        workedExampleSteps: [
          {
            stepNumber: 1,
            title: "Determine the relative price change",
            body: "Initial price $p_0 = 2.00\\,€$, new price $p_1 = 2.20\\,€$. Thus $\\frac{\\Delta p}{p_0} = \\frac{0.20}{2.00} = +0.10$ (+10%).",
          },
          {
            stepNumber: 2,
            title: "Determine the relative quantity change",
            body: "Initial quantity $x_0 = 200$, new quantity $x_1 = 150$. Thus $\\frac{\\Delta x}{x_0} = \\frac{-50}{200} = -0.25$ (-25%).",
            selfExplanationQuestion:
              "Why do we divide by 200 rather than 150 in Step 2, and why is the negative sign essential?",
            selfExplanationExpectedKeywords: [
              "initial",
              "baseline",
              "base",
              "drop",
              "decrease",
              "inverse",
              "opposite",
              "fall",
            ],
            selfExplanationModelAnswer:
              "Point elasticity anchors percentage changes to the initial values (p0, x0). The minus sign encodes the inverse movement: quantity falls when price rises.",
          },
          {
            stepNumber: 3,
            title: "Form the ratio and classify demand",
            body: "Substitute into $\\varepsilon_{x,p} = \\frac{\\Delta x / x_0}{\\Delta p / p_0}$ and check whether $|\\varepsilon| > 1$ (elastic) or $< 1$ (inelastic).",
          },
        ],
        completionSteps: [
          {
            stepNumber: 1,
            title: "Relative price change (given)",
            prompt: "Step 1 from initial values:",
            prefilled: "Δp / p₀ = (2.20 - 2.00) / 2.00 = +0.10 (+10%)",
            isBlank: false,
          },
          {
            stepNumber: 2,
            title: "Complete the relative quantity change",
            prompt: "Compute Δx / x₀ as a signed decimal:",
            isBlank: true,
            expectedAnswer: "-0.25",
            quantitativeCheck: {
              expectedValue: -0.25,
              tolerance: 0.01,
              acceptedUnits: [],
              unitRequired: false,
              signMatters: true,
            },
          },
          {
            stepNumber: 3,
            title: "Compute own-price elasticity",
            prompt: "Form the ratio ε_{x,p} = (Δx / x₀) / (Δp / p₀):",
            isBlank: true,
            expectedAnswer: "-2.5",
            quantitativeCheck: {
              expectedValue: -2.5,
              tolerance: 0.05,
              acceptedUnits: [],
              unitRequired: false,
              signMatters: true,
            },
          },
        ],
        conceptualHint:
          "Check Section 1 · p. 1 for the definition of own-price elasticity as the ratio of relative quantity change (numerator) to relative price change (denominator).",
        methodHint:
          "Compute Δx/x₀ and Δp/p₀ separately relative to the initial values (200 cups and €2.00), keeping the negative sign for the quantity drop.",
      },
      {
        id: "mikro-task-amoroso",
        courseId: "mikro-1",
        conceptId: "mikro-c-amoroso",
        conceptTitle: "Amoroso–Robinson Relation",
        passageId: "mikro-p2",
        profile: "quantitative",
        title: "Marginal Revenue via the Amoroso–Robinson Relation",
        prompt:
          "A software vendor sells licenses at price $p = 80\\,€$. At this point, the own-price elasticity of demand is $\\varepsilon_{x,p} = -2$. Compute marginal revenue $R'(x)$ in €.",
        modelSolution:
          "Using R'(x) = p · (1 + 1/ε): R'(x) = €80 · (1 + 1/(-2)) = €80 · (1 - 0.5) = €80 · 0.5 = 40 €.",
        forbiddenAnswerTokens: ["40 €", "40€", "€40", "40 euro", "40"],
        analogousMiniExample:
          "Analogous mini-example: At p = €100 and ε = -4, the bracket equals (1 + 1/(-4)) = 0.75, yielding R'(x) = €100 · 0.75 = €75.",
        transferControlTask: {
          prompt:
            "Transfer Control Task: At price $p = 60\\,€$, elasticity is $\\varepsilon_{x,p} = -3$. What is marginal revenue $R'(x)$ in €?",
          quantitativeCheck: {
            expectedValue: 40,
            tolerance: 0.2,
            acceptedUnits: ["€", "eur", "euro"],
            unitRequired: true,
            signMatters: true,
          },
          modelAnswer: "R'(x) = 60 € · (1 - 1/3) = 60 € · (2/3) = 40 €.",
        },
        quantitativeCheck: {
          expectedValue: 40,
          tolerance: 0.2,
          acceptedUnits: ["€", "eur", "euro"],
          unitRequired: true,
          signMatters: true,
        },
        workedExampleSteps: [
          {
            stepNumber: 1,
            title: "Set up the Amoroso–Robinson relation",
            body: "From Section 2 · p. 3, $R'(x) = p(x) \\cdot \\left(1 + \\frac{1}{\\varepsilon_{x,p}}\\right)$.",
          },
          {
            stepNumber: 2,
            title: "Evaluate the bracket with negative ε",
            body: "For $\\varepsilon = -2$, the fraction $\\frac{1}{-2} = -0.5$, giving $1 - 0.5 = 0.5$ inside the parentheses.",
            selfExplanationQuestion:
              "Why is marginal revenue R'(x) strictly lower than the market price p = €80 here?",
            selfExplanationExpectedKeywords: [
              "lower",
              "cut",
              "previous",
              "existing",
              "all",
              "downward",
              "units",
              "market power",
            ],
            selfExplanationModelAnswer:
              "To sell one additional unit along a downward-sloping demand curve, the firm must lower the price on all previously sold units as well.",
          },
        ],
        completionSteps: [
          {
            stepNumber: 1,
            title: "Formula setup (given)",
            prompt: "Amoroso–Robinson relation:",
            prefilled: "R'(x) = p · (1 + 1 / ε_{x,p}) with p = 80 € and ε = -2",
            isBlank: false,
          },
          {
            stepNumber: 2,
            title: "Calculate marginal revenue with unit",
            prompt: "Compute R'(x) including the currency unit (€):",
            isBlank: true,
            expectedAnswer: "40 €",
            quantitativeCheck: {
              expectedValue: 40,
              tolerance: 0.2,
              acceptedUnits: ["€", "eur", "euro"],
              unitRequired: true,
              signMatters: true,
            },
          },
        ],
        conceptualHint:
          "Use the Amoroso–Robinson relation in Section 2 · p. 3 linking price p and elasticity ε directly to marginal revenue R'(x).",
        methodHint:
          "Watch the negative sign of ε = -2 inside 1/ε, and remember to include the currency unit (€).",
      },
      {
        id: "mikro-task-inzidenz",
        courseId: "mikro-1",
        conceptId: "mikro-c-inzidenz",
        conceptTitle: "Tax Incidence & Deadweight Loss",
        passageId: "mikro-p3",
        profile: "quantitative",
        title: "Compute the Harberger Triangle (Deadweight Loss)",
        prompt:
          "A unit tax of $t = 6\\,€$ per unit reduces equilibrium quantity traded from 120 units to 70 units. Compute the resulting deadweight loss (DWL) in €.",
        modelSolution:
          "Quantity drop Δx = 120 - 70 = 50 units. With DWL = 0.5 · t · Δx, we get DWL = 0.5 · €6 · 50 = 150 €.",
        forbiddenAnswerTokens: ["150 €", "150€", "€150", "150 euro", "150"],
        analogousMiniExample:
          "Analogous mini-example: With t = €4 and a quantity drop Δx = 20 units, DWL = 0.5 · €4 · 20 = €40.",
        transferControlTask: {
          prompt:
            "Transfer Control Task: A tax of $t = 4\\,€$ reduces quantity from 90 units to 60 units. What is the deadweight loss (DWL) in €?",
          quantitativeCheck: {
            expectedValue: 60,
            tolerance: 0.5,
            acceptedUnits: ["€", "eur", "euro"],
            unitRequired: true,
            signMatters: true,
          },
          modelAnswer: "Δx = 30 units; DWL = 0.5 · 4 € · 30 = 60 €.",
        },
        quantitativeCheck: {
          expectedValue: 150,
          tolerance: 0.5,
          acceptedUnits: ["€", "eur", "euro"],
          unitRequired: true,
          signMatters: true,
        },
        workedExampleSteps: [
          {
            stepNumber: 1,
            title: "Find the quantity contraction Δx",
            body: "Equilibrium quantity drops from $x^* = 120$ to $x_t = 70$, so $\\Delta x = 50$ units.",
          },
          {
            stepNumber: 2,
            title: "Apply the Harberger triangle formula",
            body: "From Section 3 · p. 6, the triangle area is $\\text{DWL} = \\frac{1}{2} \\cdot t \\cdot \\Delta x$.",
            selfExplanationQuestion:
              "Why does the factor 1/2 appear in the deadweight loss formula?",
            selfExplanationExpectedKeywords: [
              "triangle",
              "linear",
              "area",
              "wedge",
            ],
            selfExplanationModelAnswer:
              "Between linear supply and demand curves, the lost surplus forms a triangle of height t and base Δx.",
          },
        ],
        completionSteps: [
          {
            stepNumber: 1,
            title: "Quantity contraction (given)",
            prompt: "Difference in equilibrium quantities:",
            prefilled: "Δx = 120 - 70 = 50 units",
            isBlank: false,
          },
          {
            stepNumber: 2,
            title: "Compute deadweight loss in €",
            prompt: "Compute DWL = 0.5 · t · Δx including unit (€):",
            isBlank: true,
            expectedAnswer: "150 €",
            quantitativeCheck: {
              expectedValue: 150,
              tolerance: 0.5,
              acceptedUnits: ["€", "eur", "euro"],
              unitRequired: true,
              signMatters: true,
            },
          },
        ],
        conceptualHint:
          "Use the triangle area formula in Section 3 · p. 6 combining unit tax t and quantity drop Δx.",
        methodHint:
          "First find Δx = x* - x_t, then multiply by 0.5 and the tax rate t (don't forget €).",
      },
    ],
    examQuestions: [
      {
        id: "mikro-exam-1",
        courseId: "mikro-1",
        conceptId: "mikro-c-elastizitaet",
        conceptTitle: "Own-Price Elasticity of Demand",
        passageId: "mikro-p1",
        profile: "quantitative",
        title: "Transfer Check: Point Elasticity & Revenue Impact",
        prompt:
          "The price of a digital textbook is cut from €25 to €20 (-20%). Sales rise from 400 to 520 copies (+30%). Calculate the own-price elasticity $\\varepsilon_{x,p}$ (dimensionless, including sign).",
        quantitativeCheck: {
          expectedValue: -1.5,
          tolerance: 0.05,
          acceptedUnits: [],
          unitRequired: false,
          signMatters: true,
        },
        referenceExplanation:
          "Relative quantity change: $+120 / 400 = +0.30$. Relative price change: $-5 / 25 = -0.20$. Hence $\\varepsilon_{x,p} = +0.30 / (-0.20) = -1.5$ (elastic, total revenue increases).",
      },
      {
        id: "mikro-exam-2",
        courseId: "mikro-1",
        conceptId: "mikro-c-amoroso",
        conceptTitle: "Amoroso–Robinson Relation",
        passageId: "mikro-p2",
        profile: "quantitative",
        title: "Transfer Check: Monopoly Marginal Revenue",
        prompt:
          "A vendor charges $p = 120\\,€$ at a local price elasticity of $\\varepsilon_{x,p} = -4$. Calculate marginal revenue $R'(x)$ in €.",
        quantitativeCheck: {
          expectedValue: 90,
          tolerance: 0.5,
          acceptedUnits: ["€", "eur", "euro"],
          unitRequired: true,
          signMatters: true,
        },
        referenceExplanation:
          "$R'(x) = 120\\,€ \\cdot (1 + 1/(-4)) = 120\\,€ \\cdot 0.75 = 90\\,€$.",
      },
      {
        id: "mikro-exam-3",
        courseId: "mikro-1",
        conceptId: "mikro-c-inzidenz",
        conceptTitle: "Tax Incidence & Deadweight Loss",
        passageId: "mikro-p3",
        profile: "quantitative",
        title: "Transfer Check: Deadweight Loss of a Unit Tax",
        prompt:
          "A new carbon levy of $t = 8\\,€$ per unit reduces quantity traded from 500 units to 450 units. Calculate the deadweight loss (DWL) in €.",
        quantitativeCheck: {
          expectedValue: 200,
          tolerance: 1,
          acceptedUnits: ["€", "eur", "euro"],
          unitRequired: true,
          signMatters: true,
        },
        referenceExplanation:
          "$\\Delta x = 500 - 450 = 50$ units. $\\text{DWL} = 0.5 \\cdot 8\\,€ \\cdot 50 = 200\\,€$.",
      },
    ],
  },

  {
    id: "wrecht-1",
    title: "Competition Law & Antitrust",
    subtitle: "Cartel Prohibition (Art. 101 TFEU / § 1 GWB) & Market Order",
    semester: "Fall · Law & Economics",
    profile: "argumentative",
    isDemo: true,
    createdAt: "2026-10-16T09:00:00.000Z",
    concepts: [
      {
        id: "recht-c-kartell",
        courseId: "wrecht-1",
        title: "Cartel Prohibition Elements",
        passageId: "recht-p1",
        relatedConceptIds: ["recht-c-freistellung"],
      },
      {
        id: "recht-c-freistellung",
        courseId: "wrecht-1",
        title: "Exemption & Efficiency Defense (Art. 101(3))",
        passageId: "recht-p2",
        relatedConceptIds: ["recht-c-kartell"],
      },
    ],
    chunks: [
      {
        id: "recht-p1",
        order: 1,
        pageNumber: 1,
        sectionLabel: "Section 1 · p. 1",
        heading: "1. Core Prohibition of Cartels (Art. 101(1) TFEU / § 1 GWB)",
        conceptId: "recht-c-kartell",
        conceptTitle: "Cartel Prohibition Elements",
        content: `Under **Art. 101(1) TFEU** (and domestically **§ 1 GWB**), all agreements between undertakings, decisions by associations of undertakings, and **concerted practices** are prohibited if they have as their **object or effect** the prevention, restriction, or distortion of competition.

Crucially, competition law applies a broad **functional concept of undertaking**: any entity engaged in economic activity qualifies, regardless of legal status or profit motive. Nor is a written contract required — even an informal exchange of future price lists ("Gentlemen's Agreement") qualifies as a concerted practice because it removes strategic market uncertainty. Legal consequences include automatic **voidness** (Art. 101(2) TFEU / § 134 BGB) and substantial administrative fines.`,
        keyTerms: [
          "Art. 101 TFEU",
          "concerted practices",
          "object or effect",
          "functional undertaking",
          "voidness",
        ],
        structureView: {
          kind: "causal_chain",
          title: "Analytical Framework: Cartel Prohibition under Art. 101(1)",
          summary:
            "Systematic legal & economic test from undertaking coordination to legal consequence.",
          nodes: [
            {
              id: "rw-1",
              title: "Undertakings & Coordination",
              detail:
                "At least two independent undertakings; agreement, decision, or concerted practice.",
              relationToNext: "leads to",
            },
            {
              id: "rw-2",
              title: "Restriction of Competition",
              detail:
                "By object (e.g., price fixing) or appreciable anticompetitive effect.",
              relationToNext: "triggers (absent exemption)",
            },
            {
              id: "rw-3",
              title: "Legal Consequence",
              detail:
                "Prohibition, automatic civil voidness (Art. 101(2)), and antitrust fines.",
            },
          ],
        },
        inlineRecall: {
          id: "recht-p1-inline",
          conceptId: "recht-c-kartell",
          question:
            "Does an oral exchange of upcoming list prices without any signed contract violate Art. 101(1) TFEU?",
          answer:
            "Yes. Art. 101(1) explicitly captures informal concerted practices because sharing future pricing intentions artificially removes strategic market uncertainty.",
        },
      },
      {
        id: "recht-p2",
        order: 2,
        pageNumber: 4,
        sectionLabel: "Section 2 · p. 4",
        heading: "2. Hardcore Restrictions vs. Exemption (Art. 101(3) TFEU)",
        conceptId: "recht-c-freistellung",
        conceptTitle: "Exemption & Efficiency Defense (Art. 101(3))",
        content: `Not every horizontal cooperation harms welfare. **Art. 101(3) TFEU** (parallel to § 2(1) GWB) provides a legal **exemption** when four cumulative criteria are met: (1) **efficiency gains** in production or technical progress, (2) a **fair share for consumers**, (3) **indispensability** of the restriction, and (4) **no elimination of residual competition**.

For **hardcore restrictions** (price fixing, output quotas, market sharing), restriction by object is presumed; an efficiency defense almost always fails on consumer pass-on and indispensability. Joint R&D agreements, by contrast, can qualify.`,
        keyTerms: [
          "exemption",
          "Art. 101(3) TFEU",
          "efficiency gains",
          "fair share for consumers",
          "indispensability",
          "hardcore restrictions",
        ],
        structureView: {
          kind: "comparison_matrix",
          title: "Comparison Matrix: Hardcore Cartel vs. R&D Cooperation",
          summary:
            "Legal and economic boundary between by-object cartels and exemptible collaboration.",
          leftHeader: "Hardcore Cartel (Price/Quota)",
          rightHeader: "R&D Cooperation (Art. 101(3))",
          rows: [
            {
              criterion: "Competitive impact",
              leftValue: "By-object restriction with no efficiency rationale",
              rightValue: "Potential innovation & cost efficiencies",
            },
            {
              criterion: "Consumer benefit",
              leftValue: "Typically negative (higher prices, less choice)",
              rightValue: "Positive if better or novel products emerge",
            },
            {
              criterion: "Exemption prospect",
              leftValue: "Virtually excluded in practice",
              rightValue: "Viable if indispensable & residual competition remains",
            },
          ],
        },
        inlineRecall: {
          id: "recht-p2-inline",
          conceptId: "recht-c-freistellung",
          question:
            "Which four cumulative conditions must be met for an exemption under Art. 101(3) TFEU?",
          answer:
            "1. Efficiency gains, 2. fair share for consumers, 3. indispensability of the restriction, and 4. no elimination of residual competition.",
        },
      },
    ],
    tasks: [
      {
        id: "recht-task-kartell",
        courseId: "wrecht-1",
        conceptId: "recht-c-kartell",
        conceptTitle: "Cartel Prohibition Elements",
        passageId: "recht-p1",
        profile: "argumentative",
        title: "Case Analysis: Informal Price-List Exchange",
        prompt:
          "Two mid-sized building-supply wholesalers orally share their planned Q3 price increases at a trade conference without signing any contract. Evaluate the case structurally with a clear thesis, statutory evidence from the script, and a plausible counterargument by the firms.",
        modelSolution:
          "Thesis: The exchange violates Art. 101(1) TFEU / § 1 GWB. Evidence: Informal concerted practices require no written contract; sharing future prices restricts competition by object. Counterargument: Claiming mere non-binding market information exchange fails because strategic uncertainty is eliminated.",
        forbiddenAnswerTokens: ["automatic voidness without written contract"],
        analogousMiniExample:
          "Structural analogy: Lead with (1) a testable legal thesis, (2) subsumption under one exact statutory element from Section 1 · p. 1, and (3) rebuttal of a likely defense.",
        transferControlTask: {
          prompt:
            "Transfer Control Task: Suppose the two wholesalers instead exchanged only publicly available historical sales statistics from last year. Does your assessment under Art. 101(1) change? Explain concisely.",
          expectedKeywords: [
            "historical",
            "public",
            "uncertainty",
            "no",
            "competition",
          ],
          modelAnswer:
            "Purely historical, publicly accessible data generally does not eliminate uncertainty about future pricing — a violation is typically absent.",
        },
        workedExampleSteps: [
          {
            stepNumber: 1,
            title: "Lead with a clear thesis",
            body: "Legal reasoning opens with a clear claim rather than vague intuition: *The oral exchange likely violates Art. 101(1) TFEU.*",
          },
          {
            stepNumber: 2,
            title: "Statutory anchor & subsumption",
            body: "Section 1 · p. 1 establishes that informal **concerted practices** are covered alongside formal contracts.",
            selfExplanationQuestion:
              "From an economics perspective, why is knowing a rival's future prices enough to harm competition even without a legally binding contract?",
            selfExplanationExpectedKeywords: [
              "uncertainty",
              "coordinate",
              "align",
              "risk",
              "price",
            ],
            selfExplanationModelAnswer:
              "It removes strategic uncertainty about rival behavior, allowing firms to raise prices in parallel with minimal risk of being undercut.",
          },
        ],
        completionSteps: [
          {
            stepNumber: 1,
            title: "Statutory anchor (given)",
            prompt: "Applicable legal norm:",
            prefilled:
              "Art. 101(1) TFEU prohibits concerted practices between undertakings.",
            isBlank: false,
          },
          {
            stepNumber: 2,
            title: "Add counterargument & rebuttal",
            prompt:
              "What defense might the firms raise (e.g., no written contract), and how do you rebut it using Section 1 · p. 1?",
            isBlank: true,
            expectedKeywords: [
              "concerted",
              "informal",
              "written",
              "uncertainty",
            ],
          },
        ],
        conceptualHint:
          "Check Section 1 · p. 1 for the three forms of coordinated conduct — is a written contract required?",
        methodHint:
          "Structure your response into 4 explicit elements: (1) Thesis, (2) Statutory evidence from Art. 101(1), (3) Firms' counterargument, and (4) Script citation.",
      },
    ],
    examQuestions: [
      {
        id: "recht-exam-1",
        courseId: "wrecht-1",
        conceptId: "recht-c-kartell",
        conceptTitle: "Cartel Prohibition Elements",
        passageId: "recht-p1",
        profile: "argumentative",
        title: "No-AI Exam Question: Informal Price Coordination",
        prompt:
          "Explain without any assistance (1) why an informal Gentlemen's Agreement falls under Art. 101(1) TFEU / § 1 GWB and (2) what legal consequences a violation triggers.",
        rubricChecklist: [
          {
            id: "r1",
            criterion: "Concerted practice / no written contract required",
            expectedKeywords: [
              "concerted",
              "informal",
              "written",
              "oral",
              "abgestimmt",
              "formlos",
            ],
          },
          {
            id: "r2",
            criterion: "Restriction of competition (object/effect or uncertainty)",
            expectedKeywords: [
              "competition",
              "object",
              "effect",
              "uncertainty",
              "wettbewerb",
            ],
          },
          {
            id: "r3",
            criterion: "Legal consequence named (voidness / fines)",
            expectedKeywords: [
              "void",
              "fine",
              "invalid",
              "nichtig",
              "bußgeld",
            ],
          },
        ],
        referenceExplanation:
          "Art. 101(1) TFEU explicitly covers informal concerted practices alongside contracts whenever they have the object or effect of restricting competition. Violations trigger automatic civil voidness (Art. 101(2)) and potential fines.",
      },
      {
        id: "recht-exam-2",
        courseId: "wrecht-1",
        conceptId: "recht-c-freistellung",
        conceptTitle: "Exemption & Efficiency Defense (Art. 101(3))",
        passageId: "recht-p2",
        profile: "argumentative",
        title: "No-AI Exam Question: Exemption Requirements",
        prompt:
          "State the cumulative conditions for an exemption under Art. 101(3) TFEU and explain why hardcore price-fixing cartels routinely fail this test.",
        rubricChecklist: [
          {
            id: "f1",
            criterion: "Efficiency gains stated",
            expectedKeywords: ["efficiency", "progress", "cost", "effizienz"],
          },
          {
            id: "f2",
            criterion: "Fair share for consumers stated",
            expectedKeywords: ["consumer", "buyer", "verbraucher"],
          },
          {
            id: "f3",
            criterion: "Indispensability or residual competition stated",
            expectedKeywords: [
              "indispensab",
              "residual",
              "eliminat",
              "unerlässlich",
              "restwettbewerb",
            ],
          },
        ],
        referenceExplanation:
          "Art. 101(3) TFEU cumulatively requires efficiency gains, a fair share for consumers, indispensability, and no elimination of residual competition. Price-fixing cartels fail consumer benefit and indispensability.",
      },
    ],
  },
];

export const SEED_CARD_TEXTS_EN: Record<
  string,
  { conceptTitle: string; sectionLabel: string; front: string; back: string }
> = {
  "card-seed-1": {
    conceptTitle: "Own-Price Elasticity of Demand",
    sectionLabel: "Section 1 · p. 1",
    front:
      "What is the formula for own-price elasticity $\\varepsilon_{x,p}$, and what unit does it have?",
    back: "$\\varepsilon_{x,p} = \\frac{\\partial x}{\\partial p} \\cdot \\frac{p}{x}$. It is completely **dimensionless**, as units cancel out in the ratio of relative changes.",
  },
  "card-seed-2": {
    conceptTitle: "Own-Price Elasticity of Demand",
    sectionLabel: "Section 1 · p. 1",
    front:
      "How does total revenue $R = p \\cdot x$ respond to a price increase when demand is inelastic ($|\\varepsilon| < 1$)?",
    back: "Total revenue **increases**, because the positive price effect outweighs the less-than-proportional decline in quantity.",
  },
  "card-seed-3": {
    conceptTitle: "Amoroso–Robinson Relation",
    sectionLabel: "Section 2 · p. 3",
    front:
      "Why does a profit-maximizing monopolist with $C'(x) > 0$ never operate on the inelastic segment of demand?",
    back: "By Amoroso–Robinson $R'(x) = p(1 + 1/\\varepsilon)$, marginal revenue is negative whenever $|\\varepsilon| < 1$ and can therefore never equal $C'(x) > 0$.",
  },
  "card-seed-4": {
    conceptTitle: "Tax Incidence & Deadweight Loss",
    sectionLabel: "Section 3 · p. 6",
    front:
      "Which side of the market bears the larger share of a unit tax $t$ — and what drives the size of the Harberger triangle?",
    back: "The **more inelastic side** bears the larger economic burden (regardless of statutory liability). Deadweight loss $\\text{DWL} = \\frac{1}{2} t \\Delta x$ grows with the elasticity of both sides.",
  },
  "card-seed-5": {
    conceptTitle: "Cartel Prohibition Elements",
    sectionLabel: "Section 1 · p. 1",
    front:
      "Does Art. 101(1) TFEU cover informal price coordination without a signed written contract?",
    back: "Yes — as a **concerted practice**, informal coordination that removes strategic market uncertainty is sufficient.",
  },
  "card-seed-6": {
    conceptTitle: "Exemption & Efficiency Defense (Art. 101(3))",
    sectionLabel: "Section 2 · p. 4",
    front:
      "Which four cumulative conditions does Art. 101(3) TFEU require for an exemption from the cartel ban?",
    back: "(1) Efficiency gains, (2) fair share for consumers, (3) indispensability of the restriction, (4) no elimination of residual competition.",
  },
};
