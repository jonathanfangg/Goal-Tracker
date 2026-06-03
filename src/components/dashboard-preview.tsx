const previewMembers = [
  {
    name: "Jonathan",
    goals: [
      { label: "LeetCode", progress: "8 / 20 problems", status: "Behind" },
      { label: "Reading", progress: "3 / 5 hours", status: "On Track" }
    ]
  },
  {
    name: "Alex",
    goals: [
      { label: "MCAT", progress: "11 / 15 hours", status: "On Track" },
      { label: "Running", progress: "8 / 10 miles", status: "Ahead" }
    ]
  }
];

export function DashboardPreview() {
  return (
    <section
      aria-label="Dashboard preview"
      className="grid gap-4 lg:grid-cols-[2fr_1fr]"
    >
      <div className="space-y-4">
        {previewMembers.map((member) => (
          <article
            className="rounded-lg border border-violet-400 bg-violet-100/95 p-4 shadow-sm"
            key={member.name}
          >
            <h2 className="text-lg font-semibold">{member.name}</h2>
            <ul className="mt-3 space-y-3">
              {member.goals.map((goal) => (
                <li
                  className="flex flex-col gap-1 border-t border-violet-200 pt-3 first:border-t-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                  key={goal.label}
                >
                  <div>
                    <p className="font-medium">{goal.label}</p>
                    <p className="text-sm text-violet-900">{goal.progress}</p>
                  </div>
                  <span className="w-fit rounded-md bg-violet-300 px-2 py-1 text-sm font-medium text-violet-950">
                    {goal.status}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <aside className="rounded-lg border border-violet-400 bg-violet-100/95 p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Recent Activity</h2>
        <ul className="mt-3 space-y-3 text-sm text-violet-900">
          <li>Alex logged 2 hours of MCAT studying.</li>
          <li>Jonathan logged 3 LeetCode problems.</li>
        </ul>
      </aside>
    </section>
  );
}
