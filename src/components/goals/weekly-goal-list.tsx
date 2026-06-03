import { GoalForm } from "@/components/goals/goal-form";
import type { GoalStatus } from "@/lib/goals/progress";
import { updateWeeklyGoalAction } from "@/server/weekly-goal-actions";
import type { WeeklyGoal } from "@/server/weekly-goals";

type WeeklyGoalListProps = {
  goals: WeeklyGoal[];
  weekStartDate: string;
};

const amountFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0
});

// Status is communicated with text and shape, never color alone.
const STATUS_BADGE_STYLES: Record<GoalStatus, string> = {
  ahead: "bg-emerald-200 text-emerald-950",
  behind: "bg-amber-200 text-amber-950",
  completed: "bg-emerald-300 text-emerald-950",
  missed: "bg-rose-200 text-rose-950",
  not_started: "bg-violet-200 text-violet-950",
  on_track: "bg-sky-200 text-sky-950"
};

function formatAmount(value: number) {
  return amountFormatter.format(value);
}

function formatPercentage(value: number) {
  return `${Math.round(value)}%`;
}

export function WeeklyGoalList({ goals, weekStartDate }: WeeklyGoalListProps) {
  if (goals.length === 0) {
    return (
      <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
        <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
          Empty week
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">
          No goals for this week
        </h2>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      {goals.map((goal) => (
        <article
          className="rounded-lg border border-violet-400 bg-violet-100/95 p-4 shadow-sm"
          key={goal.id}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
                  {goal.category}
                </p>
                <span className="rounded-md bg-violet-300 px-2 py-1 text-xs font-semibold text-violet-950">
                  {goal.ownerName}
                </span>
              </div>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">
                {goal.title}
              </h3>
              {goal.description ? (
                <p className="mt-2 text-sm text-violet-900">
                  {goal.description}
                </p>
              ) : null}
            </div>
            <span
              className={`shrink-0 rounded-md px-3 py-1 text-sm font-semibold ${STATUS_BADGE_STYLES[goal.progress.status]}`}
            >
              {goal.progress.statusLabel}
            </span>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-violet-950">
                {formatAmount(goal.loggedAmount)} /{" "}
                {formatAmount(goal.targetAmount)} {goal.displayUnit}
              </p>
              <p className="text-sm font-medium text-violet-900">
                {formatPercentage(goal.progress.progressPercentage)} complete
              </p>
            </div>
            <div
              aria-label={`${goal.title} progress`}
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={Math.round(goal.progress.cappedProgressPercentage)}
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-violet-200"
              role="progressbar"
            >
              <div
                className="h-full rounded-full bg-violet-600"
                style={{
                  width: `${goal.progress.cappedProgressPercentage}%`
                }}
              />
            </div>
          </div>

          {goal.isOwnGoal ? (
            <div className="mt-4 border-t border-violet-300 pt-4">
              {goal.isEditable ? (
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-violet-950">
                    Edit goal
                  </summary>
                  <div className="mt-4">
                    <GoalForm
                      action={updateWeeklyGoalAction}
                      goal={goal}
                      submitLabel="Save goal"
                      weekStartDate={weekStartDate}
                    />
                  </div>
                </details>
              ) : (
                <p className="text-sm font-medium text-violet-900">
                  Editing is locked for this week.
                </p>
              )}
            </div>
          ) : null}
        </article>
      ))}
    </section>
  );
}
