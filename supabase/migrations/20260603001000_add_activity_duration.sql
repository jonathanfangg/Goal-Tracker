-- Adds an end time to activity logs so a logged activity can capture a time
-- span. activity_timestamp is treated as the start time; duration is derived
-- from (ended_at - activity_timestamp). Existing rows are backfilled to a
-- zero-length span so no data is lost.

alter table public.activity_logs
  add column ended_at timestamptz;

update public.activity_logs
set ended_at = activity_timestamp
where ended_at is null;

alter table public.activity_logs
  alter column ended_at set default now(),
  alter column ended_at set not null;

alter table public.activity_logs
  add constraint activity_logs_ended_at_after_start
  check (ended_at >= activity_timestamp);
