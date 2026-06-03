import Link from "next/link";

import { AuthMessage } from "@/components/auth-message";

type AuthFormProps = {
  action: (formData: FormData) => Promise<void>;
  error?: string;
  mode: "login" | "sign-up";
  success?: string;
};

export function AuthForm({ action, error, mode, success }: AuthFormProps) {
  const isSignUp = mode === "sign-up";

  return (
    <section className="mx-auto w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
          Private accountability
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {isSignUp ? "Create account" : "Log in"}
        </h1>
        <p className="text-sm text-slate-600">
          {isSignUp
            ? "Create an account before a group owner manually approves access."
            : "Log in to view your private group dashboard."}
        </p>
      </div>

      <form action={action} className="mt-6 space-y-4">
        <AuthMessage error={error} success={success} />

        {isSignUp ? (
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">
              Display name
            </span>
            <input
              autoComplete="name"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-base outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
              name="displayName"
              required
              type="text"
            />
          </label>
        ) : null}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">Email</span>
          <input
            autoComplete="email"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-base outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
            name="email"
            required
            type="email"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">Password</span>
          <input
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-base outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
            minLength={8}
            name="password"
            required
            type="password"
          />
        </label>

        <button
          className="w-full rounded-md bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          type="submit"
        >
          {isSignUp ? "Create account" : "Log in"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        {isSignUp ? "Already have an account?" : "Need an account?"}{" "}
        <Link
          className="font-medium text-slate-950 underline-offset-4 hover:underline"
          href={isSignUp ? "/login" : "/sign-up"}
        >
          {isSignUp ? "Log in" : "Create one"}
        </Link>
      </p>
    </section>
  );
}
