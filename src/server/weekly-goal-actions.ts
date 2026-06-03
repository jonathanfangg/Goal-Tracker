"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { parseGoalFormData, isGoalEditable } from "@/lib/goals/rules";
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

  if (!isGoalEditable(parsed.fields.weekStartDate)) {
    goalsRedirect(
      parsed.fields.weekStartDate,
      "error",
      "Goals are locked for that week."
    );
  }

  return parsed.fields;
}

export async function createWeeklyGoalAction(formData: FormData) {
  const fields = parseGoalOrRedirect(formData);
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
