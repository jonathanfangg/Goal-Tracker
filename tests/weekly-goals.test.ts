import { describe, expect, it } from "vitest";

import type { ApprovedGroupAccess } from "@/server/group-access";
import {
  buildWeeklyGoalMutation,
  sumActivityAmountsByGoal,
  toWeeklyGoal,
  type WeeklyGoalRow
} from "@/server/weekly-goals";

const access: ApprovedGroupAccess = {
  group: {
    id: "group-id",
    name: "Accountability Group"
  },
  membershipId: "membership-id",
  profile: {
    displayName: "Jonathan",
    email: "jonathan@example.com",
    id: "profile-id"
  },
  role: "member",
  status: "approved"
};

const weeklyGoalRow: WeeklyGoalRow = {
  category: "Reading",
  created_at: "2026-05-31T12:00:00.000Z",
  description: "Finish one book",
  group_id: "group-id",
  id: "goal-id",
  metric_type: "pages",
  metric_unit: null,
  profiles: {
    display_name: "Jonathan",
    id: "profile-id"
  },
  target_amount: "120",
  title: "Read every night",
  updated_at: "2026-06-01T12:00:00.000Z",
  user_id: "profile-id",
  week_start_date: "2026-06-01"
};

describe("weekly goal mapping", () => {
  it("maps database rows to UI goals with owner and edit state", () => {
    expect(
      toWeeklyGoal(
        weeklyGoalRow,
        "profile-id",
        4,
        new Date("2026-06-01T03:59:59.000Z")
      )
    ).toMatchObject({
      displayUnit: "pages",
      isDeletable: true,
      isEditable: true,
      isOwnGoal: true,
      loggedAmount: 4,
      ownerName: "Jonathan",
      targetAmount: 120
    });
  });

  it("embeds progress and status computed from the logged amount", () => {
    const goal = toWeeklyGoal(
      weeklyGoalRow,
      "profile-id",
      30,
      new Date("2026-06-04T16:00:00.000Z")
    );

    expect(goal.progress).toMatchObject({
      progressPercentage: 25,
      status: "behind"
    });
  });

  it("does not mark other members' goals as editable", () => {
    expect(
      toWeeklyGoal(
        {
          ...weeklyGoalRow,
          user_id: "other-profile-id"
        },
        "profile-id",
        0,
        new Date("2026-06-01T03:59:59.000Z")
      ).isEditable
    ).toBe(false);
  });

  it("does not mark locked own goals as editable", () => {
    expect(
      toWeeklyGoal(
        weeklyGoalRow,
        "profile-id",
        0,
        new Date("2026-06-01T04:00:00.000Z")
      ).isEditable
    ).toBe(false);
  });

  it("marks in-week auto-locked goals as deletable but not editable", () => {
    expect(
      toWeeklyGoal(
        {
          ...weeklyGoalRow,
          created_at: "2026-06-01T12:00:00.000Z"
        },
        "profile-id",
        0,
        new Date("2026-06-04T16:00:00.000Z")
      )
    ).toMatchObject({
      isDeletable: true,
      isEditable: false
    });
  });

  it("builds insert/update payloads from validated form fields", () => {
    expect(
      buildWeeklyGoalMutation(
        {
          category: "Applications",
          description: null,
          metricType: "custom",
          metricUnit: "drafts",
          targetAmount: 3,
          title: "Write application drafts",
          weekStartDate: "2026-06-01"
        },
        access
      )
    ).toEqual({
      category: "Applications",
      description: null,
      group_id: "group-id",
      metric_type: "custom",
      metric_unit: "drafts",
      target_amount: 3,
      title: "Write application drafts",
      user_id: "profile-id",
      week_start_date: "2026-06-01"
    });
  });

  it("sums logged activity by goal", () => {
    expect(
      sumActivityAmountsByGoal([
        {
          amount: "2.5",
          weekly_goal_id: "goal-one"
        },
        {
          amount: 1.5,
          weekly_goal_id: "goal-one"
        },
        {
          amount: "3",
          weekly_goal_id: "goal-two"
        }
      ])
    ).toEqual({
      "goal-one": 4,
      "goal-two": 3
    });
  });
});
