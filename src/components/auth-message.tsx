type AuthMessageProps = {
  error?: string;
  success?: string;
};

export function AuthMessage({ error, success }: AuthMessageProps) {
  if (!error && !success) {
    return null;
  }

  const message = error ?? success;
  const styles = error
    ? "border-red-200 bg-red-50 text-red-700"
    : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <p className={`rounded-md border px-3 py-2 text-sm font-medium ${styles}`}>
      {message}
    </p>
  );
}
