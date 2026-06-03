import type { EmailType } from "@/lib/email/types";
import {
  createSupabaseServiceClient,
  type SupabaseServiceClient
} from "@/server/supabase";

export const APP_EVENT_TYPES = [
  "user_signed_up",
  "user_logged_in",
  "goal_created",
  "activity_logged",
  "photo_uploaded",
  "dashboard_viewed",
  "recap_viewed",
  "email_sent",
  "email_failed"
] as const;

export type AppEventType = (typeof APP_EVENT_TYPES)[number];

export type AppEventInput = {
  authUserId?: string | null;
  emailStatus?: "failed" | "sent" | null;
  emailType?: EmailType | null;
  eventType: AppEventType;
  groupId?: string | null;
  occurredAt?: Date;
  profileId?: string | null;
  relatedActivityLogId?: string | null;
  relatedGoalId?: string | null;
  weekStartDate?: string | null;
};

export type AppEventInsert = {
  auth_user_id: string | null;
  email_status: "failed" | "sent" | null;
  email_type: EmailType | null;
  event_type: AppEventType;
  group_id: string | null;
  occurred_at: string;
  profile_id: string | null;
  related_activity_log_id: string | null;
  related_goal_id: string | null;
  week_start_date: string | null;
};

export function buildAppEventInsert(event: AppEventInput): AppEventInsert {
  return {
    auth_user_id: event.authUserId ?? null,
    email_status: event.emailStatus ?? null,
    email_type: event.emailType ?? null,
    event_type: event.eventType,
    group_id: event.groupId ?? null,
    occurred_at: (event.occurredAt ?? new Date()).toISOString(),
    profile_id: event.profileId ?? null,
    related_activity_log_id: event.relatedActivityLogId ?? null,
    related_goal_id: event.relatedGoalId ?? null,
    week_start_date: event.weekStartDate ?? null
  };
}

export async function recordAppEvent(
  event: AppEventInput,
  service?: SupabaseServiceClient
) {
  try {
    const client = service ?? createSupabaseServiceClient();
    const { error } = await client
      .from("app_events")
      .insert(buildAppEventInsert(event));

    if (error) {
      console.error("[instrumentation] event insert failed", {
        error: error.message,
        eventType: event.eventType
      });
    }
  } catch (error) {
    console.error("[instrumentation] event recorder failed", {
      error: error instanceof Error ? error.message : "Unknown error",
      eventType: event.eventType
    });
  }
}

export function recordRecapView(event: {
  groupId: string;
  profileId: string;
  weekStartDate: string;
}) {
  return recordAppEvent({
    eventType: "recap_viewed",
    groupId: event.groupId,
    profileId: event.profileId,
    weekStartDate: event.weekStartDate
  });
}
