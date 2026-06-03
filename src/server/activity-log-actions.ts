"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { PROOF_PHOTO_BUCKET } from "@/lib/activity/constants";
import {
  buildProofPhotoPath,
  parseActivityLogFormData
} from "@/lib/activity/rules";
import { getApprovedGroupAccess } from "@/server/group-access";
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

export async function createActivityLogAction(formData: FormData) {
  const parsed = parseActivityLogFormData(formData);

  if (!parsed.ok) {
    logActivityRedirect("error", parsed.error);
  }

  const groupAccess = await getApprovedAccessOrRedirect();
  const supabase = await createSupabaseServerClient();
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

  const { error: insertError } = await supabase.from("activity_logs").insert(
    buildActivityLogMutation({
      activityTimestamp: parsed.fields.activityTimestamp,
      amount: parsed.fields.amount,
      groupId: groupAccess.group.id,
      note: parsed.fields.note,
      profileId: groupAccess.profile.id,
      proofPhotoPath,
      weeklyGoalId: parsed.fields.weeklyGoalId
    })
  );

  if (insertError) {
    await supabase.storage.from(PROOF_PHOTO_BUCKET).remove([proofPhotoPath]);
    logActivityRedirect("error", insertError.message);
  }

  revalidatePath("/");
  revalidatePath("/goals");
  revalidatePath("/log-activity");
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
  logActivityRedirect("success", "Activity deleted.");
}
