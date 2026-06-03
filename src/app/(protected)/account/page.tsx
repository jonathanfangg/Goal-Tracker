import { logoutAction } from "@/server/auth-actions";
import { requireCurrentUser } from "@/server/auth";

export default async function AccountPage() {
  const user = await requireCurrentUser();

  return (
    <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
          Signed in
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
        <p className="text-violet-900">
          Your group approval status is managed manually in Supabase for V1.
        </p>
      </div>

      <dl className="mt-6 space-y-4 text-sm">
        <div>
          <dt className="font-medium text-violet-900">Email</dt>
          <dd className="mt-1 text-violet-950">{user.email}</dd>
        </div>
        <div>
          <dt className="font-medium text-violet-900">User ID</dt>
          <dd className="mt-1 break-all text-violet-950">{user.id}</dd>
        </div>
      </dl>

      <form action={logoutAction} className="mt-6">
        <button
          className="rounded-md border border-violet-500 px-4 py-2 text-sm font-semibold text-violet-950 transition hover:bg-violet-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
          type="submit"
        >
          Log out
        </button>
      </form>
    </section>
  );
}
