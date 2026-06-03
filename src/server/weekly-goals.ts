import {
  type GoalMetricType,
  type GoalFormFields
} from "@/lib/goals/constants";
import {
  getCurrentWeekStartDate,
  getGoalDisplayUnit,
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
  isEditable: boolean;
  isOwnGoal: boolean;
  metricType: GoalMetricType;
  metricUnit: string | null;
  ownerName: string;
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

function normalizeProfileRow(profiles: ProfileRow | ProfileRow[] | null) {
  return Array.isArray(profiles) ? profiles[0] : profiles;
}

export function toWeeklyGoal(
  row: WeeklyGoalRow,
  currentProfileId: string,
  now = new Date()
): WeeklyGoal {
  const profile = normalizeProfileRow(row.profiles);

  return {
    category: row.category,
    createdAt: row.created_at,
    description: row.description,
    displayUnit: getGoalDisplayUnit(row.metric_type, row.metric_unit),
    groupId: row.group_id,
    id: row.id,
    isEditable:
      row.user_id === currentProfileId &&
      isGoalEditable(row.week_start_date, now),
    isOwnGoal: row.user_id === currentProfileId,
    metricType: row.metric_type,
    metricUnit: row.metric_unit,
    ownerName: profile?.display_name ?? "Group member",
    targetAmount: Number(row.target_amount),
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

  return {
    goals: (data as WeeklyGoalRow[]).map((goal) =>
      toWeeklyGoal(goal, groupAccess.profile.id)
    ),
    groupAccess,
    weekStartDate
  };
}
