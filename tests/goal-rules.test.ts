import { describe, expect, it } from "vitest";

import { GOAL_CATEGORIES } from "@/lib/goals/constants";
import {
  getCurrentWeekStartDate,
  getGoalDisplayUnit,
  getGoalEditDeadline,
  getPreviousWeekStartDate,
  hasWeekEnded,
  isGoalEditable,
  normalizeWeekStartDate,
  parseGoalFormData
} from "@/lib/goals/rules";

function buildFormData(entries: Record<string, string>) {
  const formData = new FormData();

  Object.entries(entries).forEach(([key, value]) => {
    formData.set(key, value);
  });

  return formData;
}

describe("weekly goal rules", () => {
  it("uses the V1 goal category list", () => {
    expect(GOAL_CATEGORIES).toEqual([
      "Reading",
      "LeetCode",
      "Running",
      "Lifting",
      "Other"
    ]);
  });

  it("normalizes any selected day to the Monday week start", () => {
    expect(normalizeWeekStartDate("2026-06-03")).toBe("2026-06-01");
    expect(normalizeWeekStartDate("2026-06-07")).toBe("2026-06-01");
    expect(normalizeWeekStartDate("2026-06-08")).toBe("2026-06-08");
  });

  it("calculates the current week start in Eastern time", () => {
    expect(getCurrentWeekStartDate(new Date("2026-06-03T06:00:00.000Z"))).toBe(
      "2026-06-01"
    );
  });

  it("uses Monday 11:59 PM Eastern as the edit deadline", () => {
    expect(getGoalEditDeadline("2026-06-01")?.toISOString()).toBe(
      "2026-06-02T03:59:59.000Z"
    );
    expect(getGoalEditDeadline("2026-01-05")?.toISOString()).toBe(
      "2026-01-06T04:59:59.000Z"
    );
  });

  it("allows goal edits until the deadline and blocks them after", () => {
    expect(isGoalEditable("2026-06-01", new Date("2026-06-02T03:59:59Z"))).toBe(
      true
    );
    expect(isGoalEditable("2026-06-01", new Date("2026-06-02T04:00:00Z"))).toBe(
      false
    );
  });

  it("steps back one week from a week start date", () => {
    expect(getPreviousWeekStartDate("2026-06-01")).toBe("2026-05-25");
    expect(getPreviousWeekStartDate("2026-01-05")).toBe("2025-12-29");
  });

  it("reports whether a week has ended in Eastern time", () => {
    // Week of 2026-06-01 ends Mon 2026-06-08 00:00 ET (04:00 UTC).
    expect(hasWeekEnded("2026-06-01", new Date("2026-06-08T03:59:59Z"))).toBe(
      false
    );
    expect(hasWeekEnded("2026-06-01", new Date("2026-06-08T04:00:00Z"))).toBe(
      true
    );
  });

  it("parses valid goal form data", () => {
    const result = parseGoalFormData(
      buildFormData({
        category: "Other",
        customCategory: "Applications",
        description: "Draft essays",
        metricType: "custom",
        metricUnit: "drafts",
        targetAmount: "3",
        title: "Write application drafts",
        weekStartDate: "2026-06-03"
      })
    );

    expect(result).toEqual({
      fields: {
        category: "Applications",
        description: "Draft essays",
        metricType: "custom",
        metricUnit: "drafts",
        targetAmount: 3,
        title: "Write application drafts",
        weekStartDate: "2026-06-01"
      },
      ok: true
    });
  });

  it("rejects invalid target amounts", () => {
    const result = parseGoalFormData(
      buildFormData({
        category: "Reading",
        metricType: "pages",
        targetAmount: "0",
        title: "Read",
        weekStartDate: "2026-06-01"
      })
    );

    expect(result).toEqual({
      error: "Target amount must be greater than zero.",
      ok: false
    });
  });

  it("requires custom units for custom metrics", () => {
    const result = parseGoalFormData(
      buildFormData({
        category: "Other",
        customCategory: "Applications",
        metricType: "custom",
        targetAmount: "2",
        title: "Applications",
        weekStartDate: "2026-06-01"
      })
    );

    expect(result).toEqual({
      error: "Enter a custom unit.",
      ok: false
    });
  });

  it("displays custom units consistently", () => {
    expect(getGoalDisplayUnit("custom", "drafts")).toBe("drafts");
    expect(getGoalDisplayUnit("hours", null)).toBe("hours");
  });
});
