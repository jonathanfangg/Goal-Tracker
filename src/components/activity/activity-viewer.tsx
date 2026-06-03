import { type ReactNode } from "react";

import { Lightbox } from "@/components/ui/lightbox";
import { formatDuration } from "@/lib/activity/duration";
import { formatAmount, formatDateTime } from "@/lib/format";
import type { DashboardActivity } from "@/server/dashboard";

type ActivityViewerProps = {
  activity: DashboardActivity;
  children: ReactNode;
  triggerClassName?: string;
};

// Wraps a trigger (text row or thumbnail) and opens the activity's proof
// photo plus its details in a Lightbox.
export function ActivityViewer({
  activity,
  children,
  triggerClassName
}: ActivityViewerProps) {
  return (
    <Lightbox
      label={`${activity.ownerName} — ${activity.goalTitle}`}
      trigger={children}
      triggerClassName={triggerClassName}
    >
      <div className="rounded-lg bg-violet-100 p-4 text-violet-950">
        {activity.proofPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={`Proof for ${activity.goalTitle}`}
            className="mx-auto max-h-[70vh] rounded-md object-contain"
            src={activity.proofPhotoUrl}
          />
        ) : (
          <div className="flex h-40 items-center justify-center rounded-md bg-violet-200 text-sm font-medium text-violet-900">
            Proof unavailable
          </div>
        )}

        <div className="mt-4 space-y-1">
          <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
            {activity.goalCategory}
          </p>
          <h3 className="text-xl font-semibold tracking-tight">
            {activity.ownerName} · {formatAmount(activity.amount)}{" "}
            {activity.displayUnit}
          </h3>
          <p className="text-sm text-violet-900">toward {activity.goalTitle}</p>
          <p className="text-sm text-violet-800">
            {formatDateTime(activity.timestamp)}
            {formatDuration(activity.durationMinutes)
              ? ` · ${formatDuration(activity.durationMinutes)}`
              : ""}
          </p>
          {activity.note ? (
            <p className="mt-2 text-sm text-violet-900">{activity.note}</p>
          ) : null}
        </div>
      </div>
    </Lightbox>
  );
}
