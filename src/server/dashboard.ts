import { getDurationMinutes } from "@/lib/activity/duration";
import { getGoalDisplayUnit } from "@/lib/goals/rules";
import { getSignedProofPhotoUrls } from "@/server/activity-logs";
import {
  type GroupAccess,
  getApprovedGroupMembers
} from "@/server/group-access";
import { recordAppEvent } from "@/server/instrumentation";
import { createSupabaseServerClient } from "@/server/supabase";
import { type WeeklyGoal, getWeeklyGoalsForWeek } from "@/server/weekly-goals";

type DashboardActivityGoalRow = {
  category: string;
  metric_type: WeeklyGoal["metricType"];
  metric_unit: string | null;
  title: string;
};

type DashboardActivityRow = {
  activity_timestamp: string;
  amount: number | string;
  ended_at: string;
  id: string;
  note: string | null;
  profiles: { display_name: string } | { display_name: string }[] | null;
  proof_photo_path: string;
  user_id: string;
  weekly_goal_id: string;
  weekly_goals: DashboardActivityGoalRow | DashboardActivityGoalRow[] | null;
};

export type DashboardActivity = {
  amount: number;
  displayUnit: string;
  durationMinutes: number;
  goalCategory: string;
  goalId: string;
  goalTitle: string;
  id: string;
  note: string | null;
  ownerName: string;
  proofPhotoUrl: string | null;
  timestamp: string;
  userId: string;
};

export type DashboardGoal = WeeklyGoal & {
  activities: DashboardActivity[];
};

export type DashboardMember = {
  goals: DashboardGoal[];
  isCurrentUser: boolean;
  lastActivityAt: string | null;
  name: string;
  profileId: string;
};

export type GroupDashboard = {
  groupAccess: GroupAccess;
  members: DashboardMember[];
  recentActivity: DashboardActivity[];
  weekStartDate: string;
};

function normalizeJoinedRow<TRow>(row: TRow | TRow[] | null) {
  return Array.isArray(row) ? row[0] : row;
}

export function toDashboardActivity(
  row: DashboardActivityRow,
  proofPhotoUrl: string | null
): DashboardActivity {
  const goal = normalizeJoinedRow(row.weekly_goals);
  const profile = normalizeJoinedRow(row.profiles);

  return {
    amount: Number(row.amount),
    displayUnit: goal
      ? getGoalDisplayUnit(goal.metric_type, goal.metric_unit)
      : "units",
    durationMinutes: getDurationMinutes(row.activity_timestamp, row.ended_at),
    goalCategory: goal?.category ?? "Goal",
    goalId: row.weekly_goal_id,
    goalTitle: goal?.title ?? "Weekly goal",
    id: row.id,
    note: row.note,
    ownerName: profile?.display_name ?? "Group member",
    proofPhotoUrl,
    timestamp: row.activity_timestamp,
    userId: row.user_id
  };
}

export function groupActivitiesByGoal(activities: DashboardActivity[]) {
  return activities.reduce<Record<string, DashboardActivity[]>>(
    (grouped, activity) => {
      (grouped[activity.goalId] ??= []).push(activity);

      return grouped;
    },
    {}
  );
}

export function lastActivityByMember(activities: DashboardActivity[]) {
  return activities.reduce<Record<string, string>>((latest, activity) => {
    const current = latest[activity.userId];

    if (!current || activity.timestamp > current) {
      latest[activity.userId] = activity.timestamp;
    }

    return latest;
  }, {});
}

export function groupGoalsByMember({
  activitiesByGoal,
  currentProfileId,
  goals,
  lastActivity,
  members
}: {
  activitiesByGoal: Record<string, DashboardActivity[]>;
  currentProfileId: string;
  goals: WeeklyGoal[];
  lastActivity: Record<string, string>;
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
      goals: (goalsByMember[member.profileId] ?? []).map((goal) => ({
        ...goal,
        activities: activitiesByGoal[goal.id] ?? []
      })),
      isCurrentUser: member.profileId === currentProfileId,
      lastActivityAt: lastActivity[member.profileId] ?? null,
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
  const [members, activities] = await Promise.all([
    getApprovedGroupMembers(groupId),
    getWeekActivities(
      groupId,
      goals.map((goal) => goal.id)
    )
  ]);

  await recordAppEvent({
    eventType: "dashboard_viewed",
    groupId,
    profileId: groupAccess.profile.id,
    weekStartDate
  });

  return {
    groupAccess,
    members: groupGoalsByMember({
      activitiesByGoal: groupActivitiesByGoal(activities),
      currentProfileId: groupAccess.profile.id,
      goals,
      lastActivity: lastActivityByMember(activities),
      members
    }),
    recentActivity: activities,
    weekStartDate
  };
}

async function getWeekActivities(
  groupId: string,
  goalIds: string[]
): Promise<DashboardActivity[]> {
  if (goalIds.length === 0) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select(
      "id, weekly_goal_id, user_id, amount, activity_timestamp, ended_at, note, proof_photo_path, profiles!inner(display_name), weekly_goals!inner(title, category, metric_type, metric_unit)"
    )
    .eq("group_id", groupId)
    .in("weekly_goal_id", goalIds)
    .order("activity_timestamp", { ascending: false });

  if (error) {
    throw error;
  }

  const rows = data as DashboardActivityRow[];
  const signedUrls = await getSignedProofPhotoUrls(
    rows.map((row) => row.proof_photo_path)
  );

  return rows.map((row, index) => toDashboardActivity(row, signedUrls[index]));
}
