import { DashboardPreview } from "@/components/dashboard-preview";
import { GroupAccessPending } from "@/components/group-access-pending";
import { getApprovedGroupAccess } from "@/server/group-access";

export default async function HomePage() {
  const groupAccess = await getApprovedGroupAccess();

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
          Group Dashboard
        </h1>
        <p className="max-w-2xl text-violet-900">
          A mobile-first shell for weekly goals, proof-backed activity, and
          private group progress.
        </p>
      </section>
      <DashboardPreview />
    </div>
  );
}
