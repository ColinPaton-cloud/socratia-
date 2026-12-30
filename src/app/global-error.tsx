"use client";

import React from "react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Root-level Error Boundary (.agents/rules/security-and-stability.md):
 * Renders its own <html> and <body> tags when the root layout fails.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="de" data-theme="dark">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#0E1713",
          color: "#E2DFD5",
          fontFamily:
            '"Atkinson Hyperlegible Next", "Noto Sans", system-ui, sans-serif',
        }}
      >
        <main
          role="alert"
          style={{
            width: "100%",
            maxWidth: "520px",
            borderRadius: "12px",
            border: "1px solid #2D4037",
            backgroundColor: "#15221C",
            padding: "28px",
          }}
        >
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>
            Socratia konnte nicht geladen werden
          </h1>
          <p
            style={{
              marginTop: "10px",
              fontSize: "15px",
              lineHeight: 1.6,
              color: "#B0B8B0",
            }}
          >
            Es ist ein kritischer Anwendungsfehler aufgetreten
            {error?.digest ? ` (Code: ${error.digest})` : ""}. Dein bisheriger
            Lernstand bleibt lokal im Browser gespeichert.
          </p>
          <div style={{ marginTop: "20px", display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                minHeight: "44px",
                padding: "0 16px",
                borderRadius: "6px",
                border: "none",
                backgroundColor: "#CFA95D",
                color: "#0D1612",
                fontWeight: 600,
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              Erneut versuchen
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                minHeight: "44px",
                padding: "0 16px",
                borderRadius: "6px",
                border: "1px solid #2D4037",
                backgroundColor: "#1D2E26",
                color: "#E2DFD5",
                fontWeight: 500,
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              Neu laden
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
