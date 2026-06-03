import { ActivityViewer } from "@/components/activity/activity-viewer";
import { GoalStatusBadge } from "@/components/goals/goal-status-badge";
import { formatAmount, formatPercentage } from "@/lib/format";
import type { DashboardMember } from "@/server/dashboard";

type MemberWeekCardProps = {
  member: DashboardMember;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short"
});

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
                aria-valuenow={Math.round(
                  goal.progress.cappedProgressPercentage
                )}
                className="mt-2 h-2 overflow-hidden rounded-full bg-violet-200"
                role="progressbar"
              >
                <div
                  className="h-full rounded-full bg-violet-600"
                  style={{
                    width: `${goal.progress.cappedProgressPercentage}%`
                  }}
                />
              </div>

              {goal.activities.length > 0 ? (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-violet-950">
                    {goal.activities.length}{" "}
                    {goal.activities.length === 1 ? "activity" : "activities"}
                  </summary>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {goal.activities.map((activity) => (
                      <ActivityViewer
                        activity={activity}
                        key={activity.id}
                        triggerClassName="h-16 w-16 overflow-hidden rounded-md bg-violet-200 transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
                      >
                        {activity.proofPhotoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            alt={`Proof for ${activity.goalTitle}`}
                            className="h-full w-full object-cover"
                            src={activity.proofPhotoUrl}
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center px-1 text-center text-[10px] font-medium text-violet-900">
                            No photo
                          </span>
                        )}
                      </ActivityViewer>
                    ))}
                  </div>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
