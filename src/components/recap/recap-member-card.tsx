import { GoalStatusBadge } from "@/components/goals/goal-status-badge";
import { formatAmount } from "@/lib/format";
import type { RecapMember } from "@/server/weekly-recap";

type RecapMemberCardProps = {
  member: RecapMember;
};

export function RecapMemberCard({ member }: RecapMemberCardProps) {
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
          {member.totalActivityCount} activities ·{" "}
          {formatAmount(member.totalLoggedAmount)} total logged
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
              className="flex flex-wrap items-start justify-between gap-2 border-t border-violet-200 pt-3 first:border-t-0 first:pt-0"
              key={goal.id}
            >
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-violet-700">
                  {goal.category}
                </p>
                <p className="font-medium">{goal.title}</p>
                <p className="mt-1 text-sm font-semibold text-violet-950">
                  {formatAmount(goal.finalLoggedAmount)} /{" "}
                  {formatAmount(goal.targetAmount)} {goal.displayUnit}
                </p>
              </div>
              <GoalStatusBadge
                className="shrink-0"
                label={goal.statusLabel}
                status={goal.status}
              />
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
