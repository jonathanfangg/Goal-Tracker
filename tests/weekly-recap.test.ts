import { describe, expect, it } from "vitest";

import {
  buildRecapMembers,
  getDefaultRecapWeekStartDate,
  summarizeActivityByMember
} from "@/server/weekly-recap";
import type { WeeklyGoal } from "@/server/weekly-goals";

function buildGoal(overrides: Partial<WeeklyGoal> = {}): WeeklyGoal {
  return {
    category: "Running",
    createdAt: "2026-05-25T12:00:00.000Z",
    description: null,
    displayUnit: "miles",
    groupId: "group-id",
    id: "goal-id",
    isDeletable: false,
    isEditable: false,
    isOwnGoal: false,
    loggedAmount: 0,
    metricType: "miles",
    metricUnit: null,
    ownerName: "Group member",
    progress: {
      cappedProgressPercentage: 0,
      expectedPercentage: 100,
      progressPercentage: 0,
      status: "missed",
      statusLabel: "Missed",
      weekElapsedFraction: 1
    },
    targetAmount: 10,
    title: "Run weekly",
    updatedAt: "2026-05-25T12:00:00.000Z",
    userId: "member-a",
    weekStartDate: "2026-05-25",
    ...overrides
  };
}

describe("getDefaultRecapWeekStartDate", () => {
  it("defaults to the previous completed week", () => {
    expect(getDefaultRecapWeekStartDate(new Date("2026-06-03T12:00:00Z"))).toBe(
      "2026-05-25"
    );
  });
});

describe("summarizeActivityByMember", () => {
  it("counts logs and sums amounts per member", () => {
    expect(
      summarizeActivityByMember([
        { amount: "2", user_id: "member-a" },
        { amount: 3, user_id: "member-a" },
        { amount: "1.5", user_id: "member-b" }
      ])
    ).toEqual({
      "member-a": { count: 2, totalLoggedAmount: 5 },
      "member-b": { count: 1, totalLoggedAmount: 1.5 }
    });
  });

  it("returns an empty map with no activity", () => {
    expect(summarizeActivityByMember([])).toEqual({});
  });
});

describe("buildRecapMembers", () => {
  const members = [
    { name: "Alex", profileId: "member-a" },
    { name: "Jonathan", profileId: "member-b" }
  ];

  it("summarizes goals and totals per member with the current user first", () => {
    const result = buildRecapMembers({
      activityByMember: {
        "member-a": { count: 3, totalLoggedAmount: 12 }
      },
      currentProfileId: "member-b",
      goals: [
        buildGoal({
          id: "goal-completed",
          loggedAmount: 12,
          progress: {
            cappedProgressPercentage: 100,
            expectedPercentage: 100,
            progressPercentage: 120,
            status: "completed",
            statusLabel: "Completed",
            weekElapsedFraction: 1
          },
          targetAmount: 10,
          userId: "member-a"
        }),
        buildGoal({ id: "goal-missed", loggedAmount: 4, userId: "member-b" })
      ],
      members
    });

    expect(result.map((member) => member.profileId)).toEqual([
      "member-b",
      "member-a"
    ]);

    const alex = result[1];
    expect(alex.totalActivityCount).toBe(3);
    expect(alex.totalLoggedAmount).toBe(12);
    expect(alex.goals[0]).toMatchObject({
      finalLoggedAmount: 12,
      status: "completed",
      statusLabel: "Completed",
      targetAmount: 10
    });

    const jonathan = result[0];
    expect(jonathan.totalActivityCount).toBe(0);
    expect(jonathan.goals[0]).toMatchObject({
      finalLoggedAmount: 4,
      status: "missed"
    });
  });

  it("includes members who set no goals", () => {
    const result = buildRecapMembers({
      activityByMember: {},
      currentProfileId: "member-a",
      goals: [],
      members
    });

    expect(result).toHaveLength(2);
    expect(result.every((member) => member.goals.length === 0)).toBe(true);
    expect(result.every((member) => member.totalActivityCount === 0)).toBe(
      true
    );
  });
});
