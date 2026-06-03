import Link from "next/link";

import { AuthMessage } from "@/components/auth-message";
import { RequiredMark } from "@/components/ui/required-mark";

type AuthFormProps = {
  action: (formData: FormData) => Promise<void>;
  error?: string;
  mode: "login" | "sign-up";
  success?: string;
};

export function AuthForm({ action, error, mode, success }: AuthFormProps) {
  const isSignUp = mode === "sign-up";

  return (
    <section className="mx-auto w-full max-w-md rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
      <div className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
          Private accountability
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {isSignUp ? "Create account" : "Log in"}
        </h1>
        <p className="text-sm text-violet-900">
          {isSignUp
            ? "Create an account before a group owner manually approves access."
            : "Log in to view your private group dashboard."}
        </p>
      </div>

      <form action={action} className="mt-6 space-y-4">
        <AuthMessage error={error} success={success} />

        {isSignUp ? (
          <label className="block space-y-2">
            <span className="text-sm font-medium text-violet-900">
              Display name
              <RequiredMark />
            </span>
            <input
              autoComplete="name"
              className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
              name="displayName"
              required
              type="text"
            />
          </label>
        ) : null}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            Email
            <RequiredMark />
          </span>
          <input
            autoComplete="email"
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            name="email"
            required
            type="email"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            Password
            <RequiredMark />
          </span>
          <input
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            minLength={8}
            name="password"
            required
            type="password"
          />
        </label>

        <button
          className="w-full rounded-md bg-violet-800 px-4 py-2.5 text-sm font-semibold text-violet-50 transition hover:bg-violet-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
          type="submit"
        >
          {isSignUp ? "Create account" : "Log in"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-violet-900">
        {isSignUp ? "Already have an account?" : "Need an account?"}{" "}
        <Link
          className="font-medium text-violet-950 underline-offset-4 hover:underline"
          href={isSignUp ? "/login" : "/sign-up"}
        >
          {isSignUp ? "Log in" : "Create one"}
        </Link>
      </p>
    </section>
  );
}
