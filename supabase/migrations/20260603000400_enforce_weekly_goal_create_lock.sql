drop policy if exists "weekly_goals_insert_own_goals"
on public.weekly_goals;

create policy "weekly_goals_insert_own_goals"
on public.weekly_goals
for insert
to authenticated
with check (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
  and public.is_weekly_goal_unlocked(week_start_date)
);
