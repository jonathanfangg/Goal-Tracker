import { describe, expect, it } from "vitest";

import {
  groupGoalsByMember,
  reduceLastActivityByMember,
  toDashboardActivity
} from "@/server/dashboard";
import type { WeeklyGoal } from "@/server/weekly-goals";

function buildGoal(overrides: Partial<WeeklyGoal> = {}): WeeklyGoal {
  return {
    category: "Reading",
    createdAt: "2026-06-01T12:00:00.000Z",
    description: null,
    displayUnit: "pages",
    groupId: "group-id",
    id: "goal-id",
    isDeletable: false,
    isEditable: false,
    isOwnGoal: false,
    loggedAmount: 0,
    metricType: "pages",
    metricUnit: null,
    ownerName: "Group member",
    progress: {
      cappedProgressPercentage: 0,
      expectedPercentage: 0,
      progressPercentage: 0,
      status: "not_started",
      statusLabel: "Not Started",
      weekElapsedFraction: 0
    },
    targetAmount: 100,
    title: "Read every night",
    updatedAt: "2026-06-01T12:00:00.000Z",
    userId: "member-a",
    weekStartDate: "2026-06-01",
    ...overrides
  };
}

describe("reduceLastActivityByMember", () => {
  it("keeps the latest timestamp per member regardless of order", () => {
    expect(
      reduceLastActivityByMember([
        { activity_timestamp: "2026-06-02T09:00:00.000Z", user_id: "a" },
        { activity_timestamp: "2026-06-04T09:00:00.000Z", user_id: "a" },
        { activity_timestamp: "2026-06-03T09:00:00.000Z", user_id: "b" }
      ])
    ).toEqual({
      a: "2026-06-04T09:00:00.000Z",
      b: "2026-06-03T09:00:00.000Z"
    });
  });

  it("returns an empty map when there is no activity", () => {
    expect(reduceLastActivityByMember([])).toEqual({});
  });
});

describe("toDashboardActivity", () => {
  it("maps a joined activity row to a compact preview item", () => {
    expect(
      toDashboardActivity({
        activity_timestamp: "2026-06-03T12:30:00.000Z",
        amount: "2.5",
        id: "log-id",
        profiles: { display_name: "Alex" },
        weekly_goals: {
          metric_type: "hours",
          metric_unit: null,
          title: "MCAT studying"
        }
      })
    ).toEqual({
      amount: 2.5,
      displayUnit: "hours",
      goalTitle: "MCAT studying",
      id: "log-id",
      ownerName: "Alex",
      timestamp: "2026-06-03T12:30:00.000Z"
    });
  });

  it("uses the custom unit when present", () => {
    expect(
      toDashboardActivity({
        activity_timestamp: "2026-06-03T12:30:00.000Z",
        amount: 3,
        id: "log-id",
        profiles: [{ display_name: "Jonathan" }],
        weekly_goals: [
          {
            metric_type: "custom",
            metric_unit: "drafts",
            title: "Write drafts"
          }
        ]
      }).displayUnit
    ).toBe("drafts");
  });
});

describe("groupGoalsByMember", () => {
  const members = [
    { name: "Alex", profileId: "member-a" },
    { name: "Jonathan", profileId: "member-b" }
  ];

  it("groups goals under each member and attaches last activity", () => {
    const result = groupGoalsByMember({
      currentProfileId: "member-b",
      goals: [
        buildGoal({ id: "goal-1", userId: "member-a" }),
        buildGoal({ id: "goal-2", userId: "member-b" }),
        buildGoal({ id: "goal-3", userId: "member-b" })
      ],
      lastActivityByMember: { "member-a": "2026-06-03T09:00:00.000Z" },
      members
    });

    // Current user sorts first.
    expect(result.map((member) => member.profileId)).toEqual([
      "member-b",
      "member-a"
    ]);
    expect(result[0].goals.map((goal) => goal.id)).toEqual([
      "goal-2",
      "goal-3"
    ]);
    expect(result[0].isCurrentUser).toBe(true);
    expect(result[0].lastActivityAt).toBeNull();
    expect(result[1].lastActivityAt).toBe("2026-06-03T09:00:00.000Z");
  });

  it("includes members who have no goals this week", () => {
    const result = groupGoalsByMember({
      currentProfileId: "member-a",
      goals: [],
      lastActivityByMember: {},
      members
    });

    expect(result).toHaveLength(2);
    expect(result.every((member) => member.goals.length === 0)).toBe(true);
  });
});
