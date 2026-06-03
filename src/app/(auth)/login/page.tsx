import { AuthForm } from "@/components/auth-form";
import { loginAction } from "@/server/auth-actions";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error, success } = await searchParams;

  return (
    <main className="flex min-h-screen items-center bg-violet-300 px-4 py-10 text-violet-950">
      <AuthForm
        action={loginAction}
        error={error}
        mode="login"
        success={success}
      />
    </main>
  );
}
