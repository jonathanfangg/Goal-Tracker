type PagePlaceholderProps = {
  description: string;
  title: string;
};

export function PagePlaceholder({ description, title }: PagePlaceholderProps) {
  return (
    <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
      <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
        Planned V1 screen
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 max-w-2xl text-violet-900">{description}</p>
    </section>
  );
}
