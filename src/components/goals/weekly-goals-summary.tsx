import { WeeklyGoalList } from "@/components/goals/weekly-goal-list";
import type { WeeklyGoal } from "@/server/weekly-goals";

type WeeklyGoalsSummaryProps = {
  goals: WeeklyGoal[];
  weekStartDate: string;
};

export function WeeklyGoalsSummary({
  goals,
  weekStartDate
}: WeeklyGoalsSummaryProps) {
  return (
    <section className="space-y-3">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
          Week of {weekStartDate}
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
          Current weekly goals
        </h2>
      </div>
      <WeeklyGoalList goals={goals} weekStartDate={weekStartDate} />
    </section>
  );
}
