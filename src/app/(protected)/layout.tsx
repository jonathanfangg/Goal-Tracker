import Link from "next/link";
import type { ReactNode } from "react";

import { primaryNavigation } from "@/lib/navigation";
import { requireCurrentUser } from "@/server/auth";

export const dynamic = "force-dynamic";

type ProtectedLayoutProps = {
  children: ReactNode;
};

export default async function ProtectedLayout({
  children
}: ProtectedLayoutProps) {
  await requireCurrentUser();

  return (
    <div className="min-h-screen bg-violet-300 text-violet-950">
      <header className="border-b border-violet-400 bg-violet-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link className="text-lg font-semibold" href="/">
            Accountability App
          </Link>
          <nav aria-label="Primary navigation">
            <ul className="flex gap-2 overflow-x-auto pb-1">
              {primaryNavigation.map((item) => (
                <li key={item.href}>
                  <Link
                    className="block whitespace-nowrap rounded-md border border-violet-400 px-3 py-2 text-sm font-medium text-violet-950 transition hover:border-violet-500 hover:bg-violet-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
                    href={item.href}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
