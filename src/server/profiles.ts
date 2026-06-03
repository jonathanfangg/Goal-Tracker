import type { SupabaseClient, User } from "@supabase/supabase-js";

type Profile = {
  display_name: string;
  email: string;
  id: string;
};

function readDisplayNameMetadata(user: User) {
  const value = user.user_metadata.display_name;

  return typeof value === "string" ? value.trim() : "";
}

export function resolveProfileDisplayName(user: User) {
  const metadataName = readDisplayNameMetadata(user);

  if (metadataName) {
    return metadataName;
  }

  const emailName = user.email?.split("@")[0]?.trim();

  return emailName || "Account member";
}

export async function ensureUserProfile(
  supabase: SupabaseClient,
  user: User
): Promise<Profile> {
  if (!user.email) {
    throw new Error("Authenticated user is missing an email address.");
  }

  const { data: existingProfile, error: selectError } = await supabase
    .from("profiles")
    .select("id, display_name, email")
    .eq("auth_user_id", user.id)
    .maybeSingle<Profile>();

  if (selectError) {
    throw selectError;
  }

  if (existingProfile) {
    return existingProfile;
  }

  const { data: createdProfile, error: insertError } = await supabase
    .from("profiles")
    .insert({
      auth_user_id: user.id,
      display_name: resolveProfileDisplayName(user),
      email: user.email
    })
    .select("id, display_name, email")
    .single<Profile>();

  if (insertError) {
    throw insertError;
  }

  return createdProfile;
}
