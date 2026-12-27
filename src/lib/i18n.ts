import type { Locale } from "@/types/learning";

/**
 * Lightweight, zero-dependency bilingual helper (EN default for CV/international visitors,
 * DE 1-click toggle for German university study).
 */
export function pick<T>(locale: Locale, en: T, de: T): T {
  return locale === "en" ? en : de;
}
