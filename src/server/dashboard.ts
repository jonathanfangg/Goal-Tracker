import { getGoalDisplayUnit } from "@/lib/goals/rules";
import {
  type GroupAccess,
  type GroupAccessProfile
} from "@/server/group-access";
import { createSupabaseServerClient } from "@/server/supabase";
import {
  type WeeklyGoal,
  getWeeklyGoalsForWeek
} from "@/server/weekly-goals";

type MemberProfileRow = Pick<GroupAccessProfile, "display_name" | "id">;

type DashboardMemberRow = {
  profiles: MemberProfileRow | MemberProfileRow[] | null;
  user_id: string;
};

type DashboardActivityGoalRow = {
  metric_type: WeeklyGoal["metricType"];
  metric_unit: string | null;
  title: string;
};

type DashboardActivityRow = {
  activity_timestamp: string;
  amount: number | string;
  id: string;
  profiles: { display_name: string } | { display_name: string }[] | null;
  weekly_goals: DashboardActivityGoalRow | DashboardActivityGoalRow[] | null;
};

type LastActivityRow = {
  activity_timestamp: string;
  user_id: string;
};

export type DashboardMember = {
  goals: WeeklyGoal[];
  isCurrentUser: boolean;
  lastActivityAt: string | null;
  name: string;
  profileId: string;
};

export type DashboardActivity = {
  amount: number;
  displayUnit: string;
  goalTitle: string;
  id: string;
  ownerName: string;
  timestamp: string;
};

export type GroupDashboard = {
  groupAccess: GroupAccess;
  members: DashboardMember[];
  recentActivity: DashboardActivity[];
  weekStartDate: string;
};

const RECENT_ACTIVITY_LIMIT = 6;
// V1 groups are 2-5 people, so a generous recent window covers every
// member's latest log when deriving per-member last activity.
const LAST_ACTIVITY_SCAN_LIMIT = 200;

function normalizeJoinedRow<TRow>(row: TRow | TRow[] | null) {
  return Array.isArray(row) ? row[0] : row;
}

export function reduceLastActivityByMember(rows: LastActivityRow[]) {
  return rows.reduce<Record<string, string>>((latest, row) => {
    const current = latest[row.user_id];

    if (!current || row.activity_timestamp > current) {
      latest[row.user_id] = row.activity_timestamp;
    }

    return latest;
  }, {});
}

export function toDashboardActivity(row: DashboardActivityRow): DashboardActivity {
  const goal = normalizeJoinedRow(row.weekly_goals);
  const profile = normalizeJoinedRow(row.profiles);

  return {
    amount: Number(row.amount),
    displayUnit: goal
      ? getGoalDisplayUnit(goal.metric_type, goal.metric_unit)
      : "units",
    goalTitle: goal?.title ?? "Weekly goal",
    id: row.id,
    ownerName: profile?.display_name ?? "Group member",
    timestamp: row.activity_timestamp
  };
}

export function groupGoalsByMember({
  currentProfileId,
  goals,
  lastActivityByMember,
  members
}: {
  currentProfileId: string;
  goals: WeeklyGoal[];
  lastActivityByMember: Record<string, string>;
  members: { name: string; profileId: string }[];
}): DashboardMember[] {
  const goalsByMember = goals.reduce<Record<string, WeeklyGoal[]>>(
    (grouped, goal) => {
      (grouped[goal.userId] ??= []).push(goal);

      return grouped;
    },
    {}
  );

  return members
    .map((member) => ({
      goals: goalsByMember[member.profileId] ?? [],
      isCurrentUser: member.profileId === currentProfileId,
      lastActivityAt: lastActivityByMember[member.profileId] ?? null,
      name: member.name,
      profileId: member.profileId
    }))
    .sort((a, b) => {
      if (a.isCurrentUser !== b.isCurrentUser) {
        return a.isCurrentUser ? -1 : 1;
      }

      return a.name.localeCompare(b.name);
    });
}

export async function getGroupDashboard(): Promise<GroupDashboard> {
  const { goals, groupAccess, weekStartDate } = await getWeeklyGoalsForWeek();

  if (groupAccess.status === "pending") {
    return {
      groupAccess,
      members: [],
      recentActivity: [],
      weekStartDate
    };
  }

  const groupId = groupAccess.group.id;
  const [members, recentActivity, lastActivityByMember] = await Promise.all([
    getApprovedGroupMembers(groupId),
    getRecentGroupActivity(groupId),
    getLastActivityByMember(groupId)
  ]);

  return {
    groupAccess,
    members: groupGoalsByMember({
      currentProfileId: groupAccess.profile.id,
      goals,
      lastActivityByMember,
      members
    }),
    recentActivity,
    weekStartDate
  };
}

async function getApprovedGroupMembers(groupId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("group_memberships")
    .select("user_id, profiles!inner(id, display_name)")
    .eq("group_id", groupId)
    .eq("status", "approved");

  if (error) {
    throw error;
  }

  return (data as DashboardMemberRow[]).map((row) => {
    const profile = normalizeJoinedRow(row.profiles);

    return {
      name: profile?.display_name ?? "Group member",
      profileId: row.user_id
    };
  });
}

async function getRecentGroupActivity(groupId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select(
      "id, amount, activity_timestamp, profiles!inner(display_name), weekly_goals!inner(title, metric_type, metric_unit)"
    )
    .eq("group_id", groupId)
    .order("activity_timestamp", { ascending: false })
    .limit(RECENT_ACTIVITY_LIMIT);

  if (error) {
    throw error;
  }

  return (data as DashboardActivityRow[]).map(toDashboardActivity);
}

async function getLastActivityByMember(groupId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select("user_id, activity_timestamp")
    .eq("group_id", groupId)
    .order("activity_timestamp", { ascending: false })
    .limit(LAST_ACTIVITY_SCAN_LIMIT);

  if (error) {
    throw error;
  }

  return reduceLastActivityByMember(data as LastActivityRow[]);
}
