import { describe, expect, it } from "vitest";

import {
  type DashboardActivity,
  groupActivitiesByGoal,
  groupGoalsByMember,
  lastActivityByMember,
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

function buildActivity(
  overrides: Partial<DashboardActivity> = {}
): DashboardActivity {
  return {
    amount: 5,
    displayUnit: "pages",
    durationMinutes: 0,
    goalCategory: "Reading",
    goalId: "goal-1",
    goalTitle: "Read every night",
    id: "activity-1",
    note: null,
    ownerName: "Alex",
    proofPhotoUrl: "https://example.com/p.jpg",
    timestamp: "2026-06-02T09:00:00.000Z",
    userId: "member-a",
    ...overrides
  };
}

describe("toDashboardActivity", () => {
  it("maps a joined row and signed url into an activity", () => {
    expect(
      toDashboardActivity(
        {
          activity_timestamp: "2026-06-03T12:30:00.000Z",
          amount: "2.5",
          ended_at: "2026-06-03T13:15:00.000Z",
          id: "log-id",
          note: "Morning session",
          profiles: { display_name: "Alex" },
          proof_photo_path: "group/profile/log.jpg",
          user_id: "member-a",
          weekly_goal_id: "goal-7",
          weekly_goals: {
            category: "MCAT",
            metric_type: "hours",
            metric_unit: null,
            title: "MCAT studying"
          }
        },
        "https://example.com/signed.jpg"
      )
    ).toEqual({
      amount: 2.5,
      displayUnit: "hours",
      durationMinutes: 45,
      goalCategory: "MCAT",
      goalId: "goal-7",
      goalTitle: "MCAT studying",
      id: "log-id",
      note: "Morning session",
      ownerName: "Alex",
      proofPhotoUrl: "https://example.com/signed.jpg",
      timestamp: "2026-06-03T12:30:00.000Z",
      userId: "member-a"
    });
  });
});

describe("groupActivitiesByGoal", () => {
  it("buckets activities under their goal id", () => {
    const result = groupActivitiesByGoal([
      buildActivity({ goalId: "goal-1", id: "a1" }),
      buildActivity({ goalId: "goal-1", id: "a2" }),
      buildActivity({ goalId: "goal-2", id: "a3" })
    ]);

    expect(result["goal-1"].map((activity) => activity.id)).toEqual([
      "a1",
      "a2"
    ]);
    expect(result["goal-2"].map((activity) => activity.id)).toEqual(["a3"]);
  });
});

describe("lastActivityByMember", () => {
  it("keeps the latest timestamp per member", () => {
    expect(
      lastActivityByMember([
        buildActivity({ timestamp: "2026-06-02T09:00:00.000Z", userId: "a" }),
        buildActivity({ timestamp: "2026-06-04T09:00:00.000Z", userId: "a" }),
        buildActivity({ timestamp: "2026-06-03T09:00:00.000Z", userId: "b" })
      ])
    ).toEqual({
      a: "2026-06-04T09:00:00.000Z",
      b: "2026-06-03T09:00:00.000Z"
    });
  });
});

describe("groupGoalsByMember", () => {
  const members = [
    { name: "Alex", profileId: "member-a" },
    { name: "Jonathan", profileId: "member-b" }
  ];

  it("attaches contributing activities to each goal, current user first", () => {
    const result = groupGoalsByMember({
      activitiesByGoal: {
        "goal-1": [buildActivity({ goalId: "goal-1", id: "a1" })]
      },
      currentProfileId: "member-b",
      goals: [
        buildGoal({ id: "goal-1", userId: "member-a" }),
        buildGoal({ id: "goal-2", userId: "member-b" })
      ],
      lastActivity: { "member-a": "2026-06-02T09:00:00.000Z" },
      members
    });

    expect(result.map((member) => member.profileId)).toEqual([
      "member-b",
      "member-a"
    ]);

    const alex = result[1];
    expect(alex.goals[0].activities.map((activity) => activity.id)).toEqual([
      "a1"
    ]);
    expect(alex.lastActivityAt).toBe("2026-06-02T09:00:00.000Z");

    const jonathan = result[0];
    expect(jonathan.goals[0].activities).toEqual([]);
    expect(jonathan.lastActivityAt).toBeNull();
  });

  it("includes members with no goals this week", () => {
    const result = groupGoalsByMember({
      activitiesByGoal: {},
      currentProfileId: "member-a",
      goals: [],
      lastActivity: {},
      members
    });

    expect(result).toHaveLength(2);
    expect(result.every((member) => member.goals.length === 0)).toBe(true);
  });
});
