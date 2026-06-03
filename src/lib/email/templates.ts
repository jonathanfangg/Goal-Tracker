import { formatAmount } from "@/lib/format";
import type { RenderedEmail } from "@/lib/email/types";

export type RecapEmailGoal = {
  displayUnit: string;
  finalLoggedAmount: number;
  statusLabel: string;
  targetAmount: number;
  title: string;
};

export type RecapEmailMember = {
  goals: RecapEmailGoal[];
  name: string;
  totalActivityCount: number;
};

export type BehindGoal = {
  displayUnit: string;
  loggedAmount: number;
  targetAmount: number;
  title: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(heading: string, bodyHtml: string) {
  return [
    '<div style="font-family: system-ui, sans-serif; color: #1e1b4b;">',
    `<h1 style="font-size: 20px;">${escapeHtml(heading)}</h1>`,
    bodyHtml,
    "</div>"
  ].join("");
}

function button(href: string, label: string) {
  return `<p><a href="${escapeHtml(href)}" style="color: #6d28d9; font-weight: 600;">${escapeHtml(label)}</a></p>`;
}

function formatProgress(logged: number, target: number, unit: string) {
  return `${formatAmount(logged)} / ${formatAmount(target)} ${unit}`;
}

export function renderGoalSetupReminderEmail({
  appBaseUrl,
  groupName,
  recipientName,
  weekStartDate
}: {
  appBaseUrl: string;
  groupName: string;
  recipientName: string;
  weekStartDate: string;
}): RenderedEmail {
  const subject = `Set your goals for the week of ${weekStartDate}`;
  const goalsUrl = `${appBaseUrl}/goals`;

  const text = [
    `Hi ${recipientName},`,
    "",
    `A new week has started in ${groupName}. Set your weekly goals so the group can follow your progress.`,
    "",
    `Set your goals: ${goalsUrl}`
  ].join("\n");

  const html = layout(
    `Set your goals for the week of ${weekStartDate}`,
    [
      `<p>Hi ${escapeHtml(recipientName)},</p>`,
      `<p>A new week has started in ${escapeHtml(groupName)}. Set your weekly goals so the group can follow your progress.</p>`,
      button(goalsUrl, "Set your goals")
    ].join("")
  );

  return { html, subject, text };
}

export function renderBehindPaceReminderEmail({
  appBaseUrl,
  behindGoals,
  recipientName,
  weekStartDate
}: {
  appBaseUrl: string;
  behindGoals: BehindGoal[];
  recipientName: string;
  weekStartDate: string;
}): RenderedEmail {
  const subject = `You're behind pace for the week of ${weekStartDate}`;
  const logUrl = `${appBaseUrl}/log-activity`;

  const text = [
    `Hi ${recipientName},`,
    "",
    "You're behind pace on these goals this week:",
    ...behindGoals.map(
      (goal) =>
        `- ${goal.title}: ${formatProgress(goal.loggedAmount, goal.targetAmount, goal.displayUnit)}`
    ),
    "",
    `Log proof-backed progress: ${logUrl}`
  ].join("\n");

  const html = layout(
    "You're behind pace this week",
    [
      `<p>Hi ${escapeHtml(recipientName)},</p>`,
      "<p>You're behind pace on these goals this week:</p>",
      "<ul>",
      ...behindGoals.map(
        (goal) =>
          `<li>${escapeHtml(goal.title)}: ${escapeHtml(formatProgress(goal.loggedAmount, goal.targetAmount, goal.displayUnit))}</li>`
      ),
      "</ul>",
      button(logUrl, "Log activity")
    ].join("")
  );

  return { html, subject, text };
}

export function renderWeeklyRecapEmail({
  appBaseUrl,
  groupName,
  members,
  weekStartDate
}: {
  appBaseUrl: string;
  groupName: string;
  members: RecapEmailMember[];
  weekStartDate: string;
}): RenderedEmail {
  const subject = `Weekly recap for ${groupName} — week of ${weekStartDate}`;
  const recapUrl = `${appBaseUrl}/recap`;

  const textLines: string[] = [
    `Weekly recap for ${groupName} — week of ${weekStartDate}`,
    ""
  ];
  const htmlSections: string[] = [];

  members.forEach((member) => {
    textLines.push(`${member.name} — ${member.totalActivityCount} activities`);
    htmlSections.push(
      `<h2 style="font-size: 16px;">${escapeHtml(member.name)} — ${member.totalActivityCount} activities</h2>`
    );

    if (member.goals.length === 0) {
      textLines.push("  No goals set this week.");
      htmlSections.push("<p>No goals set this week.</p>");
    } else {
      htmlSections.push("<ul>");
      member.goals.forEach((goal) => {
        const line = `${goal.title}: ${formatProgress(goal.finalLoggedAmount, goal.targetAmount, goal.displayUnit)} — ${goal.statusLabel}`;

        textLines.push(`  ${line}`);
        htmlSections.push(`<li>${escapeHtml(line)}</li>`);
      });
      htmlSections.push("</ul>");
    }

    textLines.push("");
  });

  textLines.push(`View the full recap: ${recapUrl}`);

  const html = layout(
    `Weekly recap for ${groupName}`,
    htmlSections.join("") + button(recapUrl, "View the full recap")
  );

  return { html, subject, text: textLines.join("\n") };
}
