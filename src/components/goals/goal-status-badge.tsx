import type { GoalStatus } from "@/lib/goals/progress";

// Status is communicated with text plus badge styling, never color alone.
const STATUS_BADGE_STYLES: Record<GoalStatus, string> = {
  ahead: "bg-emerald-200 text-emerald-950",
  behind: "bg-amber-200 text-amber-950",
  completed: "bg-emerald-300 text-emerald-950",
  missed: "bg-rose-200 text-rose-950",
  not_started: "bg-violet-200 text-violet-950",
  on_track: "bg-sky-200 text-sky-950"
};

type GoalStatusBadgeProps = {
  className?: string;
  label: string;
  status: GoalStatus;
};

export function GoalStatusBadge({
  className,
  label,
  status
}: GoalStatusBadgeProps) {
  return (
    <span
      className={`inline-block rounded-md px-3 py-1 text-sm font-semibold ${STATUS_BADGE_STYLES[status]}${className ? ` ${className}` : ""}`}
    >
      {label}
    </span>
  );
}
