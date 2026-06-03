import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const migrationsPath = join(process.cwd(), "supabase", "migrations");

function readMigration(fileName: string) {
  return readFileSync(join(migrationsPath, fileName), "utf8");
}

describe("Supabase migrations", () => {
  it("creates the V1 application tables", () => {
    const schemaMigration = readMigration(
      "20260603000100_create_app_schema.sql"
    );

    [
      "profiles",
      "groups",
      "group_memberships",
      "weekly_goals",
      "activity_logs",
      "weekly_recaps",
      "email_events"
    ].forEach((tableName) => {
      expect(schemaMigration).toContain(`create table public.${tableName}`);
    });

    const eventsMigration = readMigration(
      "20260603000600_create_app_events.sql"
    );

    expect(eventsMigration).toContain("create table public.app_events");
  });

  it("defines core constraints for goals, logs, and email deduplication", () => {
    const schemaMigration = readMigration(
      "20260603000100_create_app_schema.sql"
    );

    expect(schemaMigration).toContain(
      "constraint weekly_goals_target_amount_positive check (target_amount > 0)"
    );
    expect(schemaMigration).toContain(
      "constraint weekly_goals_custom_unit_required"
    );
    expect(schemaMigration).toContain(
      "constraint activity_logs_amount_positive check (amount > 0)"
    );
    expect(schemaMigration).toContain(
      "constraint activity_logs_proof_photo_path_not_blank"
    );
    expect(schemaMigration).toContain(
      "unique (user_id, group_id, email_type, week_start_date)"
    );
  });

  it("enables RLS for all private app tables", () => {
    const rlsMigration = readMigration(
      "20260603000200_enable_rls_and_storage.sql"
    );

    [
      "profiles",
      "groups",
      "group_memberships",
      "weekly_goals",
      "activity_logs",
      "weekly_recaps",
      "email_events"
    ].forEach((tableName) => {
      expect(rlsMigration).toContain(
        `alter table public.${tableName} enable row level security;`
      );
    });

    const eventsMigration = readMigration(
      "20260603000600_create_app_events.sql"
    );

    expect(eventsMigration).toContain(
      "alter table public.app_events enable row level security;"
    );
  });

  it("creates private application event storage for V1 metrics", () => {
    const eventsMigration = readMigration(
      "20260603000600_create_app_events.sql"
    );

    [
      "user_signed_up",
      "user_logged_in",
      "goal_created",
      "activity_logged",
      "photo_uploaded",
      "dashboard_viewed",
      "recap_viewed",
      "email_sent",
      "email_failed"
    ].forEach((eventName) => {
      expect(eventsMigration).toContain(`'${eventName}'`);
    });

    expect(eventsMigration).toContain("create table public.app_events");
    expect(eventsMigration).toContain("app_events_group_week_idx");
    expect(eventsMigration).toContain("app_events_profile_week_idx");
    expect(eventsMigration).not.toContain("create policy");
  });

  it("includes required membership and ownership policies", () => {
    const rlsMigration = readMigration(
      "20260603000200_enable_rls_and_storage.sql"
    );
    const goalLockMigration = readMigration(
      "20260603000400_enforce_weekly_goal_create_lock.sql"
    );
    const activityWeekMigration = readMigration(
      "20260603000500_enforce_activity_log_week.sql"
    );
    const goalLockRulesMigration = readMigration(
      "20260603000700_update_weekly_goal_lock_rules.sql"
    );

    [
      "profiles_insert_own_profile",
      "weekly_goals_insert_own_goals",
      "weekly_goals_update_own_goals",
      "weekly_goals_delete_own_goals",
      "activity_logs_insert_own_goal_logs",
      "activity_logs_delete_own_logs",
      "email_events_select_own_events"
    ].forEach((policyName) => {
      expect(`${rlsMigration}\n${goalLockRulesMigration}`).toContain(
        `create policy "${policyName}"`
      );
    });

    expect(rlsMigration).toContain("public.is_weekly_goal_unlocked");
    expect(rlsMigration).toContain("America/New_York");
    expect(goalLockMigration).toContain(
      'drop policy if exists "weekly_goals_insert_own_goals"'
    );
    expect(goalLockMigration).toContain(
      "and public.is_weekly_goal_unlocked(week_start_date)"
    );
    expect(goalLockRulesMigration).toContain(
      "create or replace function public.is_weekly_goal_create_allowed"
    );
    expect(goalLockRulesMigration).toContain(
      "interval '3 days 23 hours 59 minutes 59 seconds'"
    );
    expect(goalLockRulesMigration).toContain(
      "create or replace function public.is_weekly_goal_editable"
    );
    expect(goalLockRulesMigration).toContain(
      'create policy "weekly_goals_delete_own_goals"'
    );
    expect(activityWeekMigration).toContain(
      "create or replace function public.is_activity_log_in_goal_week"
    );
    expect(activityWeekMigration).toContain(
      'drop policy if exists "activity_logs_insert_own_goal_logs"'
    );
    expect(activityWeekMigration).toContain(
      "and public.is_activity_log_in_goal_week"
    );
    expect(rlsMigration).not.toContain("activity_logs_update");
    expect(rlsMigration).not.toContain(
      "email_events_select_own_or_group_events"
    );
  });

  it("adds an end time and duration constraint to activity logs", () => {
    const durationMigration = readMigration(
      "20260603001000_add_activity_duration.sql"
    );

    expect(durationMigration).toContain(
      "alter table public.activity_logs\n  add column ended_at timestamptz;"
    );
    expect(durationMigration).toContain(
      "set ended_at = activity_timestamp"
    );
    expect(durationMigration).toContain("alter column ended_at set not null");
    expect(durationMigration).toContain(
      "constraint activity_logs_ended_at_after_start"
    );
    expect(durationMigration).toContain("check (ended_at >= activity_timestamp)");
  });

  it("creates a private proof photo bucket with storage policies", () => {
    const rlsMigration = readMigration(
      "20260603000200_enable_rls_and_storage.sql"
    );

    expect(rlsMigration).toContain("'proof-photos'");
    expect(rlsMigration).toContain("false");
    expect(rlsMigration).toContain(
      'create policy "proof_photos_select_approved_group_members"'
    );
    expect(rlsMigration).toContain(
      'create policy "proof_photos_insert_own_group_path"'
    );
    expect(rlsMigration).toContain(
      'create policy "proof_photos_delete_own_group_path"'
    );
  });

  it("seeds the fixed V1 private group", () => {
    const seedMigration = readMigration(
      "20260603000300_seed_default_group.sql"
    );

    expect(seedMigration).toContain("insert into public.groups");
    expect(seedMigration).toContain("'00000000-0000-4000-8000-000000000001'");
    expect(seedMigration).toContain("'Accountability Group'");
    expect(seedMigration).toContain("on conflict (id) do update");
  });

  it("adds a one-call manual approval helper for the default group", () => {
    const approvalMigration = readMigration(
      "20260603000800_add_manual_approval_helper.sql"
    );
    const approvalFixMigration = readMigration(
      "20260603000900_fix_manual_approval_helper.sql"
    );
    const approvalSql = `${approvalMigration}\n${approvalFixMigration}`;

    expect(approvalSql).toContain(
      "create or replace function public.approve_user_for_default_group"
    );
    expect(approvalSql).toContain("from auth.users");
    expect(approvalSql).toContain(
      "insert into public.profiles (auth_user_id, display_name, email)"
    );
    expect(approvalSql).toContain(
      "insert into public.group_memberships (group_id, user_id, role, status)"
    );
    expect(approvalSql).toContain("'00000000-0000-4000-8000-000000000001'");
    expect(approvalSql).toContain("set status = 'approved'");
    expect(approvalFixMigration).toContain("approved_group_id uuid");
    expect(approvalFixMigration).toContain(
      "membership_status public.group_membership_status"
    );
    expect(approvalFixMigration).toContain(
      "on conflict on constraint group_memberships_group_id_user_id_key"
    );
    expect(approvalSql).toContain(
      "revoke all on function public.approve_user_for_default_group(text)"
    );
    expect(approvalSql).toContain(
      "grant execute on function public.approve_user_for_default_group(text)"
    );
    expect(approvalSql).toContain("to service_role");
  });
});
