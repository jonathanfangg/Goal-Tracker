import { getWeekRange } from "@/lib/goals/rules";

export const GOAL_STATUSES = [
  "not_started",
  "behind",
  "on_track",
  "ahead",
  "completed",
  "missed"
] as const;

export type GoalStatus = (typeof GOAL_STATUSES)[number];

// A goal counts as behind when its actual progress falls more than this many
// percentage points below the pace expected at this point in the week.
export const BEHIND_THRESHOLD_PERCENT = 20;

const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  ahead: "Ahead",
  behind: "Behind",
  completed: "Completed",
  missed: "Missed",
  not_started: "Not Started",
  on_track: "On Track"
};

export type GoalProgress = {
  cappedProgressPercentage: number;
  expectedPercentage: number;
  loggedAmount: number;
  progressPercentage: number;
  status: GoalStatus;
  statusLabel: string;
  targetAmount: number;
  weekElapsedFraction: number;
};

export function getGoalStatusLabel(status: GoalStatus) {
  return GOAL_STATUS_LABELS[status];
}

function clampFraction(value: number) {
  if (Number.isNaN(value) || value < 0) {
    return 0;
  }

  return value > 1 ? 1 : value;
}

export function getWeekElapsedFraction(
  weekStartDate: string,
  now = new Date()
) {
  const range = getWeekRange(weekStartDate);

  if (!range) {
    return 0;
  }

  const total = range.end.getTime() - range.start.getTime();

  if (total <= 0) {
    return 0;
  }

  return clampFraction((now.getTime() - range.start.getTime()) / total);
}

function resolveStatus({
  expectedPercentage,
  loggedAmount,
  progressPercentage,
  weekHasEnded
}: {
  expectedPercentage: number;
  loggedAmount: number;
  progressPercentage: number;
  weekHasEnded: boolean;
}): GoalStatus {
  if (progressPercentage >= 100) {
    return "completed";
  }

  if (weekHasEnded) {
    return "missed";
  }

  if (loggedAmount <= 0) {
    return "not_started";
  }

  if (progressPercentage < expectedPercentage - BEHIND_THRESHOLD_PERCENT) {
    return "behind";
  }

  if (progressPercentage > expectedPercentage) {
    return "ahead";
  }

  return "on_track";
}

export function calculateGoalProgress({
  loggedAmount,
  now = new Date(),
  targetAmount,
  weekStartDate
}: {
  loggedAmount: number;
  now?: Date;
  targetAmount: number;
  weekStartDate: string;
}): GoalProgress {
  const progressPercentage =
    targetAmount > 0 ? (loggedAmount / targetAmount) * 100 : 0;
  const cappedProgressPercentage = Math.min(
    100,
    Math.max(0, progressPercentage)
  );

  const range = getWeekRange(weekStartDate);
  const weekElapsedFraction = getWeekElapsedFraction(weekStartDate, now);
  const expectedPercentage = weekElapsedFraction * 100;
  const weekHasEnded = range
    ? now.getTime() >= range.end.getTime()
    : false;

  const status = resolveStatus({
    expectedPercentage,
    loggedAmount,
    progressPercentage,
    weekHasEnded
  });

  return {
    cappedProgressPercentage,
    expectedPercentage,
    loggedAmount,
    progressPercentage,
    status,
    statusLabel: GOAL_STATUS_LABELS[status],
    targetAmount,
    weekElapsedFraction
  };
}
