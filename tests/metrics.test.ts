import { describe, expect, it } from "vitest";

import { calculatePrivateBetaMetrics } from "@/server/metrics";

describe("calculatePrivateBetaMetrics", () => {
  it("calculates weekly activation, logging, completion, recap engagement, and retention", () => {
    const metrics = calculatePrivateBetaMetrics({
      activityRows: [
        { amount: "6", user_id: "member-a", weekly_goal_id: "goal-a" },
        { amount: 4, user_id: "member-a", weekly_goal_id: "goal-a" },
        { amount: "2", user_id: "member-b", weekly_goal_id: "goal-b" }
      ],
      approvedUserIds: ["member-a", "member-b", "member-c"],
      currentWeekGoals: [
        { id: "goal-a", target_amount: 10, user_id: "member-a" },
        { id: "goal-b", target_amount: "5", user_id: "member-b" }
      ],
      previousWeekGoals: [
        { id: "previous-a", target_amount: 10, user_id: "member-a" },
        { id: "previous-c", target_amount: 10, user_id: "member-c" }
      ],
      recapViewProfileIds: ["member-a", "member-a", "member-b"]
    });

    expect(metrics.weeklyActivation).toEqual({
      denominator: 3,
      numerator: 2,
      rate: 2 / 3
    });
    expect(metrics.activityLogsPerActiveUser).toEqual({
      activeUsers: 2,
      average: 1.5,
      totalLogs: 3
    });
    expect(metrics.goalCompletion).toEqual({
      denominator: 2,
      numerator: 1,
      rate: 0.5
    });
    expect(metrics.recapEngagement).toEqual({
      denominator: 2,
      numerator: 2,
      rate: 1
    });
    expect(metrics.weekTwoRetention).toEqual({
      denominator: 2,
      numerator: 1,
      rate: 0.5
    });
  });

  it("returns zero rates when denominators are empty", () => {
    const metrics = calculatePrivateBetaMetrics({
      activityRows: [],
      approvedUserIds: [],
      currentWeekGoals: [],
      previousWeekGoals: [],
      recapViewProfileIds: []
    });

    expect(metrics.weeklyActivation.rate).toBe(0);
    expect(metrics.activityLogsPerActiveUser.average).toBe(0);
    expect(metrics.goalCompletion.rate).toBe(0);
    expect(metrics.recapEngagement.rate).toBe(0);
    expect(metrics.weekTwoRetention.rate).toBe(0);
  });
});
