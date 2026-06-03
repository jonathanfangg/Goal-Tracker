import { getPreviousWeekStartDate } from "@/lib/goals/rules";
import {
  createSupabaseServiceClient,
  type SupabaseServiceClient
} from "@/server/supabase";

type ActivityMetricRow = {
  amount: number | string;
  user_id: string;
  weekly_goal_id: string;
};

type AppEventMetricRow = {
  profile_id: string | null;
};

type GoalMetricRow = {
  id: string;
  target_amount: number | string;
  user_id: string;
};

type MembershipMetricRow = {
  user_id: string;
};

export type MetricRatio = {
  denominator: number;
  numerator: number;
  rate: number;
};

export type ActivityLogsPerActiveUserMetric = {
  activeUsers: number;
  average: number;
  totalLogs: number;
};

export type PrivateBetaMetrics = {
  activityLogsPerActiveUser: ActivityLogsPerActiveUserMetric;
  goalCompletion: MetricRatio;
  groupId: string;
  recapEngagement: MetricRatio;
  weekStartDate: string;
  weekTwoRetention: MetricRatio;
  weeklyActivation: MetricRatio;
};

function toRatio(numerator: number, denominator: number): MetricRatio {
  return {
    denominator,
    numerator,
    rate: denominator > 0 ? numerator / denominator : 0
  };
}

function unique(values: Array<string | null | undefined>) {
  return new Set(values.filter((value): value is string => Boolean(value)));
}

function sumActivityByGoal(rows: ActivityMetricRow[]) {
  return rows.reduce<Record<string, number>>((totals, row) => {
    totals[row.weekly_goal_id] =
      (totals[row.weekly_goal_id] ?? 0) + Number(row.amount);

    return totals;
  }, {});
}

export function calculatePrivateBetaMetrics({
  activityRows,
  approvedUserIds,
  currentWeekGoals,
  previousWeekGoals,
  recapViewProfileIds
}: {
  activityRows: ActivityMetricRow[];
  approvedUserIds: string[];
  currentWeekGoals: GoalMetricRow[];
  previousWeekGoals: GoalMetricRow[];
  recapViewProfileIds: string[];
}): Omit<PrivateBetaMetrics, "groupId" | "weekStartDate"> {
  const usersWithGoals = unique(currentWeekGoals.map((goal) => goal.user_id));
  const usersWithPreviousGoals = unique(
    previousWeekGoals.map((goal) => goal.user_id)
  );
  const usersWithActivity = unique(activityRows.map((row) => row.user_id));
  const activityByGoal = sumActivityByGoal(activityRows);
  const completedGoals = currentWeekGoals.filter(
    (goal) => (activityByGoal[goal.id] ?? 0) >= Number(goal.target_amount)
  );
  const retainedUsers = [...usersWithPreviousGoals].filter((profileId) =>
    usersWithGoals.has(profileId)
  );

  return {
    activityLogsPerActiveUser: {
      activeUsers: usersWithActivity.size,
      average:
        usersWithActivity.size > 0
          ? activityRows.length / usersWithActivity.size
          : 0,
      totalLogs: activityRows.length
    },
    goalCompletion: toRatio(completedGoals.length, currentWeekGoals.length),
    recapEngagement: toRatio(
      unique(recapViewProfileIds).size,
      usersWithGoals.size
    ),
    weeklyActivation: toRatio(usersWithGoals.size, approvedUserIds.length),
    weekTwoRetention: toRatio(
      retainedUsers.length,
      usersWithPreviousGoals.size
    )
  };
}

export async function getPrivateBetaMetrics({
  groupId,
  service = createSupabaseServiceClient(),
  weekStartDate
}: {
  groupId: string;
  service?: SupabaseServiceClient;
  weekStartDate: string;
}): Promise<PrivateBetaMetrics> {
  const previousWeekStartDate =
    getPreviousWeekStartDate(weekStartDate) ?? weekStartDate;

  const [
    currentWeekGoals,
    previousWeekGoals,
    approvedMembers,
    recapViews
  ] = await Promise.all([
    getWeeklyGoalMetricRows(service, groupId, weekStartDate),
    getWeeklyGoalMetricRows(service, groupId, previousWeekStartDate),
    getApprovedMemberMetricRows(service, groupId),
    getRecapViewMetricRows(service, groupId, weekStartDate)
  ]);
  const activityRows =
    currentWeekGoals.length > 0
      ? await getActivityMetricRows(
          service,
          groupId,
          currentWeekGoals.map((goal) => goal.id)
        )
      : [];

  return {
    groupId,
    weekStartDate,
    ...calculatePrivateBetaMetrics({
      activityRows,
      approvedUserIds: approvedMembers.map((member) => member.user_id),
      currentWeekGoals,
      previousWeekGoals,
      recapViewProfileIds: recapViews.map((event) => event.profile_id ?? "")
    })
  };
}

async function getApprovedMemberMetricRows(
  service: SupabaseServiceClient,
  groupId: string
): Promise<MembershipMetricRow[]> {
  const { data, error } = await service
    .from("group_memberships")
    .select("user_id")
    .eq("group_id", groupId)
    .eq("status", "approved");

  if (error) {
    throw error;
  }

  return data as MembershipMetricRow[];
}

async function getWeeklyGoalMetricRows(
  service: SupabaseServiceClient,
  groupId: string,
  weekStartDate: string
): Promise<GoalMetricRow[]> {
  const { data, error } = await service
    .from("weekly_goals")
    .select("id, user_id, target_amount")
    .eq("group_id", groupId)
    .eq("week_start_date", weekStartDate);

  if (error) {
    throw error;
  }

  return data as GoalMetricRow[];
}

async function getActivityMetricRows(
  service: SupabaseServiceClient,
  groupId: string,
  goalIds: string[]
): Promise<ActivityMetricRow[]> {
  const { data, error } = await service
    .from("activity_logs")
    .select("weekly_goal_id, user_id, amount")
    .eq("group_id", groupId)
    .in("weekly_goal_id", goalIds);

  if (error) {
    throw error;
  }

  return data as ActivityMetricRow[];
}

async function getRecapViewMetricRows(
  service: SupabaseServiceClient,
  groupId: string,
  weekStartDate: string
): Promise<AppEventMetricRow[]> {
  const { data, error } = await service
    .from("app_events")
    .select("profile_id")
    .eq("group_id", groupId)
    .eq("week_start_date", weekStartDate)
    .eq("event_type", "recap_viewed");

  if (error) {
    throw error;
  }

  return data as AppEventMetricRow[];
}
