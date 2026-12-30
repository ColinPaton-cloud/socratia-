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
          backgroundColor: "#0F1613",
          color: "#E4E0D5",
          padding: "64px 72px",
          fontFamily: "Georgia, serif",
          borderTop: "4px solid #D4A359",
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
                border: "2px solid #364C42",
                backgroundColor: "#16201C",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "30px",
                fontWeight: 700,
                color: "#E4E0D5",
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
                  color: "#A6AEA7",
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
              color: "#D4A359",
              backgroundColor: "#262319",
              border: "1px solid #D4A35966",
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
            borderTop: "1px solid #25352E",
            paddingTop: "24px",
            fontFamily: "monospace",
            fontSize: "16px",
            color: "#A6AEA7",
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
