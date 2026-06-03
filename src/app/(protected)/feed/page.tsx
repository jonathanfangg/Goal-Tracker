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
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
            Newest first
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            Recent group activity
          </h2>
        </div>
        <ActivityLogList logs={logs} showOwnerActions={false} />
      </section>
    </div>
  );
}
