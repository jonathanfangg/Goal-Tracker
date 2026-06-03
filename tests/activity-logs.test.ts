import { describe, expect, it } from "vitest";

import {
  buildActivityLogMutation,
  toActivityLog,
  toLoggableGoal,
  type ActivityLogRow
} from "@/server/activity-logs";

const activityLogRow: ActivityLogRow = {
  activity_timestamp: "2026-06-03T12:30:00.000Z",
  amount: "2.5",
  created_at: "2026-06-03T12:31:00.000Z",
  ended_at: "2026-06-03T14:00:00.000Z",
  group_id: "group-id",
  id: "log-id",
  note: "Morning session",
  profiles: {
    display_name: "Jonathan",
    id: "profile-id"
  },
  proof_photo_path: "group-id/profile-id/submission.jpg",
  user_id: "profile-id",
  weekly_goal_id: "goal-id",
  weekly_goals: {
    category: "Reading",
    id: "goal-id",
    metric_type: "hours",
    metric_unit: null,
    title: "Read every night"
  }
};

describe("activity log mapping", () => {
  it("maps activity log rows with signed proof photo URLs", () => {
    expect(
      toActivityLog(activityLogRow, "profile-id", "https://signed-url")
    ).toEqual({
      activityTimestamp: "2026-06-03T12:30:00.000Z",
      amount: 2.5,
      durationMinutes: 90,
      goalCategory: "Reading",
      goalId: "goal-id",
      goalMetricType: "hours",
      goalMetricUnit: null,
      goalTitle: "Read every night",
      id: "log-id",
      isOwnLog: true,
      note: "Morning session",
      ownerName: "Jonathan",
      proofPhotoPath: "group-id/profile-id/submission.jpg",
      proofPhotoUrl: "https://signed-url"
    });
  });

  it("maps loggable goals with display units", () => {
    expect(
      toLoggableGoal({
        category: "Applications",
        id: "goal-id",
        metric_type: "custom",
        metric_unit: "drafts",
        title: "Write drafts",
        week_start_date: "2026-06-01"
      })
    ).toEqual({
      category: "Applications",
      displayUnit: "drafts",
      id: "goal-id",
      title: "Write drafts",
      weekStartDate: "2026-06-01"
    });
  });

  it("builds insert payloads without trusting client-owned fields", () => {
    expect(
      buildActivityLogMutation({
        activityTimestamp: "2026-06-03T12:30:00.000Z",
        amount: 2.5,
        endTimestamp: "2026-06-03T14:00:00.000Z",
        groupId: "group-id",
        note: null,
        profileId: "profile-id",
        proofPhotoPath: "group-id/profile-id/submission.jpg",
        weeklyGoalId: "goal-id"
      })
    ).toEqual({
      activity_timestamp: "2026-06-03T12:30:00.000Z",
      amount: 2.5,
      ended_at: "2026-06-03T14:00:00.000Z",
      group_id: "group-id",
      note: null,
      proof_photo_path: "group-id/profile-id/submission.jpg",
      user_id: "profile-id",
      weekly_goal_id: "goal-id"
    });
  });
});
