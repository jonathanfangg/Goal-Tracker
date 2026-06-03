import { ProofPhoto } from "@/components/activity/proof-photo";
import { FormSubmitButton } from "@/components/form-submit-button";
import { ShowMoreList } from "@/components/ui/show-more-list";
import { formatDuration } from "@/lib/activity/duration";
import { formatAmount, formatDateTime } from "@/lib/format";
import { deleteActivityLogAction } from "@/server/activity-log-actions";
import type { ActivityLog } from "@/server/activity-logs";

type ActivityLogListProps = {
  logs: ActivityLog[];
  showOwnerActions?: boolean;
};

export function ActivityLogList({
  logs,
  showOwnerActions = true
}: ActivityLogListProps) {
  if (logs.length === 0) {
    return (
      <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
        <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
          Recent activity
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">
          No activity logged yet
        </h2>
      </section>
    );
  }

  return (
    <ShowMoreList className="space-y-3" initialCount={8} label="activities">
      {logs.map((log) => (
        <article
          className="rounded-lg border border-violet-400 bg-violet-100/95 p-4 shadow-sm"
          key={log.id}
        >
          <div className="grid gap-4 sm:grid-cols-[144px_1fr]">
            <ProofPhoto
              alt={`Proof for ${log.goalTitle}`}
              url={log.proofPhotoUrl}
            />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
                  {log.goalCategory}
                </p>
                <span className="rounded-md bg-violet-300 px-2 py-1 text-xs font-semibold text-violet-950">
                  {log.ownerName}
                </span>
              </div>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">
                {formatAmount(log.amount)}{" "}
                {log.goalMetricUnit ?? log.goalMetricType} toward{" "}
                {log.goalTitle}
              </h3>
              <p className="mt-1 text-sm text-violet-900">
                {formatDateTime(log.activityTimestamp)}
                {formatDuration(log.durationMinutes)
                  ? ` · ${formatDuration(log.durationMinutes)}`
                  : ""}
              </p>
              {log.note ? (
                <p className="mt-3 text-sm text-violet-900">{log.note}</p>
              ) : null}

              {showOwnerActions && log.isOwnLog ? (
                <form action={deleteActivityLogAction} className="mt-4">
                  <input name="activityLogId" type="hidden" value={log.id} />
                  <FormSubmitButton
                    pendingLabel="Deleting..."
                    variant="secondary"
                  >
                    Delete activity
                  </FormSubmitButton>
                </form>
              ) : null}
            </div>
          </div>
        </article>
      ))}
    </ShowMoreList>
  );
}
