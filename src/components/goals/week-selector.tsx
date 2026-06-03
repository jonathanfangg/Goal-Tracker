type WeekSelectorProps = {
  weekStartDate: string;
};

export function WeekSelector({ weekStartDate }: WeekSelectorProps) {
  return (
    <form className="flex flex-col gap-3 sm:flex-row sm:items-end" method="get">
      <label className="block space-y-2">
        <span className="text-sm font-medium text-violet-900">Week</span>
        <input
          className="rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
          defaultValue={weekStartDate}
          name="week"
          type="date"
        />
      </label>
      <button
        className="w-fit rounded-md border border-violet-500 px-4 py-2 text-sm font-semibold text-violet-950 transition hover:bg-violet-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-800"
        type="submit"
      >
        View week
      </button>
    </form>
  );
}
