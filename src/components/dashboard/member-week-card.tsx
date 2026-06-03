import { GoalStatusBadge } from "@/components/goals/goal-status-badge";
import type { DashboardMember } from "@/server/dashboard";

type MemberWeekCardProps = {
  member: DashboardMember;
};

const amountFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short"
});

function formatAmount(value: number) {
  return amountFormatter.format(value);
}

function formatPercentage(value: number) {
  return `${Math.round(value)}%`;
}

export function MemberWeekCard({ member }: MemberWeekCardProps) {
  return (
    <article className="rounded-lg border border-violet-400 bg-violet-100/95 p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold tracking-tight">
          {member.name}
          {member.isCurrentUser ? (
            <span className="ml-2 rounded-md bg-violet-300 px-2 py-0.5 text-xs font-semibold text-violet-950">
              You
            </span>
          ) : null}
        </h3>
        <p className="text-xs font-medium text-violet-800">
          {member.lastActivityAt
            ? `Last active ${dateFormatter.format(new Date(member.lastActivityAt))}`
            : "No activity yet"}
        </p>
      </div>

      {member.goals.length === 0 ? (
        <p className="mt-3 text-sm font-medium text-violet-900">
          No goals set this week.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {member.goals.map((goal) => (
            <li
              className="border-t border-violet-200 pt-3 first:border-t-0 first:pt-0"
              key={goal.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-violet-700">
                    {goal.category}
                  </p>
                  <p className="font-medium">{goal.title}</p>
                </div>
                <GoalStatusBadge
                  className="shrink-0"
                  label={goal.progress.statusLabel}
                  status={goal.progress.status}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold text-violet-950">
                  {formatAmount(goal.loggedAmount)} /{" "}
                  {formatAmount(goal.targetAmount)} {goal.displayUnit}
                </span>
                <span className="font-medium text-violet-900">
                  {formatPercentage(goal.progress.progressPercentage)} complete
                </span>
              </div>
              <div
                aria-label={`${goal.title} progress`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={Math.round(goal.progress.cappedProgressPercentage)}
                className="mt-2 h-2 overflow-hidden rounded-full bg-violet-200"
                role="progressbar"
              >
                <div
                  className="h-full rounded-full bg-violet-600"
                  style={{ width: `${goal.progress.cappedProgressPercentage}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
