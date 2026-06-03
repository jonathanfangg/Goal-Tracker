# Private Beta Readiness

This runbook covers the final checks before using the app with a 2-5 person
private beta group.

## Automated Checks

Run these before opening a pull request or deploying:

```bash
npm run format
npm run lint
npm run typecheck
npm test --if-present
npm run build
```

Run unauthenticated route and auth-page smoke tests:

```bash
npm run test:e2e -- --project=desktop e2e/public-and-auth.spec.ts
```

Run the full private beta browser flow against a deployed app with an approved
test account:

```bash
E2E_BASE_URL=https://your-vercel-domain.vercel.app \
E2E_EMAIL=approved-user@example.com \
E2E_PASSWORD='password' \
npm run test:e2e -- --project=desktop e2e/private-beta-flow.spec.ts
```

The full flow creates a current-week goal, uploads proof, verifies dashboard,
feed, and recap visibility, deletes the test goal, and logs out. It only runs
when goal creation is currently allowed, Monday through Thursday Eastern time.

## Vercel Environment

Set these variables in Vercel for Production and Preview deployments:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RESEND_API_KEY
EMAIL_FROM
ENABLE_EMAIL_NOTIFICATIONS
APP_BASE_URL
CRON_SECRET
```

For private beta with email disabled:

```text
ENABLE_EMAIL_NOTIFICATIONS=false
EMAIL_FROM=Accountability App <onboarding@resend.dev>
RESEND_API_KEY=
```

Redeploy after changing environment variables.

## Supabase Setup

Run every migration in `supabase/migrations` in order, including the Phase 9 and
goal-lock migrations:

```text
20260603000600_create_app_events.sql
20260603000700_update_weekly_goal_lock_rules.sql
```

After applying migrations, reload PostgREST schema cache:

```sql
notify pgrst, 'reload schema';
```

Backfill missing profiles if a user signed up before the schema or profile flow
was ready:

```sql
insert into public.profiles (auth_user_id, display_name, email)
select
  u.id,
  coalesce(
    nullif(u.raw_user_meta_data->>'display_name', ''),
    split_part(u.email, '@', 1),
    'Account member'
  ),
  u.email
from auth.users u
where not exists (
  select 1
  from public.profiles p
  where p.auth_user_id = u.id
);
```

Approve each beta user after signup:

```sql
insert into public.group_memberships (group_id, user_id, role, status)
select
  '00000000-0000-4000-8000-000000000001',
  p.id,
  'member',
  'approved'
from public.profiles p
where p.email = 'USER_EMAIL_HERE'
on conflict (group_id, user_id) do update
set status = 'approved';
```

## Manual QA

Check these on desktop and mobile before inviting the group:

- Login and logout work.
- Unapproved users see pending access and no group data.
- Approved users can create weekly goals through Thursday.
- Pre-week goals lock on Monday and cannot be edited or deleted after lock.
- Monday-through-Thursday goals are locked for edits but can be deleted during
  the goal week.
- Activity logging requires a proof photo.
- Proof photos are visible to approved group members and not publicly exposed.
- Dashboard progress updates after an activity log.
- Feed shows the new activity and thumbnail.
- Recap page loads and shows completed/missed goals.
- Forms have labels, visible focus states, readable contrast, and specific
  error messages.
- Dashboard, goals, log activity, feed, and recap do not horizontally scroll on
  mobile.

## Beta Operations

For the first beta week:

1. Add 2-5 approved users.
2. Ask everyone to create weekly goals before or during the allowed creation
   window.
3. Ask everyone to log proof-backed activity at least three times.
4. Review dashboard, feed, and recap together at the end of the week.
5. Log friction points in issues before adding new features.
