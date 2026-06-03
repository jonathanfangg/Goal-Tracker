import { ActivityViewer } from "@/components/activity/activity-viewer";
import { ShowMoreList } from "@/components/ui/show-more-list";
import { formatDuration } from "@/lib/activity/duration";
import { formatAmount } from "@/lib/format";
import type { DashboardActivity } from "@/server/dashboard";

type RecentActivityPreviewProps = {
  activity: DashboardActivity[];
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "short",
  timeStyle: "short"
});

export function RecentActivityPreview({
  activity
}: RecentActivityPreviewProps) {
  return (
    <aside className="rounded-lg border border-violet-400 bg-violet-100/95 p-4 shadow-sm">
      <h2 className="text-lg font-semibold tracking-tight">Recent activity</h2>
      {activity.length === 0 ? (
        <p className="mt-3 text-sm font-medium text-violet-900">
          No activity logged yet.
        </p>
      ) : (
        <div className="mt-3">
          <ShowMoreList className="space-y-2" initialCount={8} label="activities">
            {activity.map((item) => (
              <ActivityViewer
                activity={item}
                key={item.id}
                triggerClassName="block w-full rounded-md border border-violet-300 bg-violet-50 px-3 py-2 text-left text-sm text-violet-900 transition hover:bg-violet-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
              >
                <span>
                  <span className="font-semibold text-violet-950">
                    {item.ownerName}
                  </span>{" "}
                  logged {formatAmount(item.amount)} {item.displayUnit} toward{" "}
                  {item.goalTitle}
                </span>
                <span className="mt-1 block text-xs text-violet-700">
                  {dateFormatter.format(new Date(item.timestamp))}
                  {formatDuration(item.durationMinutes)
                    ? ` · ${formatDuration(item.durationMinutes)}`
                    : ""}
                </span>
              </ActivityViewer>
            ))}
          </ShowMoreList>
        </div>
      )}
    </aside>
  );
}
