import {
  GOAL_CATEGORIES,
  GOAL_METRIC_TYPES,
  type GoalFormFields,
  type GoalMetricType,
  WEEK_TIME_ZONE
} from "@/lib/goals/constants";

type ValidationSuccess<TFields> = {
  fields: TFields;
  ok: true;
};

type ValidationFailure = {
  error: string;
  ok: false;
};

type ValidationResult<TFields> = ValidationSuccess<TFields> | ValidationFailure;

type TimeZoneParts = {
  day: number;
  hour: number;
  minute: number;
  month: number;
  second: number;
  year: number;
};

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

function readField(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function isGoalMetricType(value: string): value is GoalMetricType {
  return GOAL_METRIC_TYPES.includes(value as GoalMetricType);
}

function formatDateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

function parseDateOnly(dateValue: string) {
  if (!dateOnlyPattern.test(dateValue)) {
    return null;
  }

  const [year, month, day] = dateValue.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (formatDateOnly(parsed) !== dateValue) {
    return null;
  }

  return parsed;
}

function getTimeZoneParts(date: Date, timeZone: string): TimeZoneParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "2-digit",
    second: "2-digit",
    timeZone,
    year: "numeric"
  });

  const values = Object.fromEntries(
    formatter
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)])
  );

  return {
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    month: values.month,
    second: values.second,
    year: values.year
  };
}

function zonedDateTimeToUtc(
  dateParts: TimeZoneParts,
  timeZone = WEEK_TIME_ZONE
) {
  const desiredUtc = Date.UTC(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    dateParts.hour,
    dateParts.minute,
    dateParts.second
  );
  let utcTime = desiredUtc;

  for (let attempts = 0; attempts < 3; attempts += 1) {
    const actualParts = getTimeZoneParts(new Date(utcTime), timeZone);
    const actualUtc = Date.UTC(
      actualParts.year,
      actualParts.month - 1,
      actualParts.day,
      actualParts.hour,
      actualParts.minute,
      actualParts.second
    );

    utcTime -= actualUtc - desiredUtc;
  }

  return new Date(utcTime);
}

export function normalizeWeekStartDate(dateValue: string) {
  const parsed = parseDateOnly(dateValue);

  if (!parsed) {
    return null;
  }

  const daysSinceMonday = (parsed.getUTCDay() + 6) % 7;
  parsed.setUTCDate(parsed.getUTCDate() - daysSinceMonday);

  return formatDateOnly(parsed);
}

export function getCurrentWeekStartDate(now = new Date()) {
  const parts = getTimeZoneParts(now, WEEK_TIME_ZONE);
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));

  return normalizeWeekStartDate(formatDateOnly(date))!;
}

export function getWeekRange(weekStartDate: string) {
  const parsed = parseDateOnly(weekStartDate);

  if (!parsed) {
    return null;
  }

  const start = zonedDateTimeToUtc({
    day: parsed.getUTCDate(),
    hour: 0,
    minute: 0,
    month: parsed.getUTCMonth() + 1,
    second: 0,
    year: parsed.getUTCFullYear()
  });

  const endDate = new Date(parsed);

  endDate.setUTCDate(endDate.getUTCDate() + 7);

  const end = zonedDateTimeToUtc({
    day: endDate.getUTCDate(),
    hour: 0,
    minute: 0,
    month: endDate.getUTCMonth() + 1,
    second: 0,
    year: endDate.getUTCFullYear()
  });

  return { end, start };
}

export function getPreviousWeekStartDate(weekStartDate: string) {
  const parsed = parseDateOnly(weekStartDate);

  if (!parsed) {
    return null;
  }

  parsed.setUTCDate(parsed.getUTCDate() - 7);

  return formatDateOnly(parsed);
}

export function hasWeekEnded(weekStartDate: string, now = new Date()) {
  const range = getWeekRange(weekStartDate);

  return range ? now.getTime() >= range.end.getTime() : false;
}

export function getGoalEditDeadline(weekStartDate: string) {
  const range = getWeekRange(weekStartDate);

  return range?.start ?? null;
}

export function getGoalCreateDeadline(weekStartDate: string) {
  const parsed = parseDateOnly(weekStartDate);

  if (!parsed) {
    return null;
  }

  parsed.setUTCDate(parsed.getUTCDate() + 3);

  return zonedDateTimeToUtc({
    day: parsed.getUTCDate(),
    hour: 23,
    minute: 59,
    month: parsed.getUTCMonth() + 1,
    second: 59,
    year: parsed.getUTCFullYear()
  });
}

export function isGoalCreationAllowed(weekStartDate: string, now = new Date()) {
  const deadline = getGoalCreateDeadline(weekStartDate);

  return deadline ? now.getTime() <= deadline.getTime() : false;
}

function parseGoalCreatedAt(createdAt: string | Date) {
  const date = createdAt instanceof Date ? createdAt : new Date(createdAt);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function wasGoalCreatedBeforeWeek({
  createdAt,
  weekStartDate
}: {
  createdAt: string | Date;
  weekStartDate: string;
}) {
  const created = parseGoalCreatedAt(createdAt);
  const range = getWeekRange(weekStartDate);

  return Boolean(created && range && created.getTime() < range.start.getTime());
}

export function isGoalEditable({
  createdAt,
  now = new Date(),
  weekStartDate
}: {
  createdAt: string | Date;
  now?: Date;
  weekStartDate: string;
}) {
  const range = getWeekRange(weekStartDate);

  return Boolean(
    range &&
    wasGoalCreatedBeforeWeek({ createdAt, weekStartDate }) &&
    now.getTime() < range.start.getTime()
  );
}

export function isGoalDeletable({
  createdAt,
  now = new Date(),
  weekStartDate
}: {
  createdAt: string | Date;
  now?: Date;
  weekStartDate: string;
}) {
  const created = parseGoalCreatedAt(createdAt);
  const range = getWeekRange(weekStartDate);
  const createDeadline = getGoalCreateDeadline(weekStartDate);

  if (!created || !range || !createDeadline) {
    return false;
  }

  if (created.getTime() < range.start.getTime()) {
    return now.getTime() < range.start.getTime();
  }

  return (
    created.getTime() <= createDeadline.getTime() &&
    now.getTime() < range.end.getTime()
  );
}

export function getGoalMetricUnit(
  metricType: GoalMetricType,
  metricUnit: string
) {
  if (metricType === "custom") {
    return metricUnit.trim();
  }

  return null;
}

export function getGoalDisplayUnit(
  metricType: GoalMetricType,
  metricUnit: string | null
) {
  return metricType === "custom" ? (metricUnit ?? "units") : metricType;
}

export function parseGoalFormData(
  formData: FormData
): ValidationResult<GoalFormFields> {
  const title = readField(formData, "title");
  const categorySelection = readField(formData, "category");
  const customCategory = readField(formData, "customCategory");
  const metricTypeValue = readField(formData, "metricType");
  const metricUnitValue = readField(formData, "metricUnit");
  const targetAmountValue = readField(formData, "targetAmount");
  const weekStartDateValue = readField(formData, "weekStartDate");
  const description = readField(formData, "description");

  if (!title) {
    return {
      error: "Enter a goal title.",
      ok: false
    };
  }

  if (
    !GOAL_CATEGORIES.includes(
      categorySelection as (typeof GOAL_CATEGORIES)[number]
    )
  ) {
    return {
      error: "Choose a valid category.",
      ok: false
    };
  }

  const category =
    categorySelection === "Other" && customCategory
      ? customCategory
      : categorySelection;

  if (!category) {
    return {
      error: "Choose or enter a category.",
      ok: false
    };
  }

  if (!isGoalMetricType(metricTypeValue)) {
    return {
      error: "Choose a valid metric type.",
      ok: false
    };
  }

  const metricUnit = getGoalMetricUnit(metricTypeValue, metricUnitValue);

  if (metricTypeValue === "custom" && !metricUnit) {
    return {
      error: "Enter a custom unit.",
      ok: false
    };
  }

  const targetAmount = Number(targetAmountValue);

  if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
    return {
      error: "Target amount must be greater than zero.",
      ok: false
    };
  }

  const weekStartDate = normalizeWeekStartDate(weekStartDateValue);

  if (!weekStartDate) {
    return {
      error: "Choose a valid week start date.",
      ok: false
    };
  }

  return {
    fields: {
      category,
      description: description || null,
      metricType: metricTypeValue,
      metricUnit,
      targetAmount,
      title,
      weekStartDate
    },
    ok: true
  };
}
