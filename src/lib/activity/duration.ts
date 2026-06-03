export function getDurationMinutes(startIso: string, endIso: string): number {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return 0;
  }

  return Math.max(0, Math.round((end - start) / 60000));
}

// Formats a minute count as "3 hrs 45 min". Returns null for a zero-length
// span so callers can omit the duration entirely.
export function formatDuration(minutes: number): string | null {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return null;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  const parts: string[] = [];

  if (hours > 0) {
    parts.push(`${hours} hr${hours === 1 ? "" : "s"}`);
  }

  if (remainingMinutes > 0) {
    parts.push(`${remainingMinutes} min`);
  }

  return parts.join(" ");
}

// " · 3 hrs 45 min" for appending after a timestamp, or "" for a zero-length
// span so the separator is omitted too.
export function formatDurationSuffix(minutes: number): string {
  const formatted = formatDuration(minutes);

  return formatted ? ` · ${formatted}` : "";
}
