import { describe, expect, it } from "vitest";

import {
  renderBehindPaceReminderEmail,
  renderGoalSetupReminderEmail,
  renderWeeklyRecapEmail
} from "@/lib/email/templates";

describe("renderGoalSetupReminderEmail", () => {
  it("addresses the recipient and links to the goals page", () => {
    const email = renderGoalSetupReminderEmail({
      appBaseUrl: "https://app.example.com",
      groupName: "Accountability Group",
      recipientName: "Jonathan",
      weekStartDate: "2026-06-08"
    });

    expect(email.subject).toBe("Set your goals for the week of 2026-06-08");
    expect(email.text).toContain("Hi Jonathan,");
    expect(email.text).toContain("https://app.example.com/goals");
    expect(email.html).toContain("https://app.example.com/goals");
  });
});

describe("renderBehindPaceReminderEmail", () => {
  it("lists the behind goals with progress", () => {
    const email = renderBehindPaceReminderEmail({
      appBaseUrl: "https://app.example.com",
      behindGoals: [
        {
          displayUnit: "hours",
          loggedAmount: 2,
          targetAmount: 10,
          title: "MCAT studying"
        }
      ],
      recipientName: "Alex",
      weekStartDate: "2026-06-01"
    });

    expect(email.subject).toContain("behind pace");
    expect(email.text).toContain("MCAT studying: 2 / 10 hours");
    expect(email.html).toContain("https://app.example.com/log-activity");
  });
});

describe("renderWeeklyRecapEmail", () => {
  it("summarizes each member's goals and totals", () => {
    const email = renderWeeklyRecapEmail({
      appBaseUrl: "https://app.example.com",
      groupName: "Accountability Group",
      members: [
        {
          goals: [
            {
              displayUnit: "miles",
              finalLoggedAmount: 12,
              statusLabel: "Completed",
              targetAmount: 10,
              title: "Run weekly"
            }
          ],
          name: "Alex",
          totalActivityCount: 3
        },
        {
          goals: [],
          name: "Jonathan",
          totalActivityCount: 0
        }
      ],
      weekStartDate: "2026-05-25"
    });

    expect(email.subject).toContain("Weekly recap for Accountability Group");
    expect(email.text).toContain("Alex — 3 activities");
    expect(email.text).toContain("Run weekly: 12 / 10 miles — Completed");
    expect(email.text).toContain("No goals set this week.");
  });

  it("escapes member-provided text in the html body", () => {
    const email = renderWeeklyRecapEmail({
      appBaseUrl: "https://app.example.com",
      groupName: "Group",
      members: [
        {
          goals: [],
          name: "<script>bad</script>",
          totalActivityCount: 0
        }
      ],
      weekStartDate: "2026-05-25"
    });

    expect(email.html).not.toContain("<script>bad</script>");
    expect(email.html).toContain("&lt;script&gt;bad&lt;/script&gt;");
  });
});
