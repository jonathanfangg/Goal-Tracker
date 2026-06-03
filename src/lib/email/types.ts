export const EMAIL_TYPES = [
  "weekly_goal_setup_reminder",
  "midweek_behind_pace_reminder",
  "weekly_group_recap"
] as const;

export type EmailType = (typeof EMAIL_TYPES)[number];

export type RenderedEmail = {
  html: string;
  subject: string;
  text: string;
};

export type EmailRecipient = {
  email: string;
  name: string;
  profileId: string;
};
