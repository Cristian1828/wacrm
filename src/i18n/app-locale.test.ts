import { describe, expect, it } from "vitest";
import { resolveAppLocale } from "./app-locale";

describe("resolveAppLocale", () => {
  it("accepts each supported locale", () => {
    for (const l of ["en", "pt", "es", "ko"]) expect(resolveAppLocale(l)).toBe(l);
  });

  it("ignores stray whitespace and case from a hosting dashboard", () => {
    expect(resolveAppLocale("es\n")).toBe("es");
    expect(resolveAppLocale("  ES ")).toBe("es");
    expect(resolveAppLocale(" en\r\n")).toBe("en");
  });

  it("falls back to Spanish when unset or unknown", () => {
    expect(resolveAppLocale(undefined)).toBe("es");
    expect(resolveAppLocale("")).toBe("es");
    expect(resolveAppLocale("fr")).toBe("es");
  });
});
