import { AuthForm } from "@/components/auth-form";
import { signUpAction } from "@/server/auth-actions";

type SignUpPageProps = {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
};

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const { error, success } = await searchParams;

  return (
    <main className="flex min-h-screen items-center bg-slate-50 px-4 py-10 text-slate-950">
      <AuthForm
        action={signUpAction}
        error={error}
        mode="sign-up"
        success={success}
      />
    </main>
  );
}
