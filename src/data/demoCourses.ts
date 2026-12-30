import { DEMO_COURSES_EN, SEED_CARD_TEXTS_EN } from "@/data/demoCoursesEn";
import { createInitialBktState } from "@/lib/bktModel";
import {
  createInitialSerializedFsrsCard,
  DEFAULT_FSRS_SETTINGS,
} from "@/lib/fsrsScheduler";
import type {
  BktConceptState,
  Course,
  Locale,
  PersistedLearningState,
  RecallCard,
} from "@/types/learning";

/**
 * Two realistic university-grade WiWi / VWL / Wirtschaftsrecht demo courses
 * so both profiles (quantitative/MINT & argumentative/Law) are testable immediately.
 */

export const DEMO_COURSES: Course[] = [
  {
    id: "mikro-1",
    title: "Mikroökonomie I",
    subtitle: "Preiselastizität, Grenzumsatz & Steuerinzidenz",
    semester: "WiSe · VWL-Kernmodul",
    profile: "quantitative",
    isDemo: true,
    createdAt: "2026-10-15T09:00:00.000Z",
    concepts: [
      {
        id: "mikro-c-elastizitaet",
        courseId: "mikro-1",
        title: "Direkte Preiselastizität",
        passageId: "mikro-p1",
        relatedConceptIds: ["mikro-c-amoroso", "mikro-c-inzidenz"],
      },
      {
        id: "mikro-c-amoroso",
        courseId: "mikro-1",
        title: "Amoroso-Robinson-Relation",
        passageId: "mikro-p2",
        relatedConceptIds: ["mikro-c-elastizitaet", "mikro-c-inzidenz"],
      },
      {
        id: "mikro-c-inzidenz",
        courseId: "mikro-1",
        title: "Steuerinzidenz & Wohlfahrtsverlust",
        passageId: "mikro-p3",
        relatedConceptIds: ["mikro-c-elastizitaet", "mikro-c-amoroso"],
      },
    ],
    chunks: [
      {
        id: "mikro-p1",
        order: 1,
        pageNumber: 1,
        sectionLabel: "Abschnitt 1 · S. 1",
        heading: "1. Direkte Preiselastizität der Nachfrage",
        conceptId: "mikro-c-elastizitaet",
        conceptTitle: "Direkte Preiselastizität",
        content: `Die **direkte Preiselastizität der Nachfrage** misst die relative Änderung der nachgefragten Menge $x$ infolge einer marginalen relativen Änderung des eigenen Güterpreises $p$. Da sie als Quotient zweier prozentualer Änderungen definiert ist, ist sie vollständig **dimensionslos** (unabhängig von Währung oder Mengeneinheit):

$$\\varepsilon_{x,p} = \\frac{\\partial x}{\\partial p} \\cdot \\frac{p}{x} \\approx \\frac{\\Delta x / x}{\\Delta p / p}$$

Für gewöhnliche Güter verläuft die Nachfragefunktion fallend ($\\frac{\\partial x}{\\partial p} < 0$), weshalb $\\varepsilon_{x,p}$ negativ ist. Entscheidend für Preisentscheidungen ist der Betrag $|\\varepsilon_{x,p}|$: Reagiert die Menge überproportional stark ($|\\varepsilon_{x,p}| > 1$), spricht man von **elastischer Nachfrage**; fällt die Mengenreaktion unterproportional aus ($|\\varepsilon_{x,p}| < 1$), liegt eine **unelastische Nachfrage** vor. Verfügbare enge Substitute erhöhen typischerweise den Betrag der Elastizität.`,
        keyTerms: [
          "direkte Preiselastizität",
          "dimensionslos",
          "elastische Nachfrage",
          "unelastische Nachfrage",
          "Substitute",
        ],
        structureView: {
          kind: "comparison_matrix",
          title: "Vergleichsmatrix: Elastische vs. unelastische Nachfrage",
          summary:
            "Strukturierte Gegenüberstellung der Reaktion von Menge und Umsatz bei einer Preiserhöhung (Mayers Wissensstruktur).",
          leftHeader: "Elastisch (|ε| > 1)",
          rightHeader: "Unelastisch (|ε| < 1)",
          rows: [
            {
              criterion: "Mengenreaktion bei +10 % Preis",
              leftValue: "Nachfrage sinkt um mehr als 10 %",
              rightValue: "Nachfrage sinkt um weniger als 10 %",
            },
            {
              criterion: "Wirkung auf Gesamtumsatz R = p · x",
              leftValue: "Umsatz sinkt (Mengeneffekt dominiert)",
              rightValue: "Umsatz steigt (Preiseffekt dominiert)",
            },
            {
              criterion: "Typische Determinanten",
              leftValue: "Viele enge Substitute, Luxusgüter, langer Zeithorizont",
              rightValue: "Kaum Substitute, Güter des Grundbedarfs, kurze Frist",
            },
          ],
        },
        inlineRecall: {
          id: "mikro-p1-inline",
          conceptId: "mikro-c-elastizitaet",
          question:
            "Warum ist die Preiselastizität dimensionslos, und was passiert mit dem Umsatz bei einer Preiserhöhung, wenn |ε| = 0,4 beträgt?",
          answer:
            "Die Einheiten kürzen sich im Quotienten relativer Änderungen heraus. Bei |ε| = 0,4 (unelastisch) dominiert der Preiseffekt den schwächeren Mengenrückgang — der Gesamtumsatz steigt.",
        },
      },
      {
        id: "mikro-p2",
        order: 2,
        pageNumber: 3,
        sectionLabel: "Abschnitt 2 · S. 3",
        heading: "2. Grenzumsatz und Amoroso-Robinson-Relation",
        conceptId: "mikro-c-amoroso",
        conceptTitle: "Amoroso-Robinson-Relation",
        content: `Ein Unternehmen mit Marktmacht sieht sich einer fallenden Preis-Absatz-Funktion $p(x)$ gegenüber. Der Gesamtumsatz lautet $R(x) = p(x) \\cdot x$. Leitet man den Umsatz nach der Absatzmenge $x$ ab (Produktregel) und klammert $p(x)$ aus, erhält man die **Amoroso-Robinson-Relation**:

$$R'(x) = p(x) + x \\cdot \\frac{\\partial p}{\\partial x} = p(x) \\cdot \\left(1 + \\frac{1}{\\varepsilon_{x,p}}\\right)$$

Aus dieser Identität folgt unmittelbar eine zentrale Kausalbeziehung: Der **Grenzumsatz** $R'(x)$ ist genau dann positiv, wenn die Nachfrage elastisch ist ($\\varepsilon_{x,p} < -1$). Im **Umsatzmaximum** gilt $R'(x) = 0$, was exakt bei $\\varepsilon_{x,p} = -1$ eintritt. Ein gewinnmaximierender Monopolist mit positiven Grenzkosten ($C'(x) > 0$) wählt über die Bedingung $R'(x) = C'(x)$ daher niemals einen Punkt im unelastischen Bereich der Nachfragekurve.`,
        keyTerms: [
          "Amoroso-Robinson-Relation",
          "Grenzumsatz",
          "Umsatzmaximum",
          "Monopolist",
          "Grenzkosten",
        ],
        structureView: {
          kind: "causal_chain",
          title: "Kausalkette: Warum der Monopolist im elastischen Bereich anbietet",
          summary:
            "Logische Herleitung von positiven Grenzkosten zur Elastizitätsbedingung.",
          nodes: [
            {
              id: "ar-1",
              title: "Positive Grenzkosten",
              detail: "Produktion einer zusätzlichen Einheit verursacht Kosten: C'(x) > 0.",
              relationToNext: "erfordert im Gewinnoptimum",
            },
            {
              id: "ar-2",
              title: "Positiver Grenzumsatz",
              detail: "Gewinnmaximum verlangt R'(x) = C'(x) > 0.",
              relationToNext: "einsetzen in Amoroso-Robinson",
            },
            {
              id: "ar-3",
              title: "Klammerausdruck > 0",
              detail: "1 + 1/ε > 0 gilt nur für ε < -1 (elastischer Bereich).",
            },
          ],
        },
        inlineRecall: {
          id: "mikro-p2-inline",
          conceptId: "mikro-c-amoroso",
          question:
            "Welcher Wert der Preiselastizität ε herrscht exakt im Umsatzmaximum R'(x) = 0?",
          answer:
            "Im Umsatzmaximum gilt 1 + 1/ε = 0, also exakt ε = -1 (isoelastischer bzw. einheitselastischer Punkt).",
        },
      },
      {
        id: "mikro-p3",
        order: 3,
        pageNumber: 6,
        sectionLabel: "Abschnitt 3 · S. 6",
        heading: "3. Mengensteuer, Steuerinzidenz und Wohlfahrtsverlust",
        conceptId: "mikro-c-inzidenz",
        conceptTitle: "Steuerinzidenz & Wohlfahrtsverlust",
        content: `Erhebt der Staat eine **Mengensteuer** $t$ pro verkaufter Einheit, entsteht ein Keil zwischen Konsumentenpreis $p_K$ und Produzentenpreis $p_P$, sodass $p_K - p_P = t$ gilt. Entscheidend für die **ökonomische Steuerinzidenz** (effektive Traglast) ist nicht die gesetzliche Zahllast, sondern das Verhältnis der Elastizitäten: Die **unelastischere Marktseite** kann weniger ausweichen und trägt den größeren Anteil der Steuerlast.

Da die gehandelte Gleichgewichtsmenge von $x^*$ auf $x_t$ zurückgeht ($\\Delta x = x^* - x_t$), entfallen eigentlich vorteilhafte Tauschgeschäfte. Der dadurch entstehende **Wohlfahrtsverlust** (Deadweight Loss, Harberger-Dreieck) beträgt bei linearen Kurven:

$$\\text{DWL} = \\frac{1}{2} \\cdot t \\cdot \\Delta x$$

Je elastischer Angebot und Nachfrage sind, desto stärker bricht die Menge $\\Delta x$ ein und desto größer fällt der gesellschaftliche Wohlfahrtsverlust aus.`,
        keyTerms: [
          "Mengensteuer",
          "Steuerinzidenz",
          "unelastischere Marktseite",
          "Wohlfahrtsverlust",
          "Harberger-Dreieck",
        ],
        structureView: {
          kind: "causal_chain",
          title: "Kausalkette: Einführung einer Mengensteuer t",
          summary:
            "Vom Steuerkeil über Mengenrückgang bis zur Verteilung der Traglast und dem Harberger-Dreieck.",
          nodes: [
            {
              id: "st-1",
              title: "Steuerkeil t",
              detail: "Differenz zwischen Käuferpreis und Verkäufererlös: p_K - p_P = t.",
              relationToNext: "verdrängt marginale Transaktionen",
            },
            {
              id: "st-2",
              title: "Mengenrückgang Δx",
              detail: "Gleichgewichtsmenge fällt von x* auf x_t; unelastischere Seite trägt Hauptlast.",
              relationToNext: "erzeugt Effizienzverlust",
            },
            {
              id: "st-3",
              title: "Wohlfahrtsverlust (DWL)",
              detail: "Verlust an Konsumenten- und Produzentenrente: DWL = 0,5 · t · Δx.",
            },
          ],
        },
        inlineRecall: {
          id: "mikro-p3-inline",
          conceptId: "mikro-c-inzidenz",
          question:
            "Wer trägt den Hauptanteil einer neuen Tabaksteuer auf ein stark unelastisch nachgefragtes Gut, selbst wenn die Hersteller sie formal abführen?",
          answer:
            "Die Konsumenten tragen den Großteil der Steuerlast (Traglast), da ihre Nachfrage unelastisch ist und sie kaum ausweichen können — unabhängig von der formalen Zahllast der Hersteller.",
        },
      },
    ],
    tasks: [
      {
        id: "mikro-task-elastizitaet",
        courseId: "mikro-1",
        conceptId: "mikro-c-elastizitaet",
        conceptTitle: "Direkte Preiselastizität",
        passageId: "mikro-p1",
        profile: "quantitative",
        title: "Preiselastizität aus Preis- und Mengenänderung bestimmen",
        prompt:
          "Ein Cafeteria-Betreiber erhöht den Preis für Filterkaffee von 2,00 € auf 2,20 €. Daraufhin sinkt die täglich nachgefragte Menge von 200 Tassen auf 150 Tassen. Berechne die direkte Preiselastizität $\\varepsilon_{x,p}$ (Punktelastizität bezogen auf die Ausgangswerte).",
        modelSolution:
          "Relative Preisänderung: Δp/p = (2,20 - 2,00) / 2,00 = +0,10 (+10 %). Relative Mengenänderung: Δx/x = (150 - 200) / 200 = -0,25 (-25 %). Quotient: ε_{x,p} = -0,25 / 0,10 = -2,5 (dimensionslos, elastische Nachfrage).",
        forbiddenAnswerTokens: ["-2,5", "-2.5", "-5/2", "minus 2,5", "minus 2.5"],
        analogousMiniExample:
          "Analoges Mini-Beispiel: Steigt ein Ticketpreis von 10 € auf 12 € (+20 %) und die Nachfrage sinkt von 100 auf 70 (-30 %), dann gilt ε = -0,30 / 0,20 = -1,5.",
        transferControlTask: {
          prompt:
            "Transfer-Kontrollaufgabe: Der Preis eines Campus-Snacks steigt von 4,00 € auf 4,40 € (+10 %). Die tägliche Nachfrage fällt von 100 auf 85 Stück. Berechne die neue Preiselastizität ε_{x,p}.",
          quantitativeCheck: {
            expectedValue: -1.5,
            tolerance: 0.05,
            acceptedUnits: [],
            unitRequired: false,
            signMatters: true,
          },
          modelAnswer: "ε_{x,p} = (-15/100) / (0,40/4,00) = -0,15 / 0,10 = -1,5.",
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
              label: "Relative Preisänderung (+0,10 bzw. 10 %)",
              expectedValue: 0.1,
              tolerance: 0.01,
              hintKeyword: "0,1",
            },
            {
              id: "step-dx",
              label: "Relative Mengenänderung (-0,25 bzw. -25 %)",
              expectedValue: -0.25,
              tolerance: 0.01,
              hintKeyword: "-0,25",
            },
          ],
        },
        workedExampleSteps: [
          {
            stepNumber: 1,
            title: "Relative Preisänderung bestimmen",
            body: "Ausgangspreis $p_0 = 2{,}00\\,€$, neuer Preis $p_1 = 2{,}20\\,€$. Damit gilt $\\frac{\\Delta p}{p_0} = \\frac{0{,}20}{2{,}00} = +0{,}10$ (+10 %).",
          },
          {
            stepNumber: 2,
            title: "Relative Mengenänderung bestimmen",
            body: "Ausgangsmenge $x_0 = 200$, neue Menge $x_1 = 150$. Damit gilt $\\frac{\\Delta x}{x_0} = \\frac{-50}{200} = -0{,}25$ (-25 %).",
            selfExplanationQuestion:
              "Warum teilen wir in Schritt 2 durch 200 und nicht durch 150, und weshalb ist das negative Vorzeichen unverzichtbar?",
            selfExplanationExpectedKeywords: [
              "ausgang",
              "bezug",
              "sinkt",
              "gegenläufig",
              "rückgang",
            ],
            selfExplanationModelAnswer:
              "Bei der Punktelastizität beziehen sich relative Änderungen auf die Ausgangswerte (p0, x0). Das Minuszeichen kodiert den Rückgang der Menge bei steigendem Preis.",
          },
          {
            stepNumber: 3,
            title: "Quotienten bilden und ökonomisch einordnen",
            body: "Wir setzen in $\\varepsilon_{x,p} = \\frac{\\Delta x / x_0}{\\Delta p / p_0}$ ein und prüfen, ob $|\\varepsilon| > 1$ (elastisch) oder $< 1$ (unelastisch) ist.",
          },
        ],
        completionSteps: [
          {
            stepNumber: 1,
            title: "Relative Preisänderung (vorgegeben)",
            prompt: "Schritt 1 aus den Ausgangswerten:",
            prefilled: "Δp / p₀ = (2,20 - 2,00) / 2,00 = +0,10 (+10 %)",
            isBlank: false,
          },
          {
            stepNumber: 2,
            title: "Relative Mengenänderung ergänzen",
            prompt: "Berechne Δx / x₀ als Dezimalzahl (mit Vorzeichen):",
            isBlank: true,
            expectedAnswer: "-0,25",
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
            title: "Direkte Preiselastizität berechnen",
            prompt: "Bilde den Quotienten ε_{x,p} = (Δx / x₀) / (Δp / p₀):",
            isBlank: true,
            expectedAnswer: "-2,5",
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
          "Prüfe in Abschnitt 1 · S. 1 die Definition der Preiselastizität als Verhältnis von relativer Mengenänderung (im Zähler) zu relativer Preisänderung (im Nenner).",
        methodHint:
          "Berechne zuerst Δx/x₀ und Δp/p₀ getrennt bezogen auf die Ausgangswerte (200 Tassen und 2,00 €) und achte auf das Minuszeichen der Mengenänderung.",
      },
      {
        id: "mikro-task-amoroso",
        courseId: "mikro-1",
        conceptId: "mikro-c-amoroso",
        conceptTitle: "Amoroso-Robinson-Relation",
        passageId: "mikro-p2",
        profile: "quantitative",
        title: "Grenzumsatz mithilfe der Amoroso-Robinson-Relation",
        prompt:
          "Ein Softwareanbieter verkauft Lizenzen zum aktuellen Preis $p = 80\\,€$. An diesem Punkt beträgt die direkte Preiselastizität der Nachfrage $\\varepsilon_{x,p} = -2$. Berechne den Grenzumsatz $R'(x)$ in €.",
        modelSolution:
          "Einsetzen in R'(x) = p · (1 + 1/ε): R'(x) = 80 € · (1 + 1/(-2)) = 80 € · (1 - 0,5) = 80 € · 0,5 = 40 €.",
        forbiddenAnswerTokens: ["40 €", "40€", "40 euro", "40"],
        analogousMiniExample:
          "Analoges Mini-Beispiel: Bei p = 100 € und ε = -4 ergibt die Klammer (1 + 1/(-4)) = 0,75, also R'(x) = 100 € · 0,75 = 75 €.",
        transferControlTask: {
          prompt:
            "Transfer-Kontrollaufgabe: Bei einem Preis von p = 60 € beträgt die Preiselastizität ε_{x,p} = -3. Wie hoch ist der Grenzumsatz R'(x) in €?",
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
            title: "Amoroso-Robinson-Formel ansetzen",
            body: "Gemäß Abschnitt 2 · S. 3 gilt $R'(x) = p(x) \\cdot \\left(1 + \\frac{1}{\\varepsilon_{x,p}}\\right)$.",
          },
          {
            stepNumber: 2,
            title: "Klammerausdruck mit negativem ε auswerten",
            body: "Für $\\varepsilon = -2$ ergibt der Bruch $\\frac{1}{-2} = -0{,}5$, sodass in der Klammer $1 - 0{,}5 = 0{,}5$ steht.",
            selfExplanationQuestion:
              "Warum ist der Grenzumsatz R'(x) hier strikt kleiner als der Marktpreis p = 80 €?",
            selfExplanationExpectedKeywords: [
              "preissenkung",
              "alle",
              "bisherig",
              "fallend",
              "einheiten",
              "marktmacht",
            ],
            selfExplanationModelAnswer:
              "Um eine zusätzliche Einheit abzusetzen, muss der Anbieter den Preis auf der fallenden Nachfragekurve auch für alle bisherigen Einheiten senken.",
          },
        ],
        completionSteps: [
          {
            stepNumber: 1,
            title: "Formelansatz (vorgegeben)",
            prompt: "Amoroso-Robinson-Relation:",
            prefilled: "R'(x) = p · (1 + 1 / ε_{x,p}) mit p = 80 € und ε = -2",
            isBlank: false,
          },
          {
            stepNumber: 2,
            title: "Grenzumsatz mit Einheit bestimmen",
            prompt: "Berechne R'(x) inkl. Einheit (€):",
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
          "Ziehe in Abschnitt 2 · S. 3 die Amoroso-Robinson-Relation heran, die Preis p und Elastizität ε direkt mit dem Grenzumsatz R'(x) verknüpft.",
        methodHint:
          "Achte auf das negative Vorzeichen von ε = -2 im Bruch 1/ε und vergiss am Ende die Geldeinheit (€) nicht.",
      },
      {
        id: "mikro-task-inzidenz",
        courseId: "mikro-1",
        conceptId: "mikro-c-inzidenz",
        conceptTitle: "Steuerinzidenz & Wohlfahrtsverlust",
        passageId: "mikro-p3",
        profile: "quantitative",
        title: "Harberger-Dreieck (Wohlfahrtsverlust) berechnen",
        prompt:
          "Eine Mengensteuer von t = 6 € pro Einheit reduziert die gehandelte Gleichgewichtsmenge von 120 ME auf 70 ME. Berechne den entstehenden Wohlfahrtsverlust (DWL) in €.",
        modelSolution:
          "Mengenrückgang Δx = 120 - 70 = 50 ME. Mit DWL = 0,5 · t · Δx folgt DWL = 0,5 · 6 € · 50 = 150 €.",
        forbiddenAnswerTokens: ["150 €", "150€", "150 euro", "150"],
        analogousMiniExample:
          "Analoges Mini-Beispiel: Bei t = 4 € und einem Mengenrückgang Δx = 20 ME gilt DWL = 0,5 · 4 € · 20 = 40 €.",
        transferControlTask: {
          prompt:
            "Transfer-Kontrollaufgabe: Eine Steuer von t = 4 € senkt die Menge von 90 ME auf 60 ME. Wie groß ist der Wohlfahrtsverlust (DWL) in €?",
          quantitativeCheck: {
            expectedValue: 60,
            tolerance: 0.5,
            acceptedUnits: ["€", "eur", "euro"],
            unitRequired: true,
            signMatters: true,
          },
          modelAnswer: "Δx = 30 ME; DWL = 0,5 · 4 € · 30 = 60 €.",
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
            title: "Mengenrückgang Δx ermitteln",
            body: "Die gehandelte Menge sinkt von $x^* = 120$ auf $x_t = 70$, also $\\Delta x = 50\\,\\text{ME}$.",
          },
          {
            stepNumber: 2,
            title: "Fläche des Harberger-Dreiecks ansetzen",
            body: "Gemäß Abschnitt 3 · S. 6 lautet die Dreiecksfläche $\\text{DWL} = \\frac{1}{2} \\cdot t \\cdot \\Delta x$.",
            selfExplanationQuestion:
              "Warum taucht der Faktor 1/2 in der Formel für den Wohlfahrtsverlust auf?",
            selfExplanationExpectedKeywords: [
              "dreieck",
              "linear",
              "fläche",
              "keil",
            ],
            selfExplanationModelAnswer:
              "Zwischen linearer Angebots- und Nachfragekurve bildet die entfallene Rente ein Dreieck mit Höhe t und Breite Δx.",
          },
        ],
        completionSteps: [
          {
            stepNumber: 1,
            title: "Mengenrückgang (vorgegeben)",
            prompt: "Differenz der Gleichgewichtsmengen:",
            prefilled: "Δx = 120 ME - 70 ME = 50 ME",
            isBlank: false,
          },
          {
            stepNumber: 2,
            title: "Wohlfahrtsverlust in € berechnen",
            prompt: "Berechne DWL = 0,5 · t · Δx inkl. Einheit (€):",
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
          "Nutze in Abschnitt 3 · S. 6 die Dreiecksformel für den Wohlfahrtsverlust aus Steuersatz t und Mengenrückgang Δx.",
        methodHint:
          "Bestimme zuerst Δx = x* - x_t und multipliziere dann mit 0,5 und dem Steuersatz t (inkl. €-Einheit).",
      },
    ],
    examQuestions: [
      {
        id: "mikro-exam-1",
        courseId: "mikro-1",
        conceptId: "mikro-c-elastizitaet",
        conceptTitle: "Direkte Preiselastizität",
        passageId: "mikro-p1",
        profile: "quantitative",
        title: "Transfer-Prüfung: Punktelastizität & Umsatzwirkung",
        prompt:
          "Der Preis für ein digitales Lehrbuch wird von 25 € auf 20 € gesenkt (-20 %). Die Verkaufszahl steigt daraufhin von 400 auf 520 Exemplare (+30 %). Berechne die direkte Preiselastizität $\\varepsilon_{x,p}$ (dimensionslos, mit Vorzeichen).",
        quantitativeCheck: {
          expectedValue: -1.5,
          tolerance: 0.05,
          acceptedUnits: [],
          unitRequired: false,
          signMatters: true,
        },
        referenceExplanation:
          "Relative Mengenänderung: $+120 / 400 = +0{,}30$. Relative Preisänderung: $-5 / 25 = -0{,}20$. Damit gilt $\\varepsilon_{x,p} = +0{,}30 / (-0{,}20) = -1{,}5$ (elastisch, Umsatz steigt).",
      },
      {
        id: "mikro-exam-2",
        courseId: "mikro-1",
        conceptId: "mikro-c-amoroso",
        conceptTitle: "Amoroso-Robinson-Relation",
        passageId: "mikro-p2",
        profile: "quantitative",
        title: "Transfer-Prüfung: Grenzumsatz im Monopol",
        prompt:
          "Ein Anbieter verlangt $p = 120\\,€$ bei einer lokalen Preiselastizität von $\\varepsilon_{x,p} = -4$. Berechne den Grenzumsatz $R'(x)$ in €.",
        quantitativeCheck: {
          expectedValue: 90,
          tolerance: 0.5,
          acceptedUnits: ["€", "eur", "euro"],
          unitRequired: true,
          signMatters: true,
        },
        referenceExplanation:
          "$R'(x) = 120\\,€ \\cdot (1 + 1/(-4)) = 120\\,€ \\cdot 0{,}75 = 90\\,€$.",
      },
      {
        id: "mikro-exam-3",
        courseId: "mikro-1",
        conceptId: "mikro-c-inzidenz",
        conceptTitle: "Steuerinzidenz & Wohlfahrtsverlust",
        passageId: "mikro-p3",
        profile: "quantitative",
        title: "Transfer-Prüfung: Deadweight Loss einer Mengensteuer",
        prompt:
          "Eine neue CO₂-Abgabe von t = 8 € pro Einheit senkt die gehandelte Menge von 500 ME auf 450 ME. Berechne den Wohlfahrtsverlust (DWL) in €.",
        quantitativeCheck: {
          expectedValue: 200,
          tolerance: 1,
          acceptedUnits: ["€", "eur", "euro"],
          unitRequired: true,
          signMatters: true,
        },
        referenceExplanation:
          "$\\Delta x = 500 - 450 = 50\\,\\text{ME}$. $\\text{DWL} = 0{,}5 \\cdot 8\\,€ \\cdot 50 = 200\\,€$.",
      },
    ],
  },

  {
    id: "wrecht-1",
    title: "Wirtschaftsrecht & Ordnungsökonomie",
    subtitle: "Kartellverbot (§ 1 GWB / Art. 101 AEUV) & Wettbewerbspolitik",
    semester: "WiSe · Recht & Ordnung",
    profile: "argumentative",
    isDemo: true,
    createdAt: "2026-10-16T09:00:00.000Z",
    concepts: [
      {
        id: "recht-c-kartell",
        courseId: "wrecht-1",
        title: "Tatbestand des Kartellverbots",
        passageId: "recht-p1",
        relatedConceptIds: ["recht-c-freistellung"],
      },
      {
        id: "recht-c-freistellung",
        courseId: "wrecht-1",
        title: "Freistellung & Effizienzdefense (§ 2 GWB)",
        passageId: "recht-p2",
        relatedConceptIds: ["recht-c-kartell"],
      },
    ],
    chunks: [
      {
        id: "recht-p1",
        order: 1,
        pageNumber: 1,
        sectionLabel: "Abschnitt 1 · S. 1",
        heading: "1. Grundtatbestand des Kartellverbots (§ 1 GWB / Art. 101 Abs. 1 AEUV)",
        conceptId: "recht-c-kartell",
        conceptTitle: "Tatbestand des Kartellverbots",
        content: `Nach **§ 1 GWB** (bzw. bei zwischenstaatlicher Relevanz **Art. 101 Abs. 1 AEUV**) sind Vereinbarungen zwischen Unternehmen, Beschlüsse von Unternehmensvereinigungen und **abgestimmte Verhaltensweisen** verboten, die eine Verhinderung, Einschränkung oder Verfälschung des Wettbewerbs **bezwecken oder bewirken**.

Entscheidend ist der weite **funktionale Unternehmensbegriff**: Jede wirtschaftliche Tätigkeit genügt, unabhängig von Rechtsform oder Gewinnerzielungsabsicht. Ebenso bedarf es keines schriftlichen Vertrags — bereits ein informeller Austausch zukünftiger Preislisten („Gentlemen's Agreement“) erfüllt als abgestimmte Verhaltensweise den Tatbestand. Rechtsfolge eines Verstoßes ist die zivilrechtliche **Nichtigkeit** nach § 134 BGB bzw. Art. 101 Abs. 2 AEUV sowie drohende Bußgelder.`,
        keyTerms: [
          "§ 1 GWB",
          "abgestimmte Verhaltensweisen",
          "bezwecken oder bewirken",
          "funktionaler Unternehmensbegriff",
          "Nichtigkeit",
        ],
        structureView: {
          kind: "causal_chain",
          title: "Prüfungsschema: Tatbestand nach § 1 GWB",
          summary:
            "Systematische Kausal- und Tatbestandsprüfung vom Unternehmen bis zur Rechtsfolge.",
          nodes: [
            {
              id: "rw-1",
              title: "Unternehmen & Koordinierung",
              detail:
                "Mindestens zwei selbstständige Unternehmen; Vertrag, Beschluss oder abgestimmte Verhaltensweise.",
              relationToNext: "führt zu",
            },
            {
              id: "rw-2",
              title: "Wettbewerbsbeschränkung",
              detail:
                "Bezwecken (z. B. Preisabsprache) oder spürbares Bewirken einer Beschränkung.",
              relationToNext: "löst aus (sofern keine Freistellung)",
            },
            {
              id: "rw-3",
              title: "Rechtsfolge",
              detail:
                "Verbot, zivilrechtliche Nichtigkeit (§ 134 BGB) und kartellbehördliches Bußgeld.",
            },
          ],
        },
        inlineRecall: {
          id: "recht-p1-inline",
          conceptId: "recht-c-kartell",
          question:
            "Genügt eine mündliche Absprache über künftige Listenpreise ohne schriftlichen Vertrag für einen Verstoß gegen § 1 GWB?",
          answer:
            "Ja. § 1 GWB erfasst ausdrücklich auch formlose abgestimmte Verhaltensweisen, da bereits der Informationsaustausch über künftige Preise die Marktunsicherheit künstlich beseitigt.",
        },
      },
      {
        id: "recht-p2",
        order: 2,
        pageNumber: 4,
        sectionLabel: "Abschnitt 2 · S. 4",
        heading: "2. Kernbeschränkungen vs. Freistellung (§ 2 GWB / Art. 101 Abs. 3 AEUV)",
        conceptId: "recht-c-freistellung",
        conceptTitle: "Freistellung & Effizienzdefense (§ 2 GWB)",
        content: `Nicht jede Kooperation zwischen Wettbewerbern schadet der Wohlfahrt. **§ 2 Abs. 1 GWB** (parallel zu Art. 101 Abs. 3 AEUV) erlaubt eine Legalausnahme (**Freistellung**), wenn vier kumulative Voraussetzungen erfüllt sind: (1) **Effizienzgewinne** bei Warenerzeugung oder technischem Fortschritt, (2) **angemessene Verbraucherbeteiligung**, (3) **Unerlässlichkeit** der Beschränkung und (4) **kein Ausschluss des Restwettbewerbs**.

Bei sogenannten **Kernbeschränkungen** (Hardcore-Kartelle wie Preis-, Quoten- oder Gebietsabsprachen) wird eine bezweckte Wettbewerbsbeschränkung angenommen; eine Freistellung scheitert in der Praxis fast immer an der fehlenden Verbraucherbeteiligung und Unerlässlichkeit. Bei F&E-Kooperationen kann die Effizienzdefense hingegen greifen.`,
        keyTerms: [
          "Freistellung",
          "§ 2 Abs. 1 GWB",
          "Effizienzgewinne",
          "Verbraucherbeteiligung",
          "Unerlässlichkeit",
          "Kernbeschränkungen",
        ],
        structureView: {
          kind: "comparison_matrix",
          title: "Vergleichsmatrix: Hardcore-Kartell vs. F&E-Kooperation",
          summary:
            "Rechtliche und ordnungsökonomische Abgrenzung zwischen bezweckter Beschränkung und freistellungsfähiger Kooperation.",
          leftHeader: "Kernbeschränkung (Preis/Quote)",
          rightHeader: "F&E-Kooperation (§ 2 GWB)",
          rows: [
            {
              criterion: "Wettbewerbswirkung",
              leftValue: "Bezweckte Beschränkung ohne Effizienzrechtfertigung",
              rightValue: "Mögliche Innovations- & Kosteneffizienz",
            },
            {
              criterion: "Verbraucherbeteiligung",
              leftValue: "Regelmäßig negativ (höhere Preise, weniger Auswahl)",
              rightValue: "Positiv, sofern neue/bessere Produkte entstehen",
            },
            {
              criterion: "Freistellungschance",
              leftValue: "Praktisch ausgeschlossen",
              rightValue: "Möglich bei Unerlässlichkeit & Restwettbewerb",
            },
          ],
        },
        inlineRecall: {
          id: "recht-p2-inline",
          conceptId: "recht-c-freistellung",
          question:
            "Welche vier Voraussetzungen müssen für eine Freistellung nach § 2 Abs. 1 GWB kumulativ vorliegen?",
          answer:
            "1. Effizienzgewinne, 2. angemessene Verbraucherbeteiligung, 3. Unerlässlichkeit der Beschränkung, 4. kein Ausschluss des Restwettbewerbs.",
        },
      },
    ],
    tasks: [
      {
        id: "recht-task-kartell",
        courseId: "wrecht-1",
        conceptId: "recht-c-kartell",
        conceptTitle: "Tatbestand des Kartellverbots",
        passageId: "recht-p1",
        profile: "argumentative",
        title: "Fallprüfung: Informeller Preislisten-Austausch",
        prompt:
          "Zwei mittelständische Baustoffhändler tauschen auf einer Verbandstagung mündlich ihre geplanten Preiserhöhungen für das kommende Quartal aus, ohne einen Vertrag zu unterschreiben. Bewerte den Fall strukturiert mit These, Normbeleg aus dem Skript und einem möglichen Gegenargument der Händler.",
        modelSolution:
          "These: Der Austausch verstößt gegen § 1 GWB. Beleg: Abgestimmte Verhaltensweise ohne Schriftform genügt; Austausch künftiger Preise bezweckt eine Wettbewerbsbeschränkung. Gegenargument: Einwand bloßen Marktinformationsaustauschs ohne Bindungswillen greift nicht, da die strategische Unsicherheit gezielt beseitigt wird.",
        forbiddenAnswerTokens: ["§ 134 bgb nichtig ohne schriftform"],
        analogousMiniExample:
          "Struktur-Analogie: Beginne mit (1) präziser These zur Rechtsfolge, (2) Subsumtion unter genau ein Tatbestandsmerkmal aus Abschnitt 1 · S. 1 und (3) Entkräftung eines möglichen Verteidigungseinwands.",
        transferControlTask: {
          prompt:
            "Transfer-Kontrollaufgabe: Angenommen, die beiden Händler tauschen statt künftiger Preise nur öffentlich einsehbare Vorjahresstatistiken aus. Ändert sich deine Bewertung nach § 1 GWB? Begründe knapp.",
          expectedKeywords: ["historisch", "öffentlich", "unsicherheit", "kein", "wettbewerb"],
          modelAnswer:
            "Bei rein historischen, öffentlich zugänglichen Daten wird die Unsicherheit über künftiges Marktverhalten typischerweise nicht beseitigt — ein Verstoß liegt regelmäßig nicht vor.",
        },
        workedExampleSteps: [
          {
            stepNumber: 1,
            title: "These klar voranstellen",
            body: "Ein Gutachten startet nicht mit Vermutungen, sondern mit einer prüfbaren These: *Der mündliche Austausch könnte gegen § 1 GWB verstoßen.*",
          },
          {
            stepNumber: 2,
            title: "Normbeleg & Subsumtion",
            body: "Aus Abschnitt 1 · S. 1 ergibt sich, dass neben Verträgen auch formlose **abgestimmte Verhaltensweisen** erfasst sind.",
            selfExplanationQuestion:
              "Warum genügt aus ordnungsökonomischer Sicht schon das Wissen über künftige Preise des Konkurrenten, selbst ohne rechtliche Bindung?",
            selfExplanationExpectedKeywords: [
              "unsicherheit",
              "anpassen",
              "koordin",
              "risiko",
              "preis",
            ],
            selfExplanationModelAnswer:
              "Weil die strategische Unsicherheit über das Verhalten des Wettbewerbers entfällt und Unternehmen ihre Preise risikofrei nach oben angleichen können.",
          },
        ],
        completionSteps: [
          {
            stepNumber: 1,
            title: "Normanker (vorgegeben)",
            prompt: "Einschlägige Anspruchsgrundlage / Verbotsnorm:",
            prefilled: "§ 1 GWB verbietet abgestimmte Verhaltensweisen zwischen Unternehmen.",
            isBlank: false,
          },
          {
            stepNumber: 2,
            title: "Gegenargument & Entkräftung ergänzen",
            prompt:
              "Welchen Einwand könnten die Händler vorbringen (z. B. fehlende Schriftform oder fehlender Vertrag), und wie entkräftest du ihn anhand von Abschnitt 1 · S. 1?",
            isBlank: true,
            expectedKeywords: ["abgestimmt", "schriftlich", "formlos", "unsicherheit"],
          },
        ],
        conceptualHint:
          "Prüfe in Abschnitt 1 · S. 1 die drei Tatbestandsformen koordinierter Handlung — ist ein schriftlicher Vertrag Voraussetzung?",
        methodHint:
          "Gliedere deine Antwort strikt in 4 sichtbare Bausteine: (1) These, (2) Beleg aus § 1 GWB, (3) Gegenargument der Händler und (4) Quellenbindung.",
      },
    ],
    examQuestions: [
      {
        id: "recht-exam-1",
        courseId: "wrecht-1",
        conceptId: "recht-c-kartell",
        conceptTitle: "Tatbestand des Kartellverbots",
        passageId: "recht-p1",
        profile: "argumentative",
        title: "No-AI Prüfungsfrage: Formlose Preisabsprache",
        prompt:
          "Erkläre ohne Hilfsmittel, (1) warum ein formloses Gentlemen's Agreement unter § 1 GWB fällt und (2) welche Rechtsfolge ein Verstoß auslöst.",
        rubricChecklist: [
          {
            id: "r1",
            criterion: "Abgestimmte Verhaltensweise / keine Schriftform erforderlich",
            expectedKeywords: ["abgestimmt", "formlos", "schriftlich", "mündlich"],
          },
          {
            id: "r2",
            criterion: "Bezug auf Wettbewerbsbeschränkung (bezwecken/bewirken)",
            expectedKeywords: ["wettbewerb", "bezweck", "bewirk", "unsicherheit"],
          },
          {
            id: "r3",
            criterion: "Rechtsfolge benannt (Nichtigkeit / Bußgeld)",
            expectedKeywords: ["nichtig", "134", "bußgeld", "verboten"],
          },
        ],
        referenceExplanation:
          "§ 1 GWB erfasst neben Verträgen ausdrücklich formlose abgestimmte Verhaltensweisen, sofern sie eine Wettbewerbsbeschränkung bezwecken oder bewirken. Rechtsfolge sind zivilrechtliche Nichtigkeit (§ 134 BGB) und mögliche Bußgelder.",
      },
      {
        id: "recht-exam-2",
        courseId: "wrecht-1",
        conceptId: "recht-c-freistellung",
        conceptTitle: "Freistellung & Effizienzdefense (§ 2 GWB)",
        passageId: "recht-p2",
        profile: "argumentative",
        title: "No-AI Prüfungsfrage: Voraussetzungen der Freistellung",
        prompt:
          "Nenne und erläutere die zentralen Voraussetzungen für eine Freistellung nach § 2 Abs. 1 GWB und begründe, warum Hardcore-Preiskartelle daran regelmäßig scheitern.",
        rubricChecklist: [
          {
            id: "f1",
            criterion: "Effizienzgewinne genannt",
            expectedKeywords: ["effizienz", "fortschritt", "kosten"],
          },
          {
            id: "f2",
            criterion: "Angemessene Verbraucherbeteiligung genannt",
            expectedKeywords: ["verbraucher", "konsument"],
          },
          {
            id: "f3",
            criterion: "Unerlässlichkeit oder Restwettbewerb genannt",
            expectedKeywords: ["unerlässlich", "restwettbewerb", "ausschluss"],
          },
        ],
        referenceExplanation:
          "§ 2 Abs. 1 GWB verlangt kumulativ Effizienzgewinne, angemessene Verbraucherbeteiligung, Unerlässlichkeit und keinen Ausschluss des Restwettbewerbs. Preiskartelle scheitern regelmäßig an fehlender Verbraucherbeteiligung und Unerlässlichkeit.",
      },
    ],
  },
];

/**
 * Builds the initial seeded application state (Courses, FSRS cards with due review cards
 * across multiple concepts so Interleaving works out of the box, and varied BKT states).
 */
export function createEmptyLearningState(): PersistedLearningState {
  return {
    version: 4,
    courses: [],
    cards: [],
    bktStates: {},
    examAttempts: [],
    fsrsSettings: {
      desiredRetention: 0.9,
      easyDays: [0], // Sunday default Easy Day
    },
    activeCourseId: "",
    theme: "light",
    readingFont: "sans",
    locale: "de",
  };
}

export function createSeedLearningState(): PersistedLearningState {
  const now = new Date();
  const pastOneHour = new Date(now.getTime() - 60 * 60 * 1000);
  const pastTwoHours = new Date(now.getTime() - 2 * 60 * 60 * 1000);

  // Seed FSRS cards: 4 consolidation cards (reps >= 1, due now) across 3 concepts -> demonstrates Interleaving immediately!
  // Plus 2 newly introduced cards (reps === 0, due now).
  const makeReviewedDueFsrs = (offsetMinutes: number) => ({
    ...createInitialSerializedFsrsCard(
      new Date(now.getTime() - offsetMinutes * 60 * 1000)
    ),
    due: new Date(now.getTime() - offsetMinutes * 60 * 1000).toISOString(),
    stability: 2.4,
    difficulty: 5.1,
    elapsed_days: 1,
    scheduled_days: 1,
    reps: 2,
    lapses: 0,
    state: 2, // Review
    last_review: pastTwoHours.toISOString(),
  });

  const cards: RecallCard[] = [
    {
      id: "card-seed-1",
      courseId: "mikro-1",
      conceptId: "mikro-c-elastizitaet",
      conceptTitle: "Direkte Preiselastizität",
      passageId: "mikro-p1",
      sectionLabel: "Abschnitt 1 · S. 1",
      front:
        "Wie lautet die Formel der direkten Preiselastizität $\\varepsilon_{x,p}$, und welche Einheit hat sie?",
      back: "$\\varepsilon_{x,p} = \\frac{\\partial x}{\\partial p} \\cdot \\frac{p}{x}$. Sie ist vollständig **dimensionslos**, da sich Einheiten im Quotienten relativer Änderungen herauskürzen.",
      createdAt: pastTwoHours.toISOString(),
      fsrs: makeReviewedDueFsrs(90),
    },
    {
      id: "card-seed-2",
      courseId: "mikro-1",
      conceptId: "mikro-c-elastizitaet",
      conceptTitle: "Direkte Preiselastizität",
      passageId: "mikro-p1",
      sectionLabel: "Abschnitt 1 · S. 1",
      front:
        "Wie verändert sich der Gesamtumsatz $R = p \\cdot x$ bei einer Preiserhöhung, wenn die Nachfrage unelastisch ($|\\varepsilon| < 1$) ist?",
      back: "Der Gesamtumsatz **steigt**, weil der positive Preiseffekt den unterproportionalen Mengenrückgang überkompensiert.",
      createdAt: pastTwoHours.toISOString(),
      fsrs: makeReviewedDueFsrs(80),
    },
    {
      id: "card-seed-3",
      courseId: "mikro-1",
      conceptId: "mikro-c-amoroso",
      conceptTitle: "Amoroso-Robinson-Relation",
      passageId: "mikro-p2",
      sectionLabel: "Abschnitt 2 · S. 3",
      front:
        "Warum produziert ein gewinnmaximierender Monopolist mit $C'(x) > 0$ niemals im unelastischen Bereich der Nachfrage?",
      back: "Laut Amoroso-Robinson $R'(x) = p(1 + 1/\\varepsilon)$ ist der Grenzumsatz für $|\\varepsilon| < 1$ negativ und kann daher niemals gleich $C'(x) > 0$ sein.",
      createdAt: pastTwoHours.toISOString(),
      fsrs: makeReviewedDueFsrs(70),
    },
    {
      id: "card-seed-4",
      courseId: "mikro-1",
      conceptId: "mikro-c-inzidenz",
      conceptTitle: "Steuerinzidenz & Wohlfahrtsverlust",
      passageId: "mikro-p3",
      sectionLabel: "Abschnitt 3 · S. 6",
      front:
        "Welche Marktseite trägt bei einer Mengensteuer $t$ den größeren Teil der ökonomischen Steuerlast — und wovon hängt die Höhe des Harberger-Dreiecks ab?",
      back: "Die **unelastischere Marktseite** trägt die Hauptlast (unabhängig von der formalen Zahllast). Der Wohlfahrtsverlust $\\text{DWL} = \\frac{1}{2} t \\Delta x$ steigt mit der Elastizität beider Seiten.",
      createdAt: pastTwoHours.toISOString(),
      fsrs: makeReviewedDueFsrs(60),
    },
    {
      id: "card-seed-5",
      courseId: "wrecht-1",
      conceptId: "recht-c-kartell",
      conceptTitle: "Tatbestand des Kartellverbots",
      passageId: "recht-p1",
      sectionLabel: "Abschnitt 1 · S. 1",
      front:
        "Erfasst § 1 GWB auch formlose Preisabsprachen ohne schriftlichen Vertrag?",
      back: "Ja — als **abgestimmte Verhaltensweise** genügt bereits informelle Koordination, die strategische Marktunsicherheit beseitigt.",
      createdAt: pastOneHour.toISOString(),
      fsrs: createInitialSerializedFsrsCard(pastOneHour),
    },
    {
      id: "card-seed-6",
      courseId: "wrecht-1",
      conceptId: "recht-c-freistellung",
      conceptTitle: "Freistellung & Effizienzdefense (§ 2 GWB)",
      passageId: "recht-p2",
      sectionLabel: "Abschnitt 2 · S. 4",
      front:
        "Welche vier kumulativen Kriterien fordert § 2 Abs. 1 GWB für eine Freistellung vom Kartellverbot?",
      back: "(1) Effizienzgewinne, (2) angemessene Verbraucherbeteiligung, (3) Unerlässlichkeit der Beschränkung, (4) kein Ausschluss des Restwettbewerbs.",
      createdAt: pastOneHour.toISOString(),
      fsrs: createInitialSerializedFsrsCard(pastOneHour),
    },
  ];

  // Seed BKT states across all 3 scaffolding bands so Worked Example, Completion, and Transfer are directly observable
  const bktStates: Record<string, BktConceptState> = {
    "mikro-c-elastizitaet": createInitialBktState({
      conceptId: "mikro-c-elastizitaet",
      courseId: "mikro-1",
      conceptTitle: "Direkte Preiselastizität",
      initialPKnown: 0.25, // Low -> Worked Example + Self-Explanation
    }),
    "mikro-c-amoroso": createInitialBktState({
      conceptId: "mikro-c-amoroso",
      courseId: "mikro-1",
      conceptTitle: "Amoroso-Robinson-Relation",
      initialPKnown: 0.54, // Medium -> Completion Problem (Fading)
    }),
    "mikro-c-inzidenz": createInitialBktState({
      conceptId: "mikro-c-inzidenz",
      courseId: "mikro-1",
      conceptTitle: "Steuerinzidenz & Wohlfahrtsverlust",
      initialPKnown: 0.78, // High -> Free Transfer Task
    }),
    "recht-c-kartell": createInitialBktState({
      conceptId: "recht-c-kartell",
      courseId: "wrecht-1",
      conceptTitle: "Tatbestand des Kartellverbots",
      initialPKnown: 0.32, // Low -> Worked Example
    }),
    "recht-c-freistellung": createInitialBktState({
      conceptId: "recht-c-freistellung",
      courseId: "wrecht-1",
      conceptTitle: "Freistellung & Effizienzdefense (§ 2 GWB)",
      initialPKnown: 0.58, // Medium -> Completion Problem
    }),
  };

  return {
    version: 2,
    courses: DEMO_COURSES,
    cards,
    bktStates,
    examAttempts: [],
    fsrsSettings: DEFAULT_FSRS_SETTINGS,
    activeCourseId: "mikro-1",
    theme: "dark",
    locale: "en",
  };
}

/**
 * Returns the localized view of a course: built-in demo courses seamlessly switch
 * between English and German (preserving any appended user chunks), while user-uploaded
 * courses remain untouched in their original language.
 */
export function getLocalizedCourse(course: Course, locale: Locale): Course {
  if (!course.isDemo) return course;
  const sourceList = locale === "en" ? DEMO_COURSES_EN : DEMO_COURSES;
  const base = sourceList.find((c) => c.id === course.id);
  if (!base) return course;

  const baseChunkIds = new Set(base.chunks.map((c) => c.id));
  const extraChunks = course.chunks.filter((c) => !baseChunkIds.has(c.id));
  if (extraChunks.length === 0) return base;

  const baseConceptIds = new Set(base.concepts.map((c) => c.id));
  const extraConcepts = course.concepts.filter((c) => !baseConceptIds.has(c.id));
  const baseTaskIds = new Set(base.tasks.map((t) => t.id));
  const extraTasks = course.tasks.filter((t) => !baseTaskIds.has(t.id));
  const baseExamIds = new Set(base.examQuestions.map((q) => q.id));
  const extraExams = course.examQuestions.filter((q) => !baseExamIds.has(q.id));

  return {
    ...base,
    sourceFiles: course.sourceFiles,
    chunks: [...base.chunks, ...extraChunks],
    concepts: [...base.concepts, ...extraConcepts],
    tasks: [...base.tasks, ...extraTasks],
    examQuestions: [...base.examQuestions, ...extraExams],
  };
}

/**
 * Localizes built-in seed FSRS cards while preserving all live FSRS scheduling metrics.
 */
export function getLocalizedCard(card: RecallCard, locale: Locale): RecallCard {
  if (locale === "de") return card;
  const enText = SEED_CARD_TEXTS_EN[card.id];
  if (!enText) return card;
  return {
    ...card,
    conceptTitle: enText.conceptTitle,
    sectionLabel: enText.sectionLabel,
    front: enText.front,
    back: enText.back,
  };
}

export function getLocalizedConceptTitle(
  conceptId: string,
  fallback: string,
  locale: Locale
): string {
  const list = locale === "en" ? DEMO_COURSES_EN : DEMO_COURSES;
  for (const c of list) {
    const found = c.concepts.find((x) => x.id === conceptId);
    if (found) return found.title;
  }
  return fallback;
}
