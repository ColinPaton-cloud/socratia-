import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt =
  "Socratia — Evidenzbasierte Lernumgebung mit Bounded-Tutor, FSRS & BKT";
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
          backgroundColor: "#FBF9F3",
          color: "#1A1A1A",
          padding: "64px 72px",
          fontFamily: "Georgia, serif",
        }}
      >
        {/* Top editorial eyebrow */}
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
                borderRadius: "12px",
                border: "2px solid #E8E5DC",
                backgroundColor: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "30px",
                fontWeight: 700,
                color: "#C8553D",
              }}
            >
              S
            </div>
            <span style={{ fontSize: "28px", fontWeight: 600 }}>Socratia</span>
          </div>

          <div
            style={{
              fontSize: "16px",
              fontFamily: "monospace",
              color: "#C8553D",
              backgroundColor: "#F9EAE6",
              border: "1px solid #C8553D40",
              borderRadius: "999px",
              padding: "8px 18px",
            }}
          >
            EVIDENZBASIERTE LERNUMGEBUNG
          </div>
        </div>

        {/* Center headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "58px",
              lineHeight: 1.12,
              fontWeight: 600,
              maxWidth: "960px",
            }}
          >
            Deterministische Lernwissenschaft steuert die KI — nicht umgekehrt.
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.45,
              color: "#5F5E5C",
              fontFamily: "sans-serif",
              maxWidth: "880px",
            }}
          >
            Bounded-Tutor mit 4-Stufen-Hint-Ladder, Answer-Leak-Schutz,
            FSRS-Interleaving, inspektierbarem BKT-Modell und No-AI
            Prüfungs-Check.
          </div>
        </div>

        {/* Bottom 4 pillars */}
        <div
          style={{
            display: "flex",
            gap: "16px",
            borderTop: "1px solid #E8E5DC",
            paddingTop: "24px",
            fontFamily: "monospace",
            fontSize: "16px",
            color: "#5F5E5C",
          }}
        >
          <span>Next.js · TypeScript</span>
          <span>·</span>
          <span>Bounded-Tutor State-Machine</span>
          <span>·</span>
          <span>ts-fsrs &amp; BKT</span>
          <span>·</span>
          <span>Gemini API + KaTeX</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
