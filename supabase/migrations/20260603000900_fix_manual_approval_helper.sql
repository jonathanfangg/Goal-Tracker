drop function if exists public.approve_user_for_default_group(text);

create or replace function public.approve_user_for_default_group(user_email text)
returns table (
  approved_email text,
  approved_profile_id uuid,
  approved_group_id uuid,
  membership_status public.group_membership_status
)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  normalized_email text := lower(trim(user_email));
  target_user auth.users%rowtype;
  target_profile_id uuid;
  target_group_id constant uuid := '00000000-0000-4000-8000-000000000001';
begin
  if normalized_email = '' then
    raise exception 'User email is required.';
  end if;

  select *
  into target_user
  from auth.users
  where lower(email) = normalized_email
  limit 1;

  if target_user.id is null then
    raise exception 'No Supabase auth user found for email %.', normalized_email;
  end if;

  insert into public.profiles (auth_user_id, display_name, email)
  values (
    target_user.id,
    coalesce(
      nullif(target_user.raw_user_meta_data->>'display_name', ''),
      split_part(target_user.email, '@', 1),
      'Account member'
    ),
    target_user.email
  )
  on conflict (auth_user_id) do update
  set
    display_name = excluded.display_name,
    email = excluded.email
  returning id into target_profile_id;

  insert into public.group_memberships (group_id, user_id, role, status)
  values (
    target_group_id,
    target_profile_id,
    'member',
    'approved'
  )
  on conflict on constraint group_memberships_group_id_user_id_key do update
  set status = 'approved'
  returning
    group_memberships.user_id,
    group_memberships.group_id,
    group_memberships.status
  into approved_profile_id, approved_group_id, membership_status;

  approved_email := target_user.email;

  return next;
end;
$$;

revoke all on function public.approve_user_for_default_group(text)
from public;

grant execute on function public.approve_user_for_default_group(text)
to service_role;
