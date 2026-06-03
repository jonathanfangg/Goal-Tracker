import { describe, expect, it } from "vitest";

import { buildAppEventInsert } from "@/server/instrumentation";

describe("buildAppEventInsert", () => {
  it("maps typed event input to the app_events insert shape", () => {
    expect(
      buildAppEventInsert({
        eventType: "goal_created",
        groupId: "group-id",
        occurredAt: new Date("2026-06-03T12:00:00.000Z"),
        profileId: "profile-id",
        relatedGoalId: "goal-id",
        weekStartDate: "2026-06-01"
      })
    ).toEqual({
      auth_user_id: null,
      email_status: null,
      email_type: null,
      event_type: "goal_created",
      group_id: "group-id",
      occurred_at: "2026-06-03T12:00:00.000Z",
      profile_id: "profile-id",
      related_activity_log_id: null,
      related_goal_id: "goal-id",
      week_start_date: "2026-06-01"
    });
  });

  it("keeps email event fields explicit for email metrics", () => {
    expect(
      buildAppEventInsert({
        emailStatus: "failed",
        emailType: "weekly_group_recap",
        eventType: "email_failed",
        groupId: "group-id",
        profileId: "profile-id",
        weekStartDate: "2026-05-25"
      })
    ).toMatchObject({
      email_status: "failed",
      email_type: "weekly_group_recap",
      event_type: "email_failed"
    });
  });
});
