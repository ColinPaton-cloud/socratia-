import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt =
  "Socratia — Fokussierte Lern-App für Studierende (Active Recall, FSRS & Bounded-Tutor)";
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
          backgroundColor: "#0E1713",
          color: "#E2DFD5",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          borderTop: "4px solid #D8B56C",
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
                width: "48px",
                height: "48px",
                borderRadius: "8px",
                border: "2px solid #D8B56C",
                backgroundColor: "#15221C",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "26px",
                fontWeight: 700,
                color: "#E2DFD5",
              }}
            >
              S
            </div>
            <span style={{ fontSize: "28px", fontWeight: 600 }}>Socratia</span>
          </div>

          <div
            style={{
              fontSize: "15px",
              fontFamily: "monospace",
              color: "#D8B56C",
              backgroundColor: "#15221C",
              border: "1px solid #2D4037",
              borderRadius: "6px",
              padding: "8px 16px",
            }}
          >
            Active Recall · Skript-Split-View · FSRS &amp; BKT
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "52px",
              lineHeight: 1.15,
              fontWeight: 600,
              maxWidth: "980px",
              color: "#E2DFD5",
            }}
          >
            Konzentriert für Hochschulklausuren lernen — mit deterministischer Lernwissenschaft.
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.45,
              color: "#B0B8B0",
              maxWidth: "880px",
            }}
          >
            4-Stufen-Hinweis-Leiter, Quellen-Vertrag, FSRS-Wiederholung, BKT-Scaffolding und KI-freier Prüfungs-Check.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            borderTop: "1px solid #2D4037",
            paddingTop: "24px",
            fontFamily: "monospace",
            fontSize: "16px",
            color: "#B0B8B0",
          }}
        >
          <span>Next.js · TypeScript</span>
          <span>·</span>
          <span>Bounded-Tutor</span>
          <span>·</span>
          <span>ts-fsrs &amp; BKT</span>
          <span>·</span>
          <span>Local-First IndexedDB</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
