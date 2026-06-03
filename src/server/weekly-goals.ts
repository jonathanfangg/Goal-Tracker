import {
  type GoalMetricType,
  type GoalFormFields
} from "@/lib/goals/constants";
import { type GoalProgress, calculateGoalProgress } from "@/lib/goals/progress";
import {
  getCurrentWeekStartDate,
  getGoalDisplayUnit,
  isGoalDeletable,
  isGoalEditable,
  normalizeWeekStartDate
} from "@/lib/goals/rules";
import {
  type ApprovedGroupAccess,
  type GroupAccess,
  getApprovedGroupAccess
} from "@/server/group-access";
import { createSupabaseServerClient } from "@/server/supabase";

type ProfileRow = {
  display_name: string;
  id: string;
};

export type WeeklyGoalRow = {
  category: string;
  created_at: string;
  description: string | null;
  group_id: string;
  id: string;
  metric_type: GoalMetricType;
  metric_unit: string | null;
  profiles: ProfileRow | ProfileRow[] | null;
  target_amount: number | string;
  title: string;
  updated_at: string;
  user_id: string;
  week_start_date: string;
};

export type WeeklyGoal = {
  category: string;
  createdAt: string;
  description: string | null;
  displayUnit: string;
  groupId: string;
  id: string;
  isDeletable: boolean;
  isEditable: boolean;
  isOwnGoal: boolean;
  loggedAmount: number;
  metricType: GoalMetricType;
  metricUnit: string | null;
  ownerName: string;
  progress: GoalProgress;
  targetAmount: number;
  title: string;
  updatedAt: string;
  userId: string;
  weekStartDate: string;
};

export type WeeklyGoalsResult = {
  groupAccess: GroupAccess;
  goals: WeeklyGoal[];
  weekStartDate: string;
};

type ActivityAmountRow = {
  amount: number | string;
  weekly_goal_id: string;
};

function normalizeProfileRow(profiles: ProfileRow | ProfileRow[] | null) {
  return Array.isArray(profiles) ? profiles[0] : profiles;
}

export function sumActivityAmountsByGoal(rows: ActivityAmountRow[]) {
  return rows.reduce<Record<string, number>>((totals, row) => {
    totals[row.weekly_goal_id] =
      (totals[row.weekly_goal_id] ?? 0) + Number(row.amount);

    return totals;
  }, {});
}

export function toWeeklyGoal(
  row: WeeklyGoalRow,
  currentProfileId: string,
  loggedAmount = 0,
  now = new Date()
): WeeklyGoal {
  const profile = normalizeProfileRow(row.profiles);
  const targetAmount = Number(row.target_amount);

  return {
    category: row.category,
    createdAt: row.created_at,
    description: row.description,
    displayUnit: getGoalDisplayUnit(row.metric_type, row.metric_unit),
    groupId: row.group_id,
    id: row.id,
    isDeletable:
      row.user_id === currentProfileId &&
      isGoalDeletable({
        createdAt: row.created_at,
        now,
        weekStartDate: row.week_start_date
      }),
    isEditable:
      row.user_id === currentProfileId &&
      isGoalEditable({
        createdAt: row.created_at,
        now,
        weekStartDate: row.week_start_date
      }),
    isOwnGoal: row.user_id === currentProfileId,
    loggedAmount,
    metricType: row.metric_type,
    metricUnit: row.metric_unit,
    ownerName: profile?.display_name ?? "Group member",
    progress: calculateGoalProgress({
      loggedAmount,
      now,
      targetAmount,
      weekStartDate: row.week_start_date
    }),
    targetAmount,
    title: row.title,
    updatedAt: row.updated_at,
    userId: row.user_id,
    weekStartDate: row.week_start_date
  };
}

export function buildWeeklyGoalMutation(
  fields: GoalFormFields,
  access: ApprovedGroupAccess
) {
  return {
    category: fields.category,
    description: fields.description,
    group_id: access.group.id,
    metric_type: fields.metricType,
    metric_unit: fields.metricUnit,
    target_amount: fields.targetAmount,
    title: fields.title,
    user_id: access.profile.id,
    week_start_date: fields.weekStartDate
  };
}

export async function getWeeklyGoalsForWeek(
  selectedDate?: string
): Promise<WeeklyGoalsResult> {
  const weekStartDate =
    normalizeWeekStartDate(selectedDate ?? "") ?? getCurrentWeekStartDate();
  const groupAccess = await getApprovedGroupAccess();

  if (groupAccess.status === "pending") {
    return {
      goals: [],
      groupAccess,
      weekStartDate
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("weekly_goals")
    .select(
      "id, group_id, user_id, title, category, metric_type, metric_unit, target_amount, week_start_date, description, created_at, updated_at, profiles!inner(id, display_name)"
    )
    .eq("group_id", groupAccess.group.id)
    .eq("week_start_date", weekStartDate)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  const goalRows = data as WeeklyGoalRow[];
  const goalIds = goalRows.map((goal) => goal.id);
  const loggedAmountsByGoal =
    goalIds.length > 0
      ? await getLoggedAmountsByGoal(goalIds, groupAccess.group.id)
      : {};

  return {
    goals: goalRows.map((goal) =>
      toWeeklyGoal(
        goal,
        groupAccess.profile.id,
        loggedAmountsByGoal[goal.id] ?? 0
      )
    ),
    groupAccess,
    weekStartDate
  };
}

async function getLoggedAmountsByGoal(goalIds: string[], groupId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select("weekly_goal_id, amount")
    .eq("group_id", groupId)
    .in("weekly_goal_id", goalIds);

  if (error) {
    throw error;
  }

  return sumActivityAmountsByGoal(data as ActivityAmountRow[]);
}
