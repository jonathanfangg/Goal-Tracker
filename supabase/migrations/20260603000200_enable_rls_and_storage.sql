create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.id
  from public.profiles p
  where p.auth_user_id = auth.uid()
  limit 1
$$;

create or replace function public.is_own_profile(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select profile_id = public.current_profile_id()
$$;

create or replace function public.is_approved_group_member(target_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_memberships gm
    where gm.group_id = target_group_id
      and gm.user_id = public.current_profile_id()
      and gm.status = 'approved'
  )
$$;

create or replace function public.shares_approved_group_with_profile(target_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_memberships self_membership
    join public.group_memberships other_membership
      on other_membership.group_id = self_membership.group_id
    where self_membership.user_id = public.current_profile_id()
      and self_membership.status = 'approved'
      and other_membership.user_id = target_profile_id
      and other_membership.status = 'approved'
  )
$$;

create or replace function public.storage_folder_uuid(object_name text, folder_index integer)
returns uuid
language plpgsql
immutable
as $$
declare
  folder_value text;
begin
  folder_value := (storage.foldername(object_name))[folder_index];
  return folder_value::uuid;
exception
  when others then
    return null;
end;
$$;

create or replace function public.is_weekly_goal_unlocked(goal_week_start_date date)
returns boolean
language sql
stable
as $$
  select (now() at time zone 'America/New_York') <= (
    goal_week_start_date::timestamp + interval '23 hours 59 minutes'
  )
$$;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.weekly_goals enable row level security;
alter table public.activity_logs enable row level security;
alter table public.weekly_recaps enable row level security;
alter table public.email_events enable row level security;

create policy "profiles_select_visible_group_profiles"
on public.profiles
for select
to authenticated
using (
  public.is_own_profile(id)
  or public.shares_approved_group_with_profile(id)
);

create policy "profiles_insert_own_profile"
on public.profiles
for insert
to authenticated
with check (auth_user_id = auth.uid());

create policy "profiles_update_own_profile"
on public.profiles
for update
to authenticated
using (public.is_own_profile(id))
with check (public.is_own_profile(id));

create policy "groups_select_approved_members"
on public.groups
for select
to authenticated
using (public.is_approved_group_member(id));

create policy "group_memberships_select_own_or_group_members"
on public.group_memberships
for select
to authenticated
using (
  user_id = public.current_profile_id()
  or public.is_approved_group_member(group_id)
);

create policy "weekly_goals_select_approved_group_members"
on public.weekly_goals
for select
to authenticated
using (public.is_approved_group_member(group_id));

create policy "weekly_goals_insert_own_goals"
on public.weekly_goals
for insert
to authenticated
with check (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
);

create policy "weekly_goals_update_own_goals"
on public.weekly_goals
for update
to authenticated
using (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
  and public.is_weekly_goal_unlocked(week_start_date)
)
with check (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
  and public.is_weekly_goal_unlocked(week_start_date)
);

create policy "activity_logs_select_approved_group_members"
on public.activity_logs
for select
to authenticated
using (public.is_approved_group_member(group_id));

create policy "activity_logs_insert_own_goal_logs"
on public.activity_logs
for insert
to authenticated
with check (
  user_id = public.current_profile_id()
  and public.is_approved_group_member(group_id)
  and exists (
    select 1
    from public.weekly_goals wg
    where wg.id = weekly_goal_id
      and wg.group_id = activity_logs.group_id
      and wg.user_id = public.current_profile_id()
  )
);

create policy "activity_logs_delete_own_logs"
on public.activity_logs
for delete
to authenticated
using (user_id = public.current_profile_id());

create policy "weekly_recaps_select_approved_group_members"
on public.weekly_recaps
for select
to authenticated
using (public.is_approved_group_member(group_id));

create policy "email_events_select_own_events"
on public.email_events
for select
to authenticated
using (user_id = public.current_profile_id());

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'proof-photos',
  'proof-photos',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/heic', 'image/heif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "proof_photos_select_approved_group_members"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'proof-photos'
  and public.is_approved_group_member(public.storage_folder_uuid(name, 1))
);

create policy "proof_photos_insert_own_group_path"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'proof-photos'
  and public.is_approved_group_member(public.storage_folder_uuid(name, 1))
  and public.storage_folder_uuid(name, 2) = public.current_profile_id()
);

create policy "proof_photos_delete_own_group_path"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'proof-photos'
  and public.storage_folder_uuid(name, 2) = public.current_profile_id()
);
