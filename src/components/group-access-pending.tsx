export function GroupAccessPending() {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
        Approval pending
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Private group access is not active yet
      </h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        Your account is signed in, but it has not been approved for the private
        accountability group. Group goals, activity logs, proof photos, and
        recaps stay hidden until a membership is approved.
      </p>
    </section>
  );
}
