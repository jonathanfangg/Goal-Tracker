import { GroupAccessPending } from "@/components/group-access-pending";
import { WeeklyGoalsSummary } from "@/components/goals/weekly-goals-summary";
import { getWeeklyGoalsForWeek } from "@/server/weekly-goals";

export default async function HomePage() {
  const { goals, groupAccess, weekStartDate } = await getWeeklyGoalsForWeek();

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
          Group Dashboard
        </h1>
        <p className="max-w-2xl text-violet-900">
          A mobile-first shell for weekly goals, proof-backed activity, and
          private group progress.
        </p>
      </section>
      <WeeklyGoalsSummary goals={goals} weekStartDate={weekStartDate} />
    </div>
  );
}
