import { describe, expect, it } from "vitest";
import { waitLabel } from "./wait-label";

const NOW = Date.parse("2026-11-28T12:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("waitLabel", () => {
  it("shows minutes under an hour", () => {
    expect(waitLabel(ago(10_000), NOW)).toBe("<1m");
    expect(waitLabel(ago(4 * MIN), NOW)).toBe("4m");
    expect(waitLabel(ago(59 * MIN + 59_000), NOW)).toBe("59m");
  });

  it("shows hours under a day", () => {
    expect(waitLabel(ago(60 * MIN), NOW)).toBe("1h");
    expect(waitLabel(ago(23 * HOUR + 59 * MIN), NOW)).toBe("23h");
  });

  it("shows days, capped at two digits", () => {
    expect(waitLabel(ago(DAY), NOW)).toBe("1d");
    expect(waitLabel(ago(400 * DAY), NOW)).toBe("99d");
  });

  it("never goes negative for a timestamp slightly in the future", () => {
    expect(waitLabel(new Date(NOW + 5 * MIN).toISOString(), NOW)).toBe("<1m");
  });

  it("returns empty for missing or invalid input", () => {
    expect(waitLabel(undefined, NOW)).toBe("");
    expect(waitLabel(null, NOW)).toBe("");
    expect(waitLabel("not-a-date", NOW)).toBe("");
  });
});
