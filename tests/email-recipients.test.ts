import { describe, expect, it } from "vitest";

import {
  filterUnsentRecipients,
  type MemberGoal,
  selectBehindPaceRecipients
} from "@/lib/email/recipients";
import type { EmailRecipient } from "@/lib/email/types";

const members: EmailRecipient[] = [
  { email: "alex@example.com", name: "Alex", profileId: "member-a" },
  { email: "jon@example.com", name: "Jonathan", profileId: "member-b" }
];

function buildGoal(overrides: Partial<MemberGoal> = {}): MemberGoal {
  return {
    displayUnit: "hours",
    loggedAmount: 2,
    status: "behind",
    targetAmount: 10,
    title: "Study",
    userId: "member-a",
    ...overrides
  };
}

describe("selectBehindPaceRecipients", () => {
  it("returns only members with at least one behind goal", () => {
    const result = selectBehindPaceRecipients({
      goals: [
        buildGoal({ status: "behind", title: "MCAT", userId: "member-a" }),
        buildGoal({ status: "on_track", userId: "member-a" }),
        buildGoal({ status: "completed", userId: "member-b" })
      ],
      members
    });

    expect(result).toHaveLength(1);
    expect(result[0].recipient.profileId).toBe("member-a");
    expect(result[0].behindGoals.map((goal) => goal.title)).toEqual(["MCAT"]);
  });

  it("returns nobody when no goals are behind", () => {
    expect(
      selectBehindPaceRecipients({
        goals: [buildGoal({ status: "ahead" })],
        members
      })
    ).toEqual([]);
  });
});

describe("filterUnsentRecipients", () => {
  it("drops recipients that already have a sent event", () => {
    expect(
      filterUnsentRecipients(
        members,
        (member) => member.profileId,
        new Set(["member-a"])
      ).map((member) => member.profileId)
    ).toEqual(["member-b"]);
  });

  it("keeps everyone when nothing has been sent", () => {
    expect(
      filterUnsentRecipients(members, (member) => member.profileId, new Set())
    ).toHaveLength(2);
  });
});
