import { ActivityLogList } from "@/components/activity/activity-log-list";
import { GroupAccessPending } from "@/components/group-access-pending";
import { getActivityFeedData } from "@/server/activity-logs";

export default async function FeedPage() {
  const { groupAccess, logs } = await getActivityFeedData();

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
          Activity Feed
        </h1>
        <p className="max-w-2xl text-violet-900">
          Recent proof-backed activity from across the group, newest first.
        </p>
      </section>

      <ActivityLogList logs={logs} showOwnerActions={false} />
    </div>
  );
}
