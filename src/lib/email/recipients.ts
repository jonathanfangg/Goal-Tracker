import type { BehindGoal } from "@/lib/email/templates";
import type { EmailRecipient } from "@/lib/email/types";
import type { GoalStatus } from "@/lib/goals/progress";

export type MemberGoal = {
  displayUnit: string;
  loggedAmount: number;
  status: GoalStatus;
  targetAmount: number;
  title: string;
  userId: string;
};

export type BehindPaceRecipient = {
  behindGoals: BehindGoal[];
  recipient: EmailRecipient;
};

// Members are "meaningfully behind" when at least one of their goals is
// flagged behind pace by the shared status calculation.
export function selectBehindPaceRecipients({
  goals,
  members
}: {
  goals: MemberGoal[];
  members: EmailRecipient[];
}): BehindPaceRecipient[] {
  const behindByMember = goals.reduce<Record<string, BehindGoal[]>>(
    (grouped, goal) => {
      if (goal.status !== "behind") {
        return grouped;
      }

      (grouped[goal.userId] ??= []).push({
        displayUnit: goal.displayUnit,
        loggedAmount: goal.loggedAmount,
        targetAmount: goal.targetAmount,
        title: goal.title
      });

      return grouped;
    },
    {}
  );

  return members
    .filter((member) => (behindByMember[member.profileId]?.length ?? 0) > 0)
    .map((member) => ({
      behindGoals: behindByMember[member.profileId],
      recipient: member
    }));
}

export function filterUnsentRecipients<TItem>(
  items: TItem[],
  getProfileId: (item: TItem) => string,
  sentProfileIds: Set<string>
): TItem[] {
  return items.filter((item) => !sentProfileIds.has(getProfileId(item)));
}
