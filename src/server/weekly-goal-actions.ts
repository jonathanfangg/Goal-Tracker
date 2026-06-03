"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { PROOF_PHOTO_BUCKET } from "@/lib/activity/constants";
import {
  isGoalCreationAllowed,
  isGoalDeletable,
  isGoalEditable,
  parseGoalFormData
} from "@/lib/goals/rules";
import { getApprovedGroupAccess } from "@/server/group-access";
import { recordAppEvent } from "@/server/instrumentation";
import { createSupabaseServerClient } from "@/server/supabase";
import { buildWeeklyGoalMutation } from "@/server/weekly-goals";

function goalsRedirect(
  weekStartDate: string | null,
  key: "error" | "success",
  message: string
): never {
  const searchParams = new URLSearchParams({
    [key]: message
  });

  if (weekStartDate) {
    searchParams.set("week", weekStartDate);
  }

  redirect(`/goals?${searchParams.toString()}`);
}

function readGoalId(formData: FormData) {
  const value = formData.get("goalId");

  return typeof value === "string" ? value.trim() : "";
}

async function getApprovedAccessOrRedirect(weekStartDate: string) {
  const groupAccess = await getApprovedGroupAccess();

  if (groupAccess.status === "pending") {
    goalsRedirect(
      weekStartDate,
      "error",
      "You must be approved for the private group before managing goals."
    );
  }

  return groupAccess;
}

function parseGoalOrRedirect(formData: FormData) {
  const parsed = parseGoalFormData(formData);

  if (!parsed.ok) {
    goalsRedirect(null, "error", parsed.error);
  }

  return parsed.fields;
}

async function getOwnedGoalOrRedirect({
  goalId,
  groupId,
  profileId,
  redirectWeekStartDate
}: {
  goalId: string;
  groupId: string;
  profileId: string;
  redirectWeekStartDate: string | null;
}) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("weekly_goals")
    .select("id, created_at, week_start_date")
    .eq("id", goalId)
    .eq("group_id", groupId)
    .eq("user_id", profileId)
    .maybeSingle<{ created_at: string; id: string; week_start_date: string }>();

  if (error) {
    goalsRedirect(redirectWeekStartDate, "error", error.message);
  }

  if (!data) {
    goalsRedirect(redirectWeekStartDate, "error", "Goal could not be found.");
  }

  return data;
}

export async function createWeeklyGoalAction(formData: FormData) {
  const fields = parseGoalOrRedirect(formData);

  if (!isGoalCreationAllowed(fields.weekStartDate)) {
    goalsRedirect(
      fields.weekStartDate,
      "error",
      "Goals can only be created through Thursday of that week."
    );
  }

  const groupAccess = await getApprovedAccessOrRedirect(fields.weekStartDate);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("weekly_goals")
    .insert(buildWeeklyGoalMutation(fields, groupAccess))
    .select("id")
    .single<{ id: string }>();

  if (error) {
    goalsRedirect(fields.weekStartDate, "error", error.message);
  }

  await recordAppEvent({
    eventType: "goal_created",
    groupId: groupAccess.group.id,
    profileId: groupAccess.profile.id,
    relatedGoalId: data.id,
    weekStartDate: fields.weekStartDate
  });

  revalidatePath("/goals");
  goalsRedirect(fields.weekStartDate, "success", "Goal created.");
}

export async function updateWeeklyGoalAction(formData: FormData) {
  const goalId = readGoalId(formData);
  const fields = parseGoalOrRedirect(formData);

  if (!goalId) {
    goalsRedirect(fields.weekStartDate, "error", "Goal ID is missing.");
  }

  const groupAccess = await getApprovedAccessOrRedirect(fields.weekStartDate);
  const existingGoal = await getOwnedGoalOrRedirect({
    goalId,
    groupId: groupAccess.group.id,
    profileId: groupAccess.profile.id,
    redirectWeekStartDate: fields.weekStartDate
  });

  if (
    !isGoalEditable({
      createdAt: existingGoal.created_at,
      weekStartDate: existingGoal.week_start_date
    })
  ) {
    goalsRedirect(fields.weekStartDate, "error", "Goal editing is locked.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("weekly_goals")
    .update(buildWeeklyGoalMutation(fields, groupAccess))
    .eq("id", goalId)
    .eq("group_id", groupAccess.group.id)
    .eq("user_id", groupAccess.profile.id)
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    goalsRedirect(fields.weekStartDate, "error", error.message);
  }

  if (!data) {
    goalsRedirect(fields.weekStartDate, "error", "Goal could not be updated.");
  }

  revalidatePath("/goals");
  goalsRedirect(fields.weekStartDate, "success", "Goal updated.");
}

export async function deleteWeeklyGoalAction(formData: FormData) {
  const goalId = readGoalId(formData);
  const weekStartDateValue = formData.get("weekStartDate");
  const weekStartDate =
    typeof weekStartDateValue === "string" ? weekStartDateValue : null;

  if (!goalId) {
    goalsRedirect(weekStartDate, "error", "Goal ID is missing.");
  }

  if (!weekStartDate) {
    goalsRedirect(null, "error", "Week start date is missing.");
  }

  const groupAccess = await getApprovedAccessOrRedirect(weekStartDate);
  const existingGoal = await getOwnedGoalOrRedirect({
    goalId,
    groupId: groupAccess.group.id,
    profileId: groupAccess.profile.id,
    redirectWeekStartDate: weekStartDate
  });

  if (
    !isGoalDeletable({
      createdAt: existingGoal.created_at,
      weekStartDate: existingGoal.week_start_date
    })
  ) {
    goalsRedirect(weekStartDate, "error", "Goal deletion is locked.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: activityLogs, error: activityError } = await supabase
    .from("activity_logs")
    .select("proof_photo_path")
    .eq("weekly_goal_id", goalId)
    .eq("user_id", groupAccess.profile.id);

  if (activityError) {
    goalsRedirect(weekStartDate, "error", activityError.message);
  }

  const { error: deleteError } = await supabase
    .from("weekly_goals")
    .delete()
    .eq("id", goalId)
    .eq("group_id", groupAccess.group.id)
    .eq("user_id", groupAccess.profile.id);

  if (deleteError) {
    goalsRedirect(weekStartDate, "error", deleteError.message);
  }

  const proofPhotoPaths = (activityLogs as { proof_photo_path: string }[]).map(
    (log) => log.proof_photo_path
  );

  if (proofPhotoPaths.length > 0) {
    await supabase.storage.from(PROOF_PHOTO_BUCKET).remove(proofPhotoPaths);
  }

  revalidatePath("/");
  revalidatePath("/goals");
  revalidatePath("/log-activity");
  revalidatePath("/feed");
  goalsRedirect(weekStartDate, "success", "Goal deleted.");
}
