/**
 * The app's single UI language, chosen at build time with
 * NEXT_PUBLIC_APP_LOCALE.
 *
 * The raw value is trimmed and lowercased first: a stray space or newline
 * pasted into a hosting dashboard (where secrets cannot be re-read) used to
 * make the strict comparison fail and silently serve the app in English.
 * An unset or unknown value falls back to Spanish, which is this fork's
 * language; the test suite pins English explicitly in vitest.config.ts.
 */
export const SUPPORTED_APP_LOCALES = ["en", "pt", "es", "ko"] as const;

export type AppLocale = (typeof SUPPORTED_APP_LOCALES)[number];

export const DEFAULT_APP_LOCALE: AppLocale = "es";

export function resolveAppLocale(raw: string | null | undefined): AppLocale {
  const value = (raw ?? "").trim().toLowerCase();
  return (SUPPORTED_APP_LOCALES as readonly string[]).includes(value)
    ? (value as AppLocale)
    : DEFAULT_APP_LOCALE;
}
