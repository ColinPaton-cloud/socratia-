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
  title: "Socratia — Evidenzbasierte Lernumgebung",
  description:
    "Ruhige, evidenzbasierte Studierenden-Lernumgebung mit deterministischem Bounded-Tutor (4-Stufen-Hint-Ladder, Answer-Leak- & Halluzinationsschutz), FSRS-Interleaving, BKT-Wissensmodell und No-AI Prüfungs-Check.",
  keywords: [
    "EdTech",
    "Bounded Tutor",
    "FSRS",
    "Bayesian Knowledge Tracing",
    "Active Recall",
    "Socratic Tutor",
    "Next.js",
    "TypeScript",
  ],
  openGraph: {
    title: "Socratia — Evidenzbasierte Lernumgebung",
    description:
      "Deterministische Lernwissenschaft steuert die KI: Bounded-Tutor, FSRS-Interleaving, BKT-Scaffolding und No-AI Prüfungs-Check.",
    type: "website",
    locale: "de_DE",
    siteName: "Socratia",
  },
  twitter: {
    card: "summary_large_image",
    title: "Socratia — Evidenzbasierte Lernumgebung",
    description:
      "Bounded-Tutor State-Machine, FSRS-Spaced-Repetition, BKT-Wissensmodell & No-AI Prüfungs-Check.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased selection:bg-[var(--highlight)]">
        <LearningProvider>{children}</LearningProvider>
      </body>
    </html>
  );
}
