import { describe, expect, it } from "vitest";

import {
  buildProofPhotoPath,
  getDefaultActivityTimestamp,
  isActivityTimestampInGoalWeek,
  parseActivityLogFormData
} from "@/lib/activity/rules";

const submissionId = "11111111-1111-4111-8111-111111111111";

function buildFile(type = "image/jpeg", size = 4) {
  return new File(["x".repeat(size)], "proof", {
    type
  });
}

function buildFormData(overrides: Partial<Record<string, string | File>> = {}) {
  const formData = new FormData();

  formData.set("activityTimestamp", "2026-06-03T12:30");
  formData.set("endTimestamp", "2026-06-03T14:00");
  formData.set("amount", "2.5");
  formData.set("note", "Morning session");
  formData.set("proofPhoto", buildFile());
  formData.set("submissionId", submissionId);
  formData.set("weeklyGoalId", "goal-id");

  Object.entries(overrides).forEach(([key, value]) => {
    if (value) {
      formData.set(key, value);
    }
  });

  return formData;
}

describe("activity logging rules", () => {
  it("parses valid activity log form data", () => {
    const result = parseActivityLogFormData(buildFormData());

    expect(result).toMatchObject({
      fields: {
        activityTimestamp: "2026-06-03T16:30:00.000Z",
        amount: 2.5,
        endTimestamp: "2026-06-03T18:00:00.000Z",
        note: "Morning session",
        submissionId,
        weeklyGoalId: "goal-id"
      },
      ok: true
    });
  });

  it("rejects an end time before the start time", () => {
    const result = parseActivityLogFormData(
      buildFormData({
        activityTimestamp: "2026-06-03T12:30",
        endTimestamp: "2026-06-03T11:00"
      })
    );

    expect(result).toEqual({
      error: "End time must be at or after the start time.",
      ok: false
    });
  });

  it("requires a proof photo", () => {
    const result = parseActivityLogFormData(
      buildFormData({
        proofPhoto: new File([], "empty.jpg", {
          type: "image/jpeg"
        })
      })
    );

    expect(result).toEqual({
      error: "Attach a proof photo.",
      ok: false
    });
  });

  it("rejects unsupported proof photo types", () => {
    const result = parseActivityLogFormData(
      buildFormData({
        proofPhoto: buildFile("image/gif")
      })
    );

    expect(result).toEqual({
      error: "Proof photo must be JPG, PNG, HEIC, or HEIF.",
      ok: false
    });
  });

  it("rejects invalid amounts", () => {
    const result = parseActivityLogFormData(
      buildFormData({
        amount: "0"
      })
    );

    expect(result).toEqual({
      error: "Amount must be greater than zero.",
      ok: false
    });
  });

  it("builds private proof photo paths under group and profile folders", () => {
    expect(
      buildProofPhotoPath({
        file: buildFile("image/png"),
        groupId: "group-id",
        profileId: "profile-id",
        submissionId
      })
    ).toBe(`group-id/profile-id/${submissionId}.png`);
  });

  it("formats default activity timestamps for datetime-local inputs", () => {
    expect(getDefaultActivityTimestamp(new Date("2026-06-03T12:30:45Z"))).toBe(
      "2026-06-03T08:30"
    );
  });

  it("preserves datetime-local wall time in the app timezone", () => {
    const result = parseActivityLogFormData(
      buildFormData({
        activityTimestamp: "2026-06-03T09:00:30"
      })
    );

    expect(result).toMatchObject({
      fields: {
        activityTimestamp: "2026-06-03T13:00:30.000Z"
      },
      ok: true
    });
  });

  it("checks activity timestamps against the selected goal week", () => {
    expect(
      isActivityTimestampInGoalWeek("2026-06-01T04:00:00.000Z", "2026-06-01")
    ).toBe(true);
    expect(
      isActivityTimestampInGoalWeek("2026-06-08T03:59:59.000Z", "2026-06-01")
    ).toBe(true);
    expect(
      isActivityTimestampInGoalWeek("2026-06-08T04:00:00.000Z", "2026-06-01")
    ).toBe(false);
  });
});
