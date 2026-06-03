"use client";

import { useEffect, useRef, useState } from "react";

type ProofPhotoProps = {
  alt: string;
  url: string | null;
};

export function ProofPhoto({ alt, url }: ProofPhotoProps) {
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

  if (!url) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-md bg-violet-200 px-3 text-center text-sm font-medium text-violet-900">
        Proof unavailable
      </div>
    );
  }

  return (
    <>
      <button
        className="block aspect-square w-full overflow-hidden rounded-md bg-violet-200 transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
        onClick={() => setIsOpen(true)}
        type="button"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={alt} className="h-full w-full object-cover" src={url} />
        <span className="sr-only">Enlarge photo</span>
      </button>

      {isOpen ? (
        <div
          aria-label={alt}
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt={alt}
            className="max-h-[90vh] max-w-[90vw] rounded-md object-contain"
            onClick={(event) => event.stopPropagation()}
            src={url}
          />
        </div>
      ) : null}
    </>
  );
}
