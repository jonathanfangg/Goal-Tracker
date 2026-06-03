import { ensureUserProfile } from "@/server/profiles";
import { createSupabaseServerClient } from "@/server/supabase";

export type ApprovedGroupAccess = {
  group: {
    id: string;
    name: string;
  };
  membershipId: string;
  profile: {
    displayName: string;
    email: string;
    id: string;
  };
  role: "admin" | "member";
  status: "approved";
};

export type PendingGroupAccess = {
  status: "pending";
};

export type GroupAccess = ApprovedGroupAccess | PendingGroupAccess;

type GroupRow = {
  id: string;
  name: string;
};

export type GroupAccessProfile = {
  display_name: string;
  email: string;
  id: string;
};

export type ApprovedGroupMembershipRow = {
  group_id: string;
  groups: GroupRow | GroupRow[] | null;
  id: string;
  role: "admin" | "member";
  status: "approved" | "inactive";
};

export type GroupMember = {
  name: string;
  profileId: string;
};

type GroupMemberRow = {
  profiles:
    | Pick<GroupAccessProfile, "display_name" | "id">
    | Pick<GroupAccessProfile, "display_name" | "id">[]
    | null;
  user_id: string;
};

const pendingGroupAccess: PendingGroupAccess = {
  status: "pending"
};

function normalizeGroupRow(groups: GroupRow | GroupRow[] | null) {
  return Array.isArray(groups) ? groups[0] : groups;
}

export function toGroupAccess(
  membership: ApprovedGroupMembershipRow | null,
  profile: GroupAccessProfile
): GroupAccess {
  if (!membership || membership.status !== "approved") {
    return pendingGroupAccess;
  }

  const group = normalizeGroupRow(membership.groups);

  if (!group) {
    return pendingGroupAccess;
  }

  return {
    group: {
      id: group.id,
      name: group.name
    },
    membershipId: membership.id,
    profile: {
      displayName: profile.display_name,
      email: profile.email,
      id: profile.id
    },
    role: membership.role,
    status: "approved"
  };
}

export async function getApprovedGroupAccess(): Promise<GroupAccess> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return pendingGroupAccess;
  }

  const profile = await ensureUserProfile(supabase, user);
  const { data, error } = await supabase
    .from("group_memberships")
    .select("id, role, status, group_id, groups!inner(id, name)")
    .eq("user_id", profile.id)
    .eq("status", "approved")
    .limit(1)
    .maybeSingle<ApprovedGroupMembershipRow>();

  if (error) {
    throw error;
  }

  return toGroupAccess(data, profile);
}

export async function getApprovedGroupMembers(
  groupId: string
): Promise<GroupMember[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("group_memberships")
    .select("user_id, profiles!inner(id, display_name)")
    .eq("group_id", groupId)
    .eq("status", "approved");

  if (error) {
    throw error;
  }

  return (data as GroupMemberRow[]).map((row) => {
    const profile = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles;

    return {
      name: profile?.display_name ?? "Group member",
      profileId: row.user_id
    };
  });
}
