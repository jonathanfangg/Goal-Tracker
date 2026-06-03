import { describe, expect, it } from "vitest";

import {
  formatDuration,
  formatDurationSuffix,
  getDurationMinutes
} from "@/lib/activity/duration";

describe("getDurationMinutes", () => {
  it("returns the whole-minute span between start and end", () => {
    expect(
      getDurationMinutes(
        "2026-06-02T20:53:00.000Z",
        "2026-06-03T00:38:00.000Z"
      )
    ).toBe(225);
  });

  it("clamps negative or invalid spans to zero", () => {
    expect(
      getDurationMinutes(
        "2026-06-02T20:00:00.000Z",
        "2026-06-02T19:00:00.000Z"
      )
    ).toBe(0);
    expect(getDurationMinutes("not-a-date", "2026-06-02T19:00:00.000Z")).toBe(0);
  });
});

describe("formatDuration", () => {
  it("formats hours and minutes", () => {
    expect(formatDuration(225)).toBe("3 hrs 45 min");
  });

  it("uses a singular hour and omits zero parts", () => {
    expect(formatDuration(60)).toBe("1 hr");
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(120)).toBe("2 hrs");
  });

  it("returns null for a zero-length span", () => {
    expect(formatDuration(0)).toBeNull();
    expect(formatDuration(-5)).toBeNull();
  });
});

describe("formatDurationSuffix", () => {
  it("prefixes a separator for a non-zero span", () => {
    expect(formatDurationSuffix(225)).toBe(" · 3 hrs 45 min");
  });

  it("returns an empty string for a zero-length span", () => {
    expect(formatDurationSuffix(0)).toBe("");
  });
});
