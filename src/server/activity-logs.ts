import { randomUUID } from "node:crypto";

import { PROOF_PHOTO_BUCKET } from "@/lib/activity/constants";
import { getDurationMinutes } from "@/lib/activity/duration";
import { getCurrentWeekStartDate } from "@/lib/goals/rules";
import {
  type GroupAccess,
  getApprovedGroupAccess
} from "@/server/group-access";
import { createSupabaseServerClient } from "@/server/supabase";
import type { WeeklyGoal } from "@/server/weekly-goals";

type ActivityLogGoalRow = {
  category: string;
  id: string;
  metric_type: WeeklyGoal["metricType"];
  metric_unit: string | null;
  title: string;
};

type ActivityLogProfileRow = {
  display_name: string;
  id: string;
};

export type ActivityLogRow = {
  activity_timestamp: string;
  amount: number | string;
  created_at: string;
  ended_at: string;
  group_id: string;
  id: string;
  note: string | null;
  proof_photo_path: string;
  profiles: ActivityLogProfileRow | ActivityLogProfileRow[] | null;
  user_id: string;
  weekly_goal_id: string;
  weekly_goals: ActivityLogGoalRow | ActivityLogGoalRow[] | null;
};

export type ActivityLog = {
  activityTimestamp: string;
  amount: number;
  durationMinutes: number;
  goalCategory: string;
  goalId: string;
  goalMetricType: WeeklyGoal["metricType"];
  goalMetricUnit: string | null;
  goalTitle: string;
  id: string;
  isOwnLog: boolean;
  note: string | null;
  ownerName: string;
  proofPhotoPath: string;
  proofPhotoUrl: string | null;
};

export type LoggableGoalRow = {
  category: string;
  id: string;
  metric_type: WeeklyGoal["metricType"];
  metric_unit: string | null;
  title: string;
  week_start_date: string;
};

export type LoggableGoal = {
  category: string;
  displayUnit: string;
  id: string;
  title: string;
  weekStartDate: string;
};

export type ActivityLoggingPageData = {
  goals: LoggableGoal[];
  groupAccess: GroupAccess;
  logs: ActivityLog[];
  submissionId: string;
};

// The log-activity page shows a recent confirmation list of group activity.
const LOG_ACTIVITY_RECENT_LIMIT = 12;

function normalizeJoinedRow<TRow>(row: TRow | TRow[] | null) {
  return Array.isArray(row) ? row[0] : row;
}

function getDisplayUnit(
  metricType: WeeklyGoal["metricType"],
  metricUnit: string | null
) {
  return metricType === "custom" ? (metricUnit ?? "units") : metricType;
}

export function toLoggableGoal(row: LoggableGoalRow): LoggableGoal {
  return {
    category: row.category,
    displayUnit: getDisplayUnit(row.metric_type, row.metric_unit),
    id: row.id,
    title: row.title,
    weekStartDate: row.week_start_date
  };
}

export function toActivityLog(
  row: ActivityLogRow,
  currentProfileId: string,
  proofPhotoUrl: string | null
): ActivityLog {
  const goal = normalizeJoinedRow(row.weekly_goals);
  const profile = normalizeJoinedRow(row.profiles);

  return {
    activityTimestamp: row.activity_timestamp,
    amount: Number(row.amount),
    durationMinutes: getDurationMinutes(row.activity_timestamp, row.ended_at),
    goalCategory: goal?.category ?? "Goal",
    goalId: row.weekly_goal_id,
    goalMetricType: goal?.metric_type ?? "count",
    goalMetricUnit: goal?.metric_unit ?? null,
    goalTitle: goal?.title ?? "Weekly goal",
    id: row.id,
    isOwnLog: row.user_id === currentProfileId,
    note: row.note,
    ownerName: profile?.display_name ?? "Group member",
    proofPhotoPath: row.proof_photo_path,
    proofPhotoUrl
  };
}

export function buildActivityLogMutation({
  activityTimestamp,
  amount,
  endTimestamp,
  groupId,
  note,
  profileId,
  proofPhotoPath,
  weeklyGoalId
}: {
  activityTimestamp: string;
  amount: number;
  endTimestamp: string;
  groupId: string;
  note: string | null;
  profileId: string;
  proofPhotoPath: string;
  weeklyGoalId: string;
}) {
  return {
    activity_timestamp: activityTimestamp,
    amount,
    ended_at: endTimestamp,
    group_id: groupId,
    note,
    proof_photo_path: proofPhotoPath,
    user_id: profileId,
    weekly_goal_id: weeklyGoalId
  };
}

export async function getActivityLoggingPageData(): Promise<ActivityLoggingPageData> {
  const groupAccess = await getApprovedGroupAccess();

  if (groupAccess.status === "pending") {
    return {
      goals: [],
      groupAccess,
      logs: [],
      submissionId: randomUUID()
    };
  }

  const [goals, logs] = await Promise.all([
    getLoggableGoals(groupAccess.group.id, groupAccess.profile.id),
    getRecentActivityLogs(groupAccess.group.id, groupAccess.profile.id)
  ]);

  return {
    goals,
    groupAccess,
    logs,
    submissionId: randomUUID()
  };
}

async function getLoggableGoals(groupId: string, profileId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("weekly_goals")
    .select("id, title, category, metric_type, metric_unit, week_start_date")
    .eq("group_id", groupId)
    .eq("user_id", profileId)
    .eq("week_start_date", getCurrentWeekStartDate())
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data as LoggableGoalRow[]).map(toLoggableGoal);
}

async function getSignedProofPhotoUrl(path: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from(PROOF_PHOTO_BUCKET)
    .createSignedUrl(path, 60 * 60);

  if (error) {
    return null;
  }

  return data.signedUrl;
}

// Signs many proof-photo paths in one request. Access is still enforced by
// storage RLS, so only approved group members get usable URLs.
export async function getSignedProofPhotoUrls(
  paths: string[]
): Promise<(string | null)[]> {
  if (paths.length === 0) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from(PROOF_PHOTO_BUCKET)
    .createSignedUrls(paths, 60 * 60);

  if (error || !data) {
    return paths.map(() => null);
  }

  return data.map((item) => item.signedUrl ?? null);
}

async function getRecentActivityLogs(groupId: string, currentProfileId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select(
      "id, weekly_goal_id, group_id, user_id, amount, activity_timestamp, ended_at, note, proof_photo_path, created_at, profiles!inner(id, display_name), weekly_goals!inner(id, title, category, metric_type, metric_unit)"
    )
    .eq("group_id", groupId)
    .order("activity_timestamp", { ascending: false })
    .limit(LOG_ACTIVITY_RECENT_LIMIT);

  if (error) {
    throw error;
  }

  const rows = data as ActivityLogRow[];
  const signedUrls = await Promise.all(
    rows.map((row) => getSignedProofPhotoUrl(row.proof_photo_path))
  );

  return rows.map((row, index) =>
    toActivityLog(row, currentProfileId, signedUrls[index])
  );
}
