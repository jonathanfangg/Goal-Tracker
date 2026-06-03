import { logoutAction } from "@/server/auth-actions";
import { requireCurrentUser } from "@/server/auth";

export default async function AccountPage() {
  const user = await requireCurrentUser();

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
          Signed in
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
        <p className="text-slate-600">
          Your group approval status is managed manually in Supabase for V1.
        </p>
      </div>

      <dl className="mt-6 space-y-4 text-sm">
        <div>
          <dt className="font-medium text-slate-700">Email</dt>
          <dd className="mt-1 text-slate-950">{user.email}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-700">User ID</dt>
          <dd className="mt-1 break-all text-slate-950">{user.id}</dd>
        </div>
      </dl>

      <form action={logoutAction} className="mt-6">
        <button
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          type="submit"
        >
          Log out
        </button>
      </form>
    </section>
  );
}
