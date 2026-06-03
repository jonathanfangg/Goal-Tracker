import { AuthMessage } from "@/components/auth-message";
import { GoalForm } from "@/components/goals/goal-form";
import { WeekSelector } from "@/components/goals/week-selector";
import { WeeklyGoalList } from "@/components/goals/weekly-goal-list";
import { GroupAccessPending } from "@/components/group-access-pending";
import { createWeeklyGoalAction } from "@/server/weekly-goal-actions";
import { getWeeklyGoalsForWeek } from "@/server/weekly-goals";

type GoalsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParam(
  searchParams: Record<string, string | string[] | undefined>,
  key: string
) {
  const value = searchParams[key];

  return Array.isArray(value) ? value[0] : value;
}

export default async function GoalsPage({ searchParams }: GoalsPageProps) {
  const resolvedSearchParams = await searchParams;
  const selectedWeek = readSearchParam(resolvedSearchParams, "week");
  const error = readSearchParam(resolvedSearchParams, "error");
  const success = readSearchParam(resolvedSearchParams, "success");
  const { goals, groupAccess, weekStartDate } =
    await getWeeklyGoalsForWeek(selectedWeek);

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
          Weekly Goals
        </h1>
      </section>

      <AuthMessage error={error} success={success} />

      <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
        <h2 className="text-2xl font-semibold tracking-tight">Create goal</h2>
        <div className="mt-5">
          <GoalForm
            action={createWeeklyGoalAction}
            submitLabel="Create goal"
            weekStartDate={weekStartDate}
          />
        </div>
      </section>

      <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
        <h2 className="text-2xl font-semibold tracking-tight">Browse week</h2>
        <div className="mt-4">
          <WeekSelector weekStartDate={weekStartDate} />
        </div>
      </section>

      <WeeklyGoalList goals={goals} weekStartDate={weekStartDate} />
    </div>
  );
}
