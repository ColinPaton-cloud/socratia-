import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";
import { LearningProvider } from "@/context/LearningContext";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? process.env.NEXT_PUBLIC_SITE_URL
  : process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Socratia — Fokussierte Lern-App für Studierende",
  description:
    "Ruhiges Arbeitswerkzeug für konzentrierte Klausurvorbereitung: Active Recall (FSRS), Split-View-Skriptarbeit, deterministischer Sokratischer Tutor, BKT und KI-freier Prüfungs-Check.",
  keywords: [
    "Active Recall",
    "FSRS",
    "Bounded Tutor",
    "Bayesian Knowledge Tracing",
    "Klausurvorbereitung",
    "Next.js",
    "TypeScript",
  ],
  openGraph: {
    title: "Socratia — Fokussierte Lern-App für Studierende",
    description:
      "Active Recall (FSRS), Skript-Split-View, deterministischer Sokratischer Tutor, BKT-Scaffolding und KI-freier Prüfungs-Check.",
    type: "website",
    locale: "de_DE",
    siteName: "Socratia",
  },
  twitter: {
    card: "summary_large_image",
    title: "Socratia — Fokussierte Lern-App für Studierende",
    description:
      "Bounded-Tutor State Machine, FSRS Spaced Repetition, inspektierbares BKT-Modell & KI-freier Prüfungs-Check.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" data-theme="light" data-reading-font="sans" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Alegreya:ital,wght@0,400..600;1,400..600&family=Atkinson+Hyperlegible+Next:ital,wght@0,400..700;1,400..700&family=JetBrains+Mono:wght@400;500&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">
        <LearningProvider>{children}</LearningProvider>
      </body>
    </html>
  );
}
