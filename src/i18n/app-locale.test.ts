import { describe, expect, it, vi } from "vitest";
import { resolveAppLocale } from "./app-locale";

describe("resolveAppLocale", () => {
  it("under test, honours each supported locale", () => {
    for (const l of ["en", "pt", "es", "ko"]) expect(resolveAppLocale(l)).toBe(l);
  });

  it("under test, ignores stray whitespace and case", () => {
    expect(resolveAppLocale("es\n")).toBe("es");
    expect(resolveAppLocale("  EN ")).toBe("en");
  });

  it("falls back to Spanish when unset or unknown", () => {
    expect(resolveAppLocale(undefined)).toBe("es");
    expect(resolveAppLocale("")).toBe("es");
    expect(resolveAppLocale("fr")).toBe("es");
  });

  it("outside tests it is always Spanish, whatever the variable says", () => {
    vi.stubEnv("VITEST", "");
    expect(resolveAppLocale("en")).toBe("es");
    expect(resolveAppLocale("ko")).toBe("es");
    vi.unstubAllEnvs();
  });
});
