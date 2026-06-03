import type { EmailRecipient } from "@/lib/email/types";
import type { SupabaseServiceClient } from "@/server/supabase";
import {
  type WeeklyGoal,
  type WeeklyGoalRow,
  sumActivityAmountsByGoal,
  toWeeklyGoal
} from "@/server/weekly-goals";

export type EmailGroup = {
  id: string;
  name: string;
};

export type GroupWeeklyGoals = {
  activityRows: { amount: number | string; user_id: string }[];
  goals: WeeklyGoal[];
};

type MemberRow = {
  profiles:
    | { display_name: string; email: string; id: string }
    | { display_name: string; email: string; id: string }[]
    | null;
  user_id: string;
};

type ActivityRow = {
  amount: number | string;
  user_id: string;
  weekly_goal_id: string;
};

const WEEKLY_GOAL_SELECT =
  "id, group_id, user_id, title, category, metric_type, metric_unit, target_amount, week_start_date, description, created_at, updated_at, profiles!inner(id, display_name)";

function normalizeJoined<TRow>(row: TRow | TRow[] | null) {
  return Array.isArray(row) ? row[0] : row;
}

export async function getActiveGroups(
  service: SupabaseServiceClient
): Promise<EmailGroup[]> {
  const { data, error } = await service.from("groups").select("id, name");

  if (error) {
    throw error;
  }

  return data as EmailGroup[];
}

export async function getGroupMembersWithEmail(
  service: SupabaseServiceClient,
  groupId: string
): Promise<EmailRecipient[]> {
  const { data, error } = await service
    .from("group_memberships")
    .select("user_id, profiles!inner(id, display_name, email)")
    .eq("group_id", groupId)
    .eq("status", "approved");

  if (error) {
    throw error;
  }

  return (data as MemberRow[]).map((row) => {
    const profile = normalizeJoined(row.profiles);

    return {
      email: profile?.email ?? "",
      name: profile?.display_name ?? "Group member",
      profileId: row.user_id
    };
  });
}

export async function getGroupWeeklyGoals(
  service: SupabaseServiceClient,
  groupId: string,
  weekStartDate: string,
  now = new Date()
): Promise<GroupWeeklyGoals> {
  const { data, error } = await service
    .from("weekly_goals")
    .select(WEEKLY_GOAL_SELECT)
    .eq("group_id", groupId)
    .eq("week_start_date", weekStartDate)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  const goalRows = data as WeeklyGoalRow[];

  if (goalRows.length === 0) {
    return { activityRows: [], goals: [] };
  }

  const { data: activityData, error: activityError } = await service
    .from("activity_logs")
    .select("user_id, weekly_goal_id, amount")
    .eq("group_id", groupId)
    .in(
      "weekly_goal_id",
      goalRows.map((goal) => goal.id)
    );

  if (activityError) {
    throw activityError;
  }

  const activityRows = activityData as ActivityRow[];
  const loggedByGoal = sumActivityAmountsByGoal(activityRows);

  return {
    activityRows,
    goals: goalRows.map((goal) =>
      toWeeklyGoal(goal, "", loggedByGoal[goal.id] ?? 0, now)
    )
  };
}
