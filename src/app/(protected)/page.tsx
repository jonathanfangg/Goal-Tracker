import { GroupDashboard } from "@/components/dashboard/group-dashboard";
import { GroupAccessPending } from "@/components/group-access-pending";
import { getGroupDashboard } from "@/server/dashboard";

export default async function HomePage() {
  const { groupAccess, members, recentActivity, weekStartDate } =
    await getGroupDashboard();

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
          Each member&apos;s weekly goals, progress, status, and most recent
          proof-backed activity at a glance.
        </p>
      </section>
      <GroupDashboard
        members={members}
        recentActivity={recentActivity}
        weekStartDate={weekStartDate}
      />
    </div>
  );
}
