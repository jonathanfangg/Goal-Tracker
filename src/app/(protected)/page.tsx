import { DashboardPreview } from "@/components/dashboard-preview";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
          This Week
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Group Dashboard
        </h1>
        <p className="max-w-2xl text-slate-600">
          A mobile-first shell for weekly goals, proof-backed activity, and
          private group progress.
        </p>
      </section>
      <DashboardPreview />
    </div>
  );
}
