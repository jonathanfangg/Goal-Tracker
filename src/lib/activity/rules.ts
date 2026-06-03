import {
  ACCEPTED_PROOF_PHOTO_TYPES,
  MAX_PROOF_PHOTO_SIZE_BYTES,
  type ActivityLogFormFields
} from "@/lib/activity/constants";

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

function validateTimestamp(value: string) {
  const timestampValue = value.length === 16 ? `${value}:00.000Z` : value;
  const parsed = new Date(timestampValue);

  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function getDefaultActivityTimestamp(now = new Date()) {
  return now.toISOString().slice(0, 16);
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

export function parseActivityLogFormData(
  formData: FormData
): ValidationResult<ActivityLogFormFields> {
  const weeklyGoalId = readField(formData, "weeklyGoalId");
  const amountValue = readField(formData, "amount");
  const activityTimestampValue = readField(formData, "activityTimestamp");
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
      error: "Choose a valid activity time.",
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
      note: note || null,
      proofPhoto,
      submissionId,
      weeklyGoalId
    },
    ok: true
  };
}
