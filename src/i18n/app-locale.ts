/**
 * The app's single UI language.
 *
 * This fork is always in Spanish. The NEXT_PUBLIC_APP_LOCALE hosting variable
 * is deliberately ignored: it is a secret in Vercel (its value cannot be read
 * back), it is baked in at build time, and a wrong or invisible value used to
 * silently serve the whole app in English. The test suite is the one place
 * that still honours it, because it pins the English catalogue in
 * vitest.config.ts.
 */
export const SUPPORTED_APP_LOCALES = ["en", "pt", "es", "ko"] as const;

export type AppLocale = (typeof SUPPORTED_APP_LOCALES)[number];

export const APP_LOCALE: AppLocale = "es";

export function resolveAppLocale(raw: string | null | undefined): AppLocale {
  if (!process.env.VITEST) return APP_LOCALE;
  const value = (raw ?? "").trim().toLowerCase();
  return (SUPPORTED_APP_LOCALES as readonly string[]).includes(value)
    ? (value as AppLocale)
    : APP_LOCALE;
}
