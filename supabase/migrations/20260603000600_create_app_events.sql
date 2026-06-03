create type public.app_event_type as enum (
  'user_signed_up',
  'user_logged_in',
  'goal_created',
  'activity_logged',
  'photo_uploaded',
  'dashboard_viewed',
  'recap_viewed',
  'email_sent',
  'email_failed'
);

create table public.app_events (
  id uuid primary key default gen_random_uuid(),
  event_type public.app_event_type not null,
  profile_id uuid references public.profiles (id) on delete set null,
  auth_user_id uuid references auth.users (id) on delete set null,
  group_id uuid references public.groups (id) on delete set null,
  week_start_date date,
  related_goal_id uuid references public.weekly_goals (id) on delete set null,
  related_activity_log_id uuid references public.activity_logs (id) on delete set null,
  email_type public.email_event_type,
  email_status public.email_event_status,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint app_events_email_status_matches_type check (
    (
      email_type is null
      and email_status is null
    )
    or (
      event_type in ('email_sent', 'email_failed')
      and email_type is not null
      and email_status is not null
    )
  )
);

create index app_events_type_occurred_idx on public.app_events (
  event_type,
  occurred_at desc
);
create index app_events_group_week_idx on public.app_events (
  group_id,
  week_start_date
);
create index app_events_profile_week_idx on public.app_events (
  profile_id,
  week_start_date
);

alter table public.app_events enable row level security;
