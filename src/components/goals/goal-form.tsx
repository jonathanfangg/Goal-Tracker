import { RequiredMark } from "@/components/ui/required-mark";
import {
  GOAL_CATEGORIES,
  GOAL_METRIC_TYPES,
  type GoalMetricType
} from "@/lib/goals/constants";
import type { WeeklyGoal } from "@/server/weekly-goals";

type GoalFormProps = {
  action: (formData: FormData) => Promise<void>;
  goal?: WeeklyGoal;
  submitLabel: string;
  weekStartDate: string;
};

function getCategoryValue(goal?: WeeklyGoal) {
  if (!goal) {
    return "Reading";
  }

  return GOAL_CATEGORIES.includes(
    goal.category as (typeof GOAL_CATEGORIES)[number]
  )
    ? goal.category
    : "Other";
}

function getCustomCategoryValue(goal?: WeeklyGoal) {
  if (!goal) {
    return "";
  }

  return GOAL_CATEGORIES.includes(
    goal.category as (typeof GOAL_CATEGORIES)[number]
  )
    ? ""
    : goal.category;
}

function getMetricTypeValue(goal?: WeeklyGoal): GoalMetricType {
  return goal?.metricType ?? "hours";
}

export function GoalForm({
  action,
  goal,
  submitLabel,
  weekStartDate
}: GoalFormProps) {
  const categoryValue = getCategoryValue(goal);
  const customCategoryValue = getCustomCategoryValue(goal);
  const metricTypeValue = getMetricTypeValue(goal);

  return (
    <form action={action} className="space-y-4">
      {goal ? <input name="goalId" type="hidden" value={goal.id} /> : null}

      <label className="block space-y-2">
        <span className="text-sm font-medium text-violet-900">
          Title
          <RequiredMark />
        </span>
        <input
          className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
          defaultValue={goal?.title}
          name="title"
          required
          type="text"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            Category
            <RequiredMark />
          </span>
          <select
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            defaultValue={categoryValue}
            name="category"
            required
          >
            {GOAL_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            Custom category
          </span>
          <input
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            defaultValue={customCategoryValue}
            name="customCategory"
            placeholder="Used when Other is selected"
            type="text"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            Metric
            <RequiredMark />
          </span>
          <select
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            defaultValue={metricTypeValue}
            name="metricType"
            required
          >
            {GOAL_METRIC_TYPES.map((metricType) => (
              <option key={metricType} value={metricType}>
                {metricType === "custom" ? "custom unit" : metricType}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            Custom unit
          </span>
          <input
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            defaultValue={goal?.metricUnit ?? ""}
            name="metricUnit"
            placeholder="Used for custom"
            type="text"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            Target
            <RequiredMark />
          </span>
          <input
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            defaultValue={goal?.targetAmount}
            min="0.01"
            name="targetAmount"
            required
            step="0.01"
            type="number"
          />
        </label>
      </div>

      <label className="block space-y-2">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm font-medium text-violet-900">
          <span>
            Week start
            <RequiredMark />
          </span>
          <span className="text-xs font-semibold text-violet-700">
            (Monday of the goal week)
          </span>
        </span>
        <input
          className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
          defaultValue={goal?.weekStartDate ?? weekStartDate}
          name="weekStartDate"
          required
          type="date"
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-violet-900">Description</span>
        <textarea
          className="min-h-24 w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
          defaultValue={goal?.description ?? ""}
          name="description"
        />
      </label>

      <button
        className="rounded-md bg-violet-800 px-4 py-2.5 text-sm font-semibold text-violet-50 transition hover:bg-violet-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
        type="submit"
      >
        {submitLabel}
      </button>
    </form>
  );
}
