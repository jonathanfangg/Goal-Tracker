import type { EmailType } from "@/lib/email/types";
import type { SupabaseServiceClient } from "@/server/supabase";

type EmailEventKey = {
  emailType: EmailType;
  groupId: string;
  weekStartDate: string;
};

// Returns the profile ids that already have a successful send for this email
// type and week, so re-running a job does not duplicate successful emails.
export async function getSentRecipientIds(
  service: SupabaseServiceClient,
  { emailType, groupId, weekStartDate }: EmailEventKey
): Promise<Set<string>> {
  const { data, error } = await service
    .from("email_events")
    .select("user_id")
    .eq("group_id", groupId)
    .eq("email_type", emailType)
    .eq("week_start_date", weekStartDate)
    .eq("status", "sent");

  if (error) {
    throw error;
  }

  return new Set((data as { user_id: string }[]).map((row) => row.user_id));
}

export async function recordEmailEvent(
  service: SupabaseServiceClient,
  {
    emailType,
    groupId,
    profileId,
    providerMessageId,
    status,
    weekStartDate
  }: EmailEventKey & {
    profileId: string;
    providerMessageId: string | null;
    status: "failed" | "sent";
  }
): Promise<void> {
  const { error } = await service.from("email_events").upsert(
    {
      email_type: emailType,
      group_id: groupId,
      provider_message_id: providerMessageId,
      sent_at: new Date().toISOString(),
      status,
      user_id: profileId,
      week_start_date: weekStartDate
    },
    { onConflict: "user_id,group_id,email_type,week_start_date" }
  );

  if (error) {
    throw error;
  }
}
