import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt =
  "Socratia — Evidence-Based AI Learning Workspace (Bounded-Tutor, FSRS & BKT)";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#121212",
          color: "#E0E0E0",
          padding: "64px 72px",
          fontFamily: "Georgia, serif",
          borderTop: "4px solid #DF7A64",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "8px",
                border: "2px solid #3E3E46",
                backgroundColor: "#1A1A1C",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "30px",
                fontWeight: 700,
                color: "#E0E0E0",
              }}
            >
              S
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "28px", fontWeight: 600 }}>Socratia</span>
              <span
                style={{
                  fontSize: "12px",
                  fontFamily: "monospace",
                  letterSpacing: "0.18em",
                  color: "#A6A49E",
                }}
              >
                BOUNDED TUTOR · FOLIO
              </span>
            </div>
          </div>

          <div
            style={{
              fontSize: "14px",
              fontFamily: "monospace",
              color: "#DF7A64",
              backgroundColor: "#2B1F1C",
              border: "1px solid #DF7A6455",
              borderRadius: "6px",
              padding: "8px 16px",
            }}
          >
            EVIDENCE-BASED LEARNING WORKSPACE
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "56px",
              lineHeight: 1.12,
              fontWeight: 600,
              maxWidth: "980px",
            }}
          >
            Deterministic learning science governs the AI — not the other way around.
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.45,
              color: "#A6A49E",
              fontFamily: "sans-serif",
              maxWidth: "880px",
            }}
          >
            Bounded-Tutor 4-stage hint ladder, answer-leak guard, FSRS
            interleaving, inspectable BKT model, and zero-AI exam calibration.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            borderTop: "1px solid #2C2C31",
            paddingTop: "24px",
            fontFamily: "monospace",
            fontSize: "16px",
            color: "#A6A49E",
          }}
        >
          <span>Next.js · TypeScript</span>
          <span>·</span>
          <span>Bounded-Tutor State Machine</span>
          <span>·</span>
          <span>ts-fsrs &amp; BKT</span>
          <span>·</span>
          <span>Gemini API + KaTeX · EN | DE</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
