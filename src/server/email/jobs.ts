import { getEmailConfig } from "@/lib/env";
import {
  type MemberGoal,
  filterUnsentRecipients,
  selectBehindPaceRecipients
} from "@/lib/email/recipients";
import {
  type RecapEmailMember,
  renderBehindPaceReminderEmail,
  renderGoalSetupReminderEmail,
  renderWeeklyRecapEmail
} from "@/lib/email/templates";
import {
  type EmailRecipient,
  type EmailType,
  type RenderedEmail
} from "@/lib/email/types";
import {
  getCurrentWeekStartDate,
  getPreviousWeekStartDate,
  hasWeekEnded
} from "@/lib/goals/rules";
import {
  getActiveGroups,
  getGroupMembersWithEmail,
  getGroupWeeklyGoals
} from "@/server/email/data";
import {
  getSentRecipientIds,
  recordEmailEvent
} from "@/server/email/email-events";
import { sendEmail } from "@/server/email/resend-client";
import { recordAppEvent } from "@/server/instrumentation";
import {
  createSupabaseServiceClient,
  type SupabaseServiceClient
} from "@/server/supabase";
import {
  type RecapMember,
  buildRecapMembers,
  summarizeActivityByMember
} from "@/server/weekly-recap";
import type { WeeklyGoal } from "@/server/weekly-goals";

export type JobOutcome = {
  attemptedRecipients: number;
  failed: number;
  sent: number;
  skipped: number;
  status: "completed" | "disabled";
  type: EmailType;
  weekStartDate: string;
};

type BatchCounts = {
  failed: number;
  recipients: number;
  sent: number;
  skipped: number;
};

type BatchItem = {
  email: RenderedEmail;
  recipient: EmailRecipient;
};

function createCounts(): BatchCounts {
  return { failed: 0, recipients: 0, sent: 0, skipped: 0 };
}

function addCounts(into: BatchCounts, from: BatchCounts) {
  into.failed += from.failed;
  into.recipients += from.recipients;
  into.sent += from.sent;
  into.skipped += from.skipped;
}

function disabledOutcome(type: EmailType, weekStartDate: string): JobOutcome {
  return {
    attemptedRecipients: 0,
    failed: 0,
    sent: 0,
    skipped: 0,
    status: "disabled",
    type,
    weekStartDate
  };
}

function completedOutcome(
  type: EmailType,
  weekStartDate: string,
  counts: BatchCounts
): JobOutcome {
  return {
    attemptedRecipients: counts.recipients,
    failed: counts.failed,
    sent: counts.sent,
    skipped: counts.skipped,
    status: "completed",
    type,
    weekStartDate
  };
}

function toMemberGoal(goal: WeeklyGoal): MemberGoal {
  return {
    displayUnit: goal.displayUnit,
    loggedAmount: goal.loggedAmount,
    status: goal.progress.status,
    targetAmount: goal.targetAmount,
    title: goal.title,
    userId: goal.userId
  };
}

function toRecapEmailMember(member: RecapMember): RecapEmailMember {
  return {
    goals: member.goals.map((goal) => ({
      displayUnit: goal.displayUnit,
      finalLoggedAmount: goal.finalLoggedAmount,
      statusLabel: goal.statusLabel,
      targetAmount: goal.targetAmount,
      title: goal.title
    })),
    name: member.name,
    totalActivityCount: member.totalActivityCount
  };
}

async function sendBatch(
  service: SupabaseServiceClient,
  {
    emailType,
    groupId,
    items,
    weekStartDate
  }: {
    emailType: EmailType;
    groupId: string;
    items: BatchItem[];
    weekStartDate: string;
  }
): Promise<BatchCounts> {
  const sentIds = await getSentRecipientIds(service, {
    emailType,
    groupId,
    weekStartDate
  });
  const pending = filterUnsentRecipients(
    items,
    (item) => item.recipient.profileId,
    sentIds
  );
  const counts: BatchCounts = {
    failed: 0,
    recipients: items.length,
    sent: 0,
    skipped: items.length - pending.length
  };

  for (const item of pending) {
    const result = await sendEmail({
      html: item.email.html,
      subject: item.email.subject,
      text: item.email.text,
      to: item.recipient.email
    });

    if (result.status === "skipped") {
      counts.skipped += 1;
      continue;
    }

    await recordEmailEvent(service, {
      emailType,
      groupId,
      profileId: item.recipient.profileId,
      providerMessageId:
        result.status === "sent" ? result.providerMessageId : null,
      status: result.status,
      weekStartDate
    });

    await recordAppEvent(
      {
        emailStatus: result.status,
        emailType,
        eventType: result.status === "sent" ? "email_sent" : "email_failed",
        groupId,
        profileId: item.recipient.profileId,
        weekStartDate
      },
      service
    );

    if (result.status === "sent") {
      counts.sent += 1;
    } else {
      counts.failed += 1;
      console.error("[email] send failed", {
        emailType,
        error: result.error,
        profileId: item.recipient.profileId,
        weekStartDate
      });
    }
  }

  return counts;
}

export async function runWeeklyGoalSetupReminder(
  now = new Date()
): Promise<JobOutcome> {
  const type: EmailType = "weekly_goal_setup_reminder";
  const weekStartDate = getCurrentWeekStartDate(now);
  const config = getEmailConfig();

  if (!config.enabled) {
    return disabledOutcome(type, weekStartDate);
  }

  const service = createSupabaseServiceClient();
  const groups = await getActiveGroups(service);
  const counts = createCounts();

  for (const group of groups) {
    const members = await getGroupMembersWithEmail(service, group.id);
    const items = members.map((recipient) => ({
      email: renderGoalSetupReminderEmail({
        appBaseUrl: config.appBaseUrl,
        groupName: group.name,
        recipientName: recipient.name,
        weekStartDate
      }),
      recipient
    }));

    addCounts(
      counts,
      await sendBatch(service, {
        emailType: type,
        groupId: group.id,
        items,
        weekStartDate
      })
    );
  }

  return completedOutcome(type, weekStartDate, counts);
}

export async function runMidweekBehindPaceReminder(
  now = new Date()
): Promise<JobOutcome> {
  const type: EmailType = "midweek_behind_pace_reminder";
  const weekStartDate = getCurrentWeekStartDate(now);
  const config = getEmailConfig();

  if (!config.enabled) {
    return disabledOutcome(type, weekStartDate);
  }

  const service = createSupabaseServiceClient();
  const groups = await getActiveGroups(service);
  const counts = createCounts();

  for (const group of groups) {
    const members = await getGroupMembersWithEmail(service, group.id);
    const { goals } = await getGroupWeeklyGoals(
      service,
      group.id,
      weekStartDate,
      now
    );
    const behind = selectBehindPaceRecipients({
      goals: goals.map(toMemberGoal),
      members
    });
    const items = behind.map((entry) => ({
      email: renderBehindPaceReminderEmail({
        appBaseUrl: config.appBaseUrl,
        behindGoals: entry.behindGoals,
        recipientName: entry.recipient.name,
        weekStartDate
      }),
      recipient: entry.recipient
    }));

    addCounts(
      counts,
      await sendBatch(service, {
        emailType: type,
        groupId: group.id,
        items,
        weekStartDate
      })
    );
  }

  return completedOutcome(type, weekStartDate, counts);
}

export async function runWeeklyRecapEmail(
  now = new Date()
): Promise<JobOutcome> {
  const type: EmailType = "weekly_group_recap";
  const currentWeek = getCurrentWeekStartDate(now);
  const weekStartDate = getPreviousWeekStartDate(currentWeek) ?? currentWeek;
  const config = getEmailConfig();

  if (!config.enabled) {
    return disabledOutcome(type, weekStartDate);
  }

  if (!hasWeekEnded(weekStartDate, now)) {
    return completedOutcome(type, weekStartDate, createCounts());
  }

  const service = createSupabaseServiceClient();
  const groups = await getActiveGroups(service);
  const counts = createCounts();

  for (const group of groups) {
    const members = await getGroupMembersWithEmail(service, group.id);
    const { activityRows, goals } = await getGroupWeeklyGoals(
      service,
      group.id,
      weekStartDate,
      now
    );
    const recapMembers = buildRecapMembers({
      activityByMember: summarizeActivityByMember(activityRows),
      currentProfileId: "",
      goals,
      members
    });
    // The recap email is identical for everyone in the group, so render it
    // once and reuse it for each recipient.
    const email = renderWeeklyRecapEmail({
      appBaseUrl: config.appBaseUrl,
      groupName: group.name,
      members: recapMembers.map(toRecapEmailMember),
      weekStartDate
    });
    const items = members.map((recipient) => ({ email, recipient }));

    addCounts(
      counts,
      await sendBatch(service, {
        emailType: type,
        groupId: group.id,
        items,
        weekStartDate
      })
    );
  }

  return completedOutcome(type, weekStartDate, counts);
}

export async function runEmailJob(
  type: EmailType,
  now = new Date()
): Promise<JobOutcome> {
  switch (type) {
    case "weekly_goal_setup_reminder":
      return runWeeklyGoalSetupReminder(now);
    case "midweek_behind_pace_reminder":
      return runMidweekBehindPaceReminder(now);
    case "weekly_group_recap":
      return runWeeklyRecapEmail(now);
  }
}
