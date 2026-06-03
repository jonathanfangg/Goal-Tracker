"use client";

import { type ReactNode, useState } from "react";

type ShowMoreListProps = {
  children: ReactNode;
  className?: string;
  initialCount?: number;
  label?: string;
};

// Renders a limited number of items with a "Show more" control that reveals
// the rest. Used for recent-activity lists that can grow over time.
export function ShowMoreList({
  children,
  className,
  initialCount = 8,
  label = "items"
}: ShowMoreListProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const items = Array.isArray(children) ? children : [children];
  const visibleItems = isExpanded ? items : items.slice(0, initialCount);
  const hiddenCount = items.length - visibleItems.length;

  return (
    <div className="space-y-3">
      <div className={className}>{visibleItems}</div>
      {hiddenCount > 0 ? (
        <button
          className="flex w-full items-center justify-center gap-1 rounded-md border border-violet-400 bg-violet-100/95 px-3 py-2 text-sm font-semibold text-violet-950 transition hover:bg-violet-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
          onClick={() => setIsExpanded(true)}
          type="button"
        >
          Show {hiddenCount} more {label}
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
