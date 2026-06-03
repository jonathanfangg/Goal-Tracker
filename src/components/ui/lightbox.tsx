"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

type LightboxProps = {
  children: ReactNode;
  label: string;
  trigger: ReactNode;
  triggerClassName?: string;
};

// A reusable click-to-open modal. Closes on click outside, Escape, or the
// Close button, and locks background scroll while open.
export function Lightbox({
  children,
  label,
  trigger,
  triggerClassName
}: LightboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  return (
    <>
      <button
        className={triggerClassName}
        onClick={() => setIsOpen(true)}
        type="button"
      >
        {trigger}
      </button>

      {isOpen ? (
        <div
          aria-label={label}
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setIsOpen(false)}
          role="dialog"
        >
          <button
            className="absolute right-4 top-4 rounded-md border border-white/50 bg-black/40 px-3 py-2 text-sm font-semibold text-white transition hover:bg-black/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => setIsOpen(false)}
            ref={closeButtonRef}
            type="button"
          >
            Close
          </button>
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            {children}
          </div>
        </div>
      ) : null}
    </>
  );
}
