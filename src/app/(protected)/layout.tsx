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
    <div className="min-h-screen bg-app-background text-app-text">
      <header className="border-b border-app-border bg-app-panelMuted/95 shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link className="font-display text-xl font-bold" href="/">
            Accountability App
          </Link>
          <nav aria-label="Primary navigation">
            <ul className="flex gap-2 overflow-x-auto pb-1">
              {primaryNavigation.map((item) => (
                <li key={item.href}>
                  <Link
                    className="block whitespace-nowrap rounded-md border border-app-border bg-app-panel/60 px-3 py-2 text-sm font-semibold text-app-text transition hover:bg-app-background/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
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
