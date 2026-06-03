import { FormSubmitButton } from "@/components/form-submit-button";
import { deleteActivityLogAction } from "@/server/activity-log-actions";
import type { ActivityLog } from "@/server/activity-logs";

type ActivityLogListProps = {
  logs: ActivityLog[];
};

const amountFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short"
});

function formatAmount(value: number) {
  return amountFormatter.format(value);
}

export function ActivityLogList({ logs }: ActivityLogListProps) {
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
    <section className="space-y-3">
      {logs.map((log) => (
        <article
          className="rounded-lg border border-violet-400 bg-violet-100/95 p-4 shadow-sm"
          key={log.id}
        >
          <div className="grid gap-4 sm:grid-cols-[144px_1fr]">
            <div className="aspect-square overflow-hidden rounded-md bg-violet-200">
              {log.proofPhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt={`Proof for ${log.goalTitle}`}
                  className="h-full w-full object-cover"
                  src={log.proofPhotoUrl}
                />
              ) : (
                <div className="flex h-full items-center justify-center px-3 text-center text-sm font-medium text-violet-900">
                  Proof unavailable
                </div>
              )}
            </div>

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
                {dateFormatter.format(new Date(log.activityTimestamp))}
              </p>
              {log.note ? (
                <p className="mt-3 text-sm text-violet-900">{log.note}</p>
              ) : null}

              {log.isOwnLog ? (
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
    </section>
  );
}
