"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { PROOF_PHOTO_BUCKET } from "@/lib/activity/constants";
import {
  buildProofPhotoPath,
  isActivityTimestampInGoalWeek,
  parseActivityLogFormData
} from "@/lib/activity/rules";
import { getApprovedGroupAccess } from "@/server/group-access";
import { recordAppEvent } from "@/server/instrumentation";
import { createSupabaseServerClient } from "@/server/supabase";
import { buildActivityLogMutation } from "@/server/activity-logs";

function logActivityRedirect(key: "error" | "success", message: string): never {
  const searchParams = new URLSearchParams({
    [key]: message
  });

  redirect(`/log-activity?${searchParams.toString()}`);
}

function readActivityLogId(formData: FormData) {
  const value = formData.get("activityLogId");

  return typeof value === "string" ? value.trim() : "";
}

async function getApprovedAccessOrRedirect() {
  const groupAccess = await getApprovedGroupAccess();

  if (groupAccess.status === "pending") {
    logActivityRedirect(
      "error",
      "You must be approved for the private group before logging activity."
    );
  }

  return groupAccess;
}

async function getOwnedGoalWeekStartDateOrRedirect({
  groupId,
  profileId,
  weeklyGoalId
}: {
  groupId: string;
  profileId: string;
  weeklyGoalId: string;
}) {
  const supabase = await createSupabaseServerClient();
  const { data: goal, error } = await supabase
    .from("weekly_goals")
    .select("id, week_start_date")
    .eq("id", weeklyGoalId)
    .eq("group_id", groupId)
    .eq("user_id", profileId)
    .maybeSingle<{ id: string; week_start_date: string }>();

  if (error) {
    logActivityRedirect("error", error.message);
  }

  if (!goal) {
    logActivityRedirect("error", "Choose one of your weekly goals.");
  }

  return goal.week_start_date;
}

export async function createActivityLogAction(formData: FormData) {
  const parsed = parseActivityLogFormData(formData);

  if (!parsed.ok) {
    logActivityRedirect("error", parsed.error);
  }

  const groupAccess = await getApprovedAccessOrRedirect();
  const supabase = await createSupabaseServerClient();
  const goalWeekStartDate = await getOwnedGoalWeekStartDateOrRedirect({
    groupId: groupAccess.group.id,
    profileId: groupAccess.profile.id,
    weeklyGoalId: parsed.fields.weeklyGoalId
  });

  if (
    !isActivityTimestampInGoalWeek(
      parsed.fields.activityTimestamp,
      goalWeekStartDate
    )
  ) {
    logActivityRedirect(
      "error",
      "Activity time must fall within the selected goal's week."
    );
  }

  const proofPhotoPath = buildProofPhotoPath({
    file: parsed.fields.proofPhoto,
    groupId: groupAccess.group.id,
    profileId: groupAccess.profile.id,
    submissionId: parsed.fields.submissionId
  });

  const { error: uploadError } = await supabase.storage
    .from(PROOF_PHOTO_BUCKET)
    .upload(proofPhotoPath, parsed.fields.proofPhoto, {
      contentType: parsed.fields.proofPhoto.type,
      upsert: false
    });

  if (uploadError) {
    logActivityRedirect(
      "error",
      "Photo upload failed. Check the file and try again."
    );
  }

  const { data: activityLog, error: insertError } = await supabase
    .from("activity_logs")
    .insert(
      buildActivityLogMutation({
        activityTimestamp: parsed.fields.activityTimestamp,
        amount: parsed.fields.amount,
        groupId: groupAccess.group.id,
        note: parsed.fields.note,
        profileId: groupAccess.profile.id,
        proofPhotoPath,
        weeklyGoalId: parsed.fields.weeklyGoalId
      })
    )
    .select("id")
    .single<{ id: string }>();

  if (insertError) {
    await supabase.storage.from(PROOF_PHOTO_BUCKET).remove([proofPhotoPath]);
    logActivityRedirect("error", insertError.message);
  }

  await Promise.all([
    recordAppEvent({
      eventType: "activity_logged",
      groupId: groupAccess.group.id,
      profileId: groupAccess.profile.id,
      relatedActivityLogId: activityLog.id,
      relatedGoalId: parsed.fields.weeklyGoalId,
      weekStartDate: goalWeekStartDate
    }),
    recordAppEvent({
      eventType: "photo_uploaded",
      groupId: groupAccess.group.id,
      profileId: groupAccess.profile.id,
      relatedActivityLogId: activityLog.id,
      relatedGoalId: parsed.fields.weeklyGoalId,
      weekStartDate: goalWeekStartDate
    })
  ]);

  revalidatePath("/");
  revalidatePath("/goals");
  revalidatePath("/log-activity");
  revalidatePath("/feed");
  logActivityRedirect("success", "Activity logged.");
}

export async function deleteActivityLogAction(formData: FormData) {
  const activityLogId = readActivityLogId(formData);

  if (!activityLogId) {
    logActivityRedirect("error", "Activity log ID is missing.");
  }

  const groupAccess = await getApprovedAccessOrRedirect();
  const supabase = await createSupabaseServerClient();
  const { data: activityLog, error: selectError } = await supabase
    .from("activity_logs")
    .select("id, proof_photo_path")
    .eq("id", activityLogId)
    .eq("user_id", groupAccess.profile.id)
    .maybeSingle<{ id: string; proof_photo_path: string }>();

  if (selectError) {
    logActivityRedirect("error", selectError.message);
  }

  if (!activityLog) {
    logActivityRedirect("error", "Activity log could not be deleted.");
  }

  const { error: deleteError } = await supabase
    .from("activity_logs")
    .delete()
    .eq("id", activityLog.id)
    .eq("user_id", groupAccess.profile.id);

  if (deleteError) {
    logActivityRedirect("error", deleteError.message);
  }

  await supabase.storage
    .from(PROOF_PHOTO_BUCKET)
    .remove([activityLog.proof_photo_path]);

  revalidatePath("/");
  revalidatePath("/goals");
  revalidatePath("/log-activity");
  revalidatePath("/feed");
  logActivityRedirect("success", "Activity deleted.");
}
