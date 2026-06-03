import type { DashboardActivity } from "@/server/dashboard";

type RecentActivityPreviewProps = {
  activity: DashboardActivity[];
};

const amountFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "short",
  timeStyle: "short"
});

function formatAmount(value: number) {
  return amountFormatter.format(value);
}

export function RecentActivityPreview({ activity }: RecentActivityPreviewProps) {
  return (
    <aside className="rounded-lg border border-violet-400 bg-violet-100/95 p-4 shadow-sm">
      <h2 className="text-lg font-semibold tracking-tight">Recent activity</h2>
      {activity.length === 0 ? (
        <p className="mt-3 text-sm font-medium text-violet-900">
          No activity logged yet.
        </p>
      ) : (
        <ul className="mt-3 space-y-3 text-sm text-violet-900">
          {activity.map((item) => (
            <li
              className="border-t border-violet-200 pt-3 first:border-t-0 first:pt-0"
              key={item.id}
            >
              <p>
                <span className="font-semibold text-violet-950">
                  {item.ownerName}
                </span>{" "}
                logged {formatAmount(item.amount)} {item.displayUnit} toward{" "}
                {item.goalTitle}.
              </p>
              <p className="mt-1 text-xs text-violet-700">
                {dateFormatter.format(new Date(item.timestamp))}
              </p>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
