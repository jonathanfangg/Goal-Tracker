import { describe, expect, it } from "vitest";

import {
  calculateGoalProgress,
  getGoalStatusLabel,
  getWeekElapsedFraction
} from "@/lib/goals/progress";
import { getWeekRange } from "@/lib/goals/rules";

const weekStartDate = "2026-06-01";
// Week runs Mon 2026-06-01 00:00 ET (04:00 UTC) to Mon 2026-06-08 00:00 ET.
const midWeek = new Date("2026-06-04T16:00:00.000Z");
const afterWeek = new Date("2026-06-08T05:00:00.000Z");

describe("week range", () => {
  it("spans Monday to Monday in Eastern time", () => {
    const range = getWeekRange(weekStartDate);

    expect(range?.start.toISOString()).toBe("2026-06-01T04:00:00.000Z");
    expect(range?.end.toISOString()).toBe("2026-06-08T04:00:00.000Z");
  });

  it("treats the midpoint as half the week elapsed", () => {
    expect(getWeekElapsedFraction(weekStartDate, midWeek)).toBeCloseTo(0.5, 5);
  });

  it("clamps elapsed fraction to the 0-1 range", () => {
    expect(
      getWeekElapsedFraction(weekStartDate, new Date("2026-05-30T00:00:00Z"))
    ).toBe(0);
    expect(getWeekElapsedFraction(weekStartDate, afterWeek)).toBe(1);
  });
});

describe("goal progress percentage", () => {
  it("computes 5 / 10 as 50 percent", () => {
    const progress = calculateGoalProgress({
      loggedAmount: 5,
      now: midWeek,
      targetAmount: 10,
      weekStartDate
    });

    expect(progress.progressPercentage).toBe(50);
    expect(progress.cappedProgressPercentage).toBe(50);
  });

  it("preserves over-completion but caps the visual percentage at 100", () => {
    const progress = calculateGoalProgress({
      loggedAmount: 12,
      now: midWeek,
      targetAmount: 10,
      weekStartDate
    });

    expect(progress.progressPercentage).toBe(120);
    expect(progress.cappedProgressPercentage).toBe(100);
    expect(progress.status).toBe("completed");
  });

  it("returns zero percent for a non-positive target", () => {
    const progress = calculateGoalProgress({
      loggedAmount: 5,
      now: midWeek,
      targetAmount: 0,
      weekStartDate
    });

    expect(progress.progressPercentage).toBe(0);
    expect(progress.cappedProgressPercentage).toBe(0);
  });
});

describe("goal status", () => {
  it("marks a goal not started when nothing is logged mid-week", () => {
    expect(
      calculateGoalProgress({
        loggedAmount: 0,
        now: midWeek,
        targetAmount: 10,
        weekStartDate
      }).status
    ).toBe("not_started");
  });

  it("marks a goal behind when far under pace", () => {
    expect(
      calculateGoalProgress({
        loggedAmount: 2,
        now: midWeek,
        targetAmount: 10,
        weekStartDate
      }).status
    ).toBe("behind");
  });

  it("marks a goal on track when matching pace", () => {
    expect(
      calculateGoalProgress({
        loggedAmount: 5,
        now: midWeek,
        targetAmount: 10,
        weekStartDate
      }).status
    ).toBe("on_track");
  });

  it("keeps a goal on track within the behind threshold", () => {
    expect(
      calculateGoalProgress({
        loggedAmount: 3,
        now: midWeek,
        targetAmount: 10,
        weekStartDate
      }).status
    ).toBe("on_track");
  });

  it("marks a goal ahead when above pace", () => {
    expect(
      calculateGoalProgress({
        loggedAmount: 8,
        now: midWeek,
        targetAmount: 10,
        weekStartDate
      }).status
    ).toBe("ahead");
  });

  it("marks a goal completed once the target is met", () => {
    expect(
      calculateGoalProgress({
        loggedAmount: 10,
        now: midWeek,
        targetAmount: 10,
        weekStartDate
      }).status
    ).toBe("completed");
  });

  it("marks an unmet goal missed after the week ends", () => {
    expect(
      calculateGoalProgress({
        loggedAmount: 5,
        now: afterWeek,
        targetAmount: 10,
        weekStartDate
      }).status
    ).toBe("missed");
  });

  it("still marks a met goal completed after the week ends", () => {
    expect(
      calculateGoalProgress({
        loggedAmount: 10,
        now: afterWeek,
        targetAmount: 10,
        weekStartDate
      }).status
    ).toBe("completed");
  });
});

describe("status labels", () => {
  it("renders human-readable text for each status", () => {
    expect(getGoalStatusLabel("not_started")).toBe("Not Started");
    expect(getGoalStatusLabel("behind")).toBe("Behind");
    expect(getGoalStatusLabel("on_track")).toBe("On Track");
    expect(getGoalStatusLabel("ahead")).toBe("Ahead");
    expect(getGoalStatusLabel("completed")).toBe("Completed");
    expect(getGoalStatusLabel("missed")).toBe("Missed");
  });
});
