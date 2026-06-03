import { MemberWeekCard } from "@/components/dashboard/member-week-card";
import { RecentActivityPreview } from "@/components/dashboard/recent-activity-preview";
import type { DashboardActivity, DashboardMember } from "@/server/dashboard";

type GroupDashboardProps = {
  members: DashboardMember[];
  recentActivity: DashboardActivity[];
  weekStartDate: string;
};

export function GroupDashboard({
  members,
  recentActivity,
  weekStartDate
}: GroupDashboardProps) {
  return (
    <section className="space-y-3">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
          Week of {weekStartDate}
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
          This week
        </h2>
      </div>

      {members.length === 0 ? (
        <p className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 text-sm font-medium text-violet-900 shadow-sm">
          No group members yet.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-4">
            {members.map((member) => (
              <MemberWeekCard key={member.profileId} member={member} />
            ))}
          </div>
          <RecentActivityPreview activity={recentActivity} />
        </div>
      )}
    </section>
  );
}
