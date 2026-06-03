export function GroupAccessPending() {
  return (
    <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
      <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
        Approval pending
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Private group access is not active yet
      </h1>
      <p className="mt-3 max-w-2xl text-violet-900">
        Your account is signed in, but it has not been approved for the private
        accountability group. Group goals, activity logs, proof photos, and
        recaps stay hidden until a membership is approved.
      </p>
    </section>
  );
}
