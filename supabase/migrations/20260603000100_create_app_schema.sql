create extension if not exists pgcrypto;

create type public.group_member_role as enum ('admin', 'member');
create type public.group_membership_status as enum ('approved', 'inactive');
create type public.goal_metric_type as enum (
  'hours',
  'count',
  'miles',
  'pages',
  'custom'
);
create type public.email_event_type as enum (
  'weekly_goal_setup_reminder',
  'midweek_behind_pace_reminder',
  'weekly_group_recap'
);
create type public.email_event_status as enum ('sent', 'failed');

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  display_name text not null,
  email text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_not_blank check (length(trim(display_name)) > 0),
  constraint profiles_email_not_blank check (length(trim(email)) > 0)
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint groups_name_not_blank check (length(trim(name)) > 0)
);

create table public.group_memberships (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.group_member_role not null default 'member',
  status public.group_membership_status not null default 'inactive',
  created_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create table public.weekly_goals (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  category text not null,
  metric_type public.goal_metric_type not null,
  metric_unit text,
  target_amount numeric(12, 2) not null,
  week_start_date date not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_goals_title_not_blank check (length(trim(title)) > 0),
  constraint weekly_goals_category_not_blank check (length(trim(category)) > 0),
  constraint weekly_goals_target_amount_positive check (target_amount > 0),
  constraint weekly_goals_custom_unit_required check (
    metric_type <> 'custom'
    or length(trim(coalesce(metric_unit, ''))) > 0
  )
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  weekly_goal_id uuid not null references public.weekly_goals (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount numeric(12, 2) not null,
  activity_timestamp timestamptz not null default now(),
  note text,
  proof_photo_path text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activity_logs_amount_positive check (amount > 0),
  constraint activity_logs_proof_photo_path_not_blank check (
    length(trim(proof_photo_path)) > 0
  )
);

create table public.weekly_recaps (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  week_start_date date not null,
  generated_at timestamptz not null default now(),
  email_sent_at timestamptz,
  unique (group_id, week_start_date)
);

create table public.email_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  email_type public.email_event_type not null,
  week_start_date date not null,
  sent_at timestamptz not null default now(),
  status public.email_event_status not null,
  provider_message_id text,
  unique (user_id, group_id, email_type, week_start_date)
);

create index profiles_auth_user_id_idx on public.profiles (auth_user_id);
create index group_memberships_user_id_idx on public.group_memberships (user_id);
create index group_memberships_group_status_idx on public.group_memberships (
  group_id,
  status
);
create index weekly_goals_group_week_idx on public.weekly_goals (
  group_id,
  week_start_date
);
create index weekly_goals_user_week_idx on public.weekly_goals (
  user_id,
  week_start_date
);
create index activity_logs_goal_idx on public.activity_logs (weekly_goal_id);
create index activity_logs_group_timestamp_idx on public.activity_logs (
  group_id,
  activity_timestamp desc
);
create index email_events_group_week_idx on public.email_events (
  group_id,
  week_start_date
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger groups_set_updated_at
before update on public.groups
for each row execute function public.set_updated_at();

create trigger weekly_goals_set_updated_at
before update on public.weekly_goals
for each row execute function public.set_updated_at();

create trigger activity_logs_set_updated_at
before update on public.activity_logs
for each row execute function public.set_updated_at();
