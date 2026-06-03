import {
  ACCEPTED_PROOF_PHOTO_TYPES,
  MAX_PROOF_PHOTO_SIZE_BYTES,
  type ActivityLogFormFields
} from "@/lib/activity/constants";
import { WEEK_TIME_ZONE } from "@/lib/goals/constants";

type ValidationSuccess<TFields> = {
  fields: TFields;
  ok: true;
};

type ValidationFailure = {
  error: string;
  ok: false;
};

type ValidationResult<TFields> = ValidationSuccess<TFields> | ValidationFailure;

const uuidLikePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;
const dateTimeLocalPattern =
  /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{3})?)?$/;

type TimeZoneParts = {
  day: number;
  hour: number;
  minute: number;
  month: number;
  second: number;
  year: number;
};

function readField(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function readFile(formData: FormData, key: string) {
  const value = formData.get(key);

  return value instanceof File ? value : null;
}

function getProofPhotoExtension(file: File) {
  if (file.type === "image/png") {
    return "png";
  }

  if (file.type === "image/heic") {
    return "heic";
  }

  if (file.type === "image/heif") {
    return "heif";
  }

  return "jpg";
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

function parseDateOnlyParts(value: string) {
  if (!dateOnlyPattern.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (parsed.toISOString().slice(0, 10) !== value) {
    return null;
  }

  return {
    day,
    hour: 0,
    minute: 0,
    month,
    second: 0,
    year
  };
}

function parseDateTimeLocal(value: string) {
  const match = dateTimeLocalPattern.exec(value);

  if (!match) {
    return null;
  }

  const [, dateValue, hourValue, minuteValue, secondValue = "0"] = match;
  const dateParts = parseDateOnlyParts(dateValue);

  if (!dateParts) {
    return null;
  }

  const hour = Number(hourValue);
  const minute = Number(minuteValue);
  const second = Number(secondValue);

  if (hour > 23 || minute > 59 || second > 59) {
    return null;
  }

  return zonedDateTimeToUtc({
    ...dateParts,
    hour,
    minute,
    second
  });
}

function validateTimestamp(value: string) {
  const parsed = dateTimeLocalPattern.test(value)
    ? parseDateTimeLocal(value)
    : new Date(value);

  return !parsed || Number.isNaN(parsed.getTime())
    ? null
    : parsed.toISOString();
}

export function getDefaultActivityTimestamp(now = new Date()) {
  const parts = getTimeZoneParts(now, WEEK_TIME_ZONE);
  const dateParts = [
    parts.year.toString().padStart(4, "0"),
    parts.month.toString().padStart(2, "0"),
    parts.day.toString().padStart(2, "0")
  ];
  const timeParts = [
    parts.hour.toString().padStart(2, "0"),
    parts.minute.toString().padStart(2, "0")
  ];

  return `${dateParts.join("-")}T${timeParts.join(":")}`;
}

export function buildProofPhotoPath({
  file,
  groupId,
  profileId,
  submissionId
}: {
  file: File;
  groupId: string;
  profileId: string;
  submissionId: string;
}) {
  return `${groupId}/${profileId}/${submissionId}.${getProofPhotoExtension(file)}`;
}

export function isActivityTimestampInGoalWeek(
  activityTimestamp: string,
  weekStartDate: string
) {
  const weekStartParts = parseDateOnlyParts(weekStartDate);

  if (!weekStartParts) {
    return false;
  }

  const activityDate = new Date(activityTimestamp);

  if (Number.isNaN(activityDate.getTime())) {
    return false;
  }

  const weekStart = zonedDateTimeToUtc(weekStartParts);
  const weekEndPartsDate = new Date(
    Date.UTC(weekStartParts.year, weekStartParts.month - 1, weekStartParts.day)
  );

  weekEndPartsDate.setUTCDate(weekEndPartsDate.getUTCDate() + 7);

  const weekEnd = zonedDateTimeToUtc({
    day: weekEndPartsDate.getUTCDate(),
    hour: 0,
    minute: 0,
    month: weekEndPartsDate.getUTCMonth() + 1,
    second: 0,
    year: weekEndPartsDate.getUTCFullYear()
  });

  return activityDate >= weekStart && activityDate < weekEnd;
}

export function parseActivityLogFormData(
  formData: FormData
): ValidationResult<ActivityLogFormFields> {
  const weeklyGoalId = readField(formData, "weeklyGoalId");
  const amountValue = readField(formData, "amount");
  const activityTimestampValue = readField(formData, "activityTimestamp");
  const endTimestampValue = readField(formData, "endTimestamp");
  const note = readField(formData, "note");
  const submissionId = readField(formData, "submissionId");
  const proofPhoto = readFile(formData, "proofPhoto");

  if (!weeklyGoalId) {
    return {
      error: "Choose a weekly goal.",
      ok: false
    };
  }

  const amount = Number(amountValue);

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      error: "Amount must be greater than zero.",
      ok: false
    };
  }

  const activityTimestamp = validateTimestamp(activityTimestampValue);

  if (!activityTimestamp) {
    return {
      error: "Choose a valid start time.",
      ok: false
    };
  }

  const endTimestamp = validateTimestamp(endTimestampValue);

  if (!endTimestamp) {
    return {
      error: "Choose a valid end time.",
      ok: false
    };
  }

  if (new Date(endTimestamp).getTime() < new Date(activityTimestamp).getTime()) {
    return {
      error: "End time must be at or after the start time.",
      ok: false
    };
  }

  if (!proofPhoto || proofPhoto.size === 0) {
    return {
      error: "Attach a proof photo.",
      ok: false
    };
  }

  if (
    !ACCEPTED_PROOF_PHOTO_TYPES.includes(
      proofPhoto.type as (typeof ACCEPTED_PROOF_PHOTO_TYPES)[number]
    )
  ) {
    return {
      error: "Proof photo must be JPG, PNG, HEIC, or HEIF.",
      ok: false
    };
  }

  if (proofPhoto.size > MAX_PROOF_PHOTO_SIZE_BYTES) {
    return {
      error: "Proof photo must be 10 MB or smaller.",
      ok: false
    };
  }

  if (!uuidLikePattern.test(submissionId)) {
    return {
      error: "Submission ID is invalid.",
      ok: false
    };
  }

  return {
    fields: {
      activityTimestamp,
      amount,
      endTimestamp,
      note: note || null,
      proofPhoto,
      submissionId,
      weeklyGoalId
    },
    ok: true
  };
}
