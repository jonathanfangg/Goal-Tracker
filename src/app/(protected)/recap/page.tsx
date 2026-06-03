import { WeekSelector } from "@/components/goals/week-selector";
import { GroupAccessPending } from "@/components/group-access-pending";
import { RecapMemberCard } from "@/components/recap/recap-member-card";
import { getWeeklyRecap } from "@/server/weekly-recap";

type RecapPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParam(
  searchParams: Record<string, string | string[] | undefined>,
  key: string
) {
  const value = searchParams[key];

  return Array.isArray(value) ? value[0] : value;
}

export default async function RecapPage({ searchParams }: RecapPageProps) {
  const resolvedSearchParams = await searchParams;
  const selectedWeek = readSearchParam(resolvedSearchParams, "week");
  const { groupAccess, isWeekComplete, members, weekStartDate } =
    await getWeeklyRecap(selectedWeek);

  if (groupAccess.status === "pending") {
    return <GroupAccessPending />;
  }

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
          {groupAccess.group.name}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Weekly Recap
        </h1>
      </section>

      <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Browse week</h2>
          <span className="text-xs font-semibold text-violet-700">
            (Monday of the goal week)
          </span>
        </div>
        <div className="mt-4">
          <WeekSelector weekStartDate={weekStartDate} />
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
            Week of {weekStartDate}
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            Completed and missed goals
          </h2>
        </div>

        {!isWeekComplete ? (
          <p className="rounded-lg border border-violet-400 bg-violet-200/70 p-4 text-sm font-medium text-violet-900">
            This week is still in progress. Final completed and missed results
            appear after it ends.
          </p>
        ) : null}

        {members.length === 0 ? (
          <p className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 text-sm font-medium text-violet-900 shadow-sm">
            No group members yet.
          </p>
        ) : (
          <div className="space-y-4">
            {members.map((member) => (
              <RecapMemberCard key={member.profileId} member={member} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
