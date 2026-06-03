"use client";

import { useFormStatus } from "react-dom";

type FormSubmitButtonProps = {
  children: string;
  pendingLabel?: string;
  variant?: "primary" | "secondary";
};

export function FormSubmitButton({
  children,
  pendingLabel = "Saving...",
  variant = "primary"
}: FormSubmitButtonProps) {
  const { pending } = useFormStatus();
  const classes =
    variant === "primary"
      ? "rounded-md bg-violet-800 px-4 py-2.5 text-sm font-semibold text-violet-50 transition hover:bg-violet-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800 disabled:cursor-not-allowed disabled:opacity-70"
      : "rounded-md border border-violet-500 px-4 py-2 text-sm font-semibold text-violet-950 transition hover:bg-violet-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800 disabled:cursor-not-allowed disabled:opacity-70";

  return (
    <button className={classes} disabled={pending} type="submit">
      {pending ? pendingLabel : children}
    </button>
  );
}
