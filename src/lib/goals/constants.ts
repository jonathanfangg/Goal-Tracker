export const GOAL_CATEGORIES = [
  "Reading",
  "Running",
  "LeetCode",
  "Studying",
  "MCAT",
  "Fitness",
  "Coding",
  "Other"
] as const;

export const GOAL_METRIC_TYPES = [
  "hours",
  "count",
  "miles",
  "pages",
  "custom"
] as const;

export const WEEK_TIME_ZONE = "America/New_York";

export type GoalMetricType = (typeof GOAL_METRIC_TYPES)[number];

export type GoalFormFields = {
  category: string;
  description: string | null;
  metricType: GoalMetricType;
  metricUnit: string | null;
  targetAmount: number;
  title: string;
  weekStartDate: string;
};
