create or replace function public.is_activity_log_in_goal_week(
  target_weekly_goal_id uuid,
  target_activity_timestamp timestamptz
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.weekly_goals wg
    where wg.id = target_weekly_goal_id
      and target_activity_timestamp >= (
        wg.week_start_date::timestamp at time zone 'America/New_York'
      )
      and target_activity_timestamp < (
        (wg.week_start_date + 7)::timestamp at time zone 'America/New_York'
      )
  )
$$;

drop policy if exists "activity_logs_insert_own_goal_logs"
on public.activity_logs;

create policy "activity_logs_insert_own_goal_logs"
on public.activity_logs
for insert
to authenticated
with check (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
  and public.is_activity_log_in_goal_week(
    weekly_goal_id,
    activity_timestamp
  )
  and exists (
    select 1
    from public.weekly_goals wg
    where wg.id = weekly_goal_id
      and wg.group_id = activity_logs.group_id
      and wg.user_id = public.current_profile_id()
  )
);
