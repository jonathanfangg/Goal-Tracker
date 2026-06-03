export const PROOF_PHOTO_BUCKET = "proof-photos";

export const MAX_PROOF_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;

export const ACCEPTED_PROOF_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/heif"
] as const;

export type ActivityLogFormFields = {
  activityTimestamp: string;
  amount: number;
  endTimestamp: string;
  note: string | null;
  proofPhoto: File;
  submissionId: string;
  weeklyGoalId: string;
};
