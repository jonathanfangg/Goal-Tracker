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
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link className="text-lg font-semibold" href="/">
            Accountability App
          </Link>
          <nav aria-label="Primary navigation">
            <ul className="flex gap-2 overflow-x-auto pb-1">
              {primaryNavigation.map((item) => (
                <li key={item.href}>
                  <Link
                    className="block whitespace-nowrap rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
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
