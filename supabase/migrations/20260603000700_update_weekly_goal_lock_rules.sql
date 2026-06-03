create or replace function public.week_start_at_eastern(goal_week_start_date date)
returns timestamptz
language sql
stable
as $$
  select goal_week_start_date::timestamp at time zone 'America/New_York'
$$;

create or replace function public.weekly_goal_create_deadline(goal_week_start_date date)
returns timestamptz
language sql
stable
as $$
  select (
    goal_week_start_date::timestamp + interval '3 days 23 hours 59 minutes 59 seconds'
  ) at time zone 'America/New_York'
$$;

create or replace function public.week_end_at_eastern(goal_week_start_date date)
returns timestamptz
language sql
stable
as $$
  select (
    goal_week_start_date::timestamp + interval '7 days'
  ) at time zone 'America/New_York'
$$;

create or replace function public.is_weekly_goal_create_allowed(goal_week_start_date date)
returns boolean
language sql
stable
as $$
  select now() <= public.weekly_goal_create_deadline(goal_week_start_date)
$$;

create or replace function public.is_weekly_goal_unlocked(goal_week_start_date date)
returns boolean
language sql
stable
as $$
  select now() < public.week_start_at_eastern(goal_week_start_date)
$$;

create or replace function public.is_weekly_goal_editable(
  goal_week_start_date date,
  goal_created_at timestamptz
)
returns boolean
language sql
stable
as $$
  select goal_created_at < public.week_start_at_eastern(goal_week_start_date)
    and now() < public.week_start_at_eastern(goal_week_start_date)
$$;

create or replace function public.is_weekly_goal_deletable(
  goal_week_start_date date,
  goal_created_at timestamptz
)
returns boolean
language sql
stable
as $$
  select case
    when goal_created_at < public.week_start_at_eastern(goal_week_start_date)
      then now() < public.week_start_at_eastern(goal_week_start_date)
    else goal_created_at <= public.weekly_goal_create_deadline(goal_week_start_date)
      and now() < public.week_end_at_eastern(goal_week_start_date)
  end
$$;

drop policy if exists "weekly_goals_insert_own_goals"
on public.weekly_goals;

create policy "weekly_goals_insert_own_goals"
on public.weekly_goals
for insert
to authenticated
with check (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
  and public.is_weekly_goal_create_allowed(week_start_date)
);

drop policy if exists "weekly_goals_update_own_goals"
on public.weekly_goals;

create policy "weekly_goals_update_own_goals"
on public.weekly_goals
for update
to authenticated
using (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
  and public.is_weekly_goal_editable(week_start_date, created_at)
)
with check (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
  and public.is_weekly_goal_editable(week_start_date, created_at)
);

drop policy if exists "weekly_goals_delete_own_goals"
on public.weekly_goals;

create policy "weekly_goals_delete_own_goals"
on public.weekly_goals
for delete
to authenticated
using (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
  and public.is_weekly_goal_deletable(week_start_date, created_at)
);
