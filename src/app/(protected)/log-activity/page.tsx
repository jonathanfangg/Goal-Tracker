import { AuthMessage } from "@/components/auth-message";
import { ActivityLogForm } from "@/components/activity/activity-log-form";
import { ActivityLogList } from "@/components/activity/activity-log-list";
import { GroupAccessPending } from "@/components/group-access-pending";
import { getActivityLoggingPageData } from "@/server/activity-logs";

type LogActivityPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParam(
  searchParams: Record<string, string | string[] | undefined>,
  key: string
) {
  const value = searchParams[key];

  return Array.isArray(value) ? value[0] : value;
}

export default async function LogActivityPage({
  searchParams
}: LogActivityPageProps) {
  const resolvedSearchParams = await searchParams;
  const error = readSearchParam(resolvedSearchParams, "error");
  const success = readSearchParam(resolvedSearchParams, "success");
  const { goals, groupAccess, logs, submissionId } =
    await getActivityLoggingPageData();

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
          Log Activity
        </h1>
      </section>

      <AuthMessage error={error} success={success} />

      <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
        <h2 className="text-2xl font-semibold tracking-tight">
          Add proof-backed progress
        </h2>
        <div className="mt-5">
          <ActivityLogForm goals={goals} submissionId={submissionId} />
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
            Recent activity
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            Group proof log
          </h2>
        </div>
        <ActivityLogList logs={logs} />
      </section>
    </div>
  );
}
