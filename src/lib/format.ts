import { WEEK_TIME_ZONE } from "@/lib/goals/constants";

const amountFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0
});

export function formatAmount(value: number) {
  return amountFormatter.format(value);
}

export function formatPercentage(value: number) {
  return `${Math.round(value)}%`;
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: WEEK_TIME_ZONE
});

export function formatDateTime(value: string | number | Date) {
  return dateTimeFormatter.format(new Date(value));
}
