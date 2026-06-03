import { type GoalStatus } from "@/lib/goals/progress";
import {
  getCurrentWeekStartDate,
  getPreviousWeekStartDate,
  hasWeekEnded,
  normalizeWeekStartDate
} from "@/lib/goals/rules";
import {
  type GroupAccess,
  type GroupMember,
  getApprovedGroupMembers
} from "@/server/group-access";
import { recordRecapView } from "@/server/instrumentation";
import { createSupabaseServerClient } from "@/server/supabase";
import { type WeeklyGoal, getWeeklyGoalsForWeek } from "@/server/weekly-goals";

type RecapActivityRow = {
  amount: number | string;
  user_id: string;
};

type MemberActivityTotals = {
  count: number;
  totalLoggedAmount: number;
};

export type RecapGoal = {
  category: string;
  displayUnit: string;
  finalLoggedAmount: number;
  id: string;
  status: GoalStatus;
  statusLabel: string;
  targetAmount: number;
  title: string;
};

export type RecapMember = {
  goals: RecapGoal[];
  isCurrentUser: boolean;
  name: string;
  profileId: string;
  totalActivityCount: number;
  totalLoggedAmount: number;
};

export type WeeklyRecap = {
  groupAccess: GroupAccess;
  isWeekComplete: boolean;
  members: RecapMember[];
  weekStartDate: string;
};

export function getDefaultRecapWeekStartDate(now = new Date()) {
  const currentWeek = getCurrentWeekStartDate(now);

  return getPreviousWeekStartDate(currentWeek) ?? currentWeek;
}

export function summarizeActivityByMember(rows: RecapActivityRow[]) {
  return rows.reduce<Record<string, MemberActivityTotals>>((totals, row) => {
    const entry = (totals[row.user_id] ??= {
      count: 0,
      totalLoggedAmount: 0
    });

    entry.count += 1;
    entry.totalLoggedAmount += Number(row.amount);

    return totals;
  }, {});
}

function toRecapGoal(goal: WeeklyGoal): RecapGoal {
  return {
    category: goal.category,
    displayUnit: goal.displayUnit,
    finalLoggedAmount: goal.loggedAmount,
    id: goal.id,
    status: goal.progress.status,
    statusLabel: goal.progress.statusLabel,
    targetAmount: goal.targetAmount,
    title: goal.title
  };
}

export function buildRecapMembers({
  activityByMember,
  currentProfileId,
  goals,
  members
}: {
  activityByMember: Record<string, MemberActivityTotals>;
  currentProfileId: string;
  goals: WeeklyGoal[];
  members: GroupMember[];
}): RecapMember[] {
  const goalsByMember = goals.reduce<Record<string, WeeklyGoal[]>>(
    (grouped, goal) => {
      (grouped[goal.userId] ??= []).push(goal);

      return grouped;
    },
    {}
  );

  return members
    .map((member) => {
      const totals = activityByMember[member.profileId];

      return {
        goals: (goalsByMember[member.profileId] ?? []).map(toRecapGoal),
        isCurrentUser: member.profileId === currentProfileId,
        name: member.name,
        profileId: member.profileId,
        totalActivityCount: totals?.count ?? 0,
        totalLoggedAmount: totals?.totalLoggedAmount ?? 0
      };
    })
    .sort((a, b) => {
      if (a.isCurrentUser !== b.isCurrentUser) {
        return a.isCurrentUser ? -1 : 1;
      }

      return a.name.localeCompare(b.name);
    });
}

export async function getWeeklyRecap(
  selectedDate?: string
): Promise<WeeklyRecap> {
  const weekStartDate =
    normalizeWeekStartDate(selectedDate ?? "") ??
    getDefaultRecapWeekStartDate();
  const { goals, groupAccess } = await getWeeklyGoalsForWeek(weekStartDate);

  if (groupAccess.status === "pending") {
    return {
      groupAccess,
      isWeekComplete: false,
      members: [],
      weekStartDate
    };
  }

  const [members, activityRows] = await Promise.all([
    getApprovedGroupMembers(groupAccess.group.id),
    getRecapActivityRows(
      groupAccess.group.id,
      goals.map((goal) => goal.id)
    )
  ]);

  await recordRecapView({
    groupId: groupAccess.group.id,
    profileId: groupAccess.profile.id,
    weekStartDate
  });

  return {
    groupAccess,
    isWeekComplete: hasWeekEnded(weekStartDate),
    members: buildRecapMembers({
      activityByMember: summarizeActivityByMember(activityRows),
      currentProfileId: groupAccess.profile.id,
      goals,
      members
    }),
    weekStartDate
  };
}

async function getRecapActivityRows(groupId: string, goalIds: string[]) {
  if (goalIds.length === 0) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select("user_id, amount")
    .eq("group_id", groupId)
    .in("weekly_goal_id", goalIds);

  if (error) {
    throw error;
  }

  return data as RecapActivityRow[];
}
