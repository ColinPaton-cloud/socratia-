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
  title: "Socratia — Evidence-Based AI Learning Workspace",
  description:
    "Calm Editorial university study platform powered by deterministic learning science: Bounded-Tutor 4-stage hint ladder, answer-leak & hallucination guards, FSRS interleaving, inspectable BKT, and No-AI exam calibration.",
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
    title: "Socratia — Evidence-Based AI Learning Workspace",
    description:
      "Deterministic learning science governs the AI: Bounded-Tutor, FSRS interleaving, BKT scaffolding, and zero-AI exam check (EN | DE).",
    type: "website",
    locale: "en_US",
    siteName: "Socratia",
  },
  twitter: {
    card: "summary_large_image",
    title: "Socratia — Evidence-Based AI Learning Workspace",
    description:
      "Bounded-Tutor state machine, FSRS spaced repetition, inspectable BKT model & No-AI exam calibration.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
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
