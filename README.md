# Accountability App

A private, Strava-style weekly accountability app for a small group of friends.
Each member sets weekly goals, logs proof-photo-backed activity, and the group
can see everyone's progress at a glance. The app's job is to make follow-through
**visible** — it is not a public social network.

> Status: V1. Built for one fixed, manually-approved private group of 2–5 users.

## What it does

- **Auth** — email/password sign up, log in, log out (Supabase Auth). New users
  start unapproved until an admin approves them.
- **Fixed private group** — only approved members can see group data. No invite
  links, follows, or public profiles in V1.
- **Weekly goals** — title, category, metric (hours / count / miles / pages /
  custom unit), target amount, and week. Goals can be created through **Thursday
  11:59 PM ET** of their week; goals created before the week starts lock for
  edits at **Monday 12:00 AM ET** (midnight, the start of the week).
- **Proof-backed activity logging** — every log requires a photo, an amount, and
  a **start/end time** (duration is derived and shown, e.g. "8:53 PM · 3 hrs 45
  min"). Photos are stored privately and served via signed URLs.
- **Automatic progress & status** — progress percentage plus a status of Not
  Started / Behind / On Track / Ahead / Completed / Missed, using a
  pace-vs-elapsed-week calculation.
- **Group dashboard** — the home screen. Per member: their weekly goals with
  progress and status, last activity, and a recent-activity panel. Every activity
  is clickable to open its proof photo and details. (There is no separate Feed
  tab; proof-backed activity is browsed here.)
- **Weekly recap** — a read-only "report card" defaulting to last week, with a
  week picker to browse earlier weeks. Shows each member's completed/missed goals
  and totals.
- **Email notifications (Resend)** — weekly goal-setup reminder, midweek
  behind-pace reminder, and weekly group recap, deduplicated via `email_events`.
- **Instrumentation & metrics** — core events are recorded to `app_events`;
  private-beta metrics (activation, completion, retention, etc.) are derived from
  them.
- **Mobile-first UI.**

Weeks run **Monday through Sunday** in **America/New_York** (internally the week
is the half-open span from Monday 00:00 to the following Monday 00:00).

## Tech stack

- [Next.js](https://nextjs.org/) (App Router) + TypeScript
- Tailwind CSS
- [Supabase](https://supabase.com/) — Auth, Postgres (with Row Level Security),
  and Storage (private proof-photo bucket)
- [Resend](https://resend.com/) for transactional email (called via REST)
- [Vitest](https://vitest.dev/) (unit/component) + [Playwright](https://playwright.dev/) (E2E)
- Deployed on Vercel (cron-driven email jobs via `vercel.json`)

## Project structure

```
src/
  app/                 Next.js routes (App Router)
    (auth)/            login, sign-up
    (protected)/       dashboard, goals, log-activity, recap (auth-gated)
    api/jobs/email/    cron-triggered email job endpoint
  components/          presentational React components
  lib/                 pure business logic (goals, activity, email, format)
  server/              server-side data access + server actions
supabase/migrations/   database schema, RLS policies, helpers (source of truth)
tests/                 Vitest unit/component tests
e2e/                   Playwright end-to-end specs
docs/                  PRD and task plan (local, not committed)
```

Conventions: pure, testable logic lives in `src/lib`; database access and
server actions live in `src/server`; UI components stay mostly presentational.

## Getting started

### Prerequisites

- Node.js 20+
- A Supabase project
- (Optional) a Resend account for email

### 1. Install

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in the values:

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase anon key (browser/server, RLS-bound) |
| `SUPABASE_SERVICE_ROLE_KEY` | for jobs | Server-only key for email/metrics jobs (bypasses RLS — never expose to the client) |
| `RESEND_API_KEY` | for email | Resend API key |
| `EMAIL_FROM` | for email | Verified sender address |
| `ENABLE_EMAIL_NOTIFICATIONS` | no | `true`/`false` master switch for sending email |
| `APP_BASE_URL` | for email | Absolute base URL used in email links |
| `CRON_SECRET` | for jobs | Bearer token required to call the email job endpoint |

`.env.local` is gitignored — never commit real secrets.

### 3. Set up the database

Apply the migrations in `supabase/migrations/` to your Supabase project (via the
Supabase CLI `supabase db push`, or by running the SQL in the dashboard). They
create the schema, RLS policies, the private `proof-photos` bucket, and seed one
default group.

Approve a user into the default group (run as the service role, e.g. in the SQL
editor):

```sql
select * from public.approve_user_for_default_group('user@example.com');
```

### 4. Run

```bash
npm run dev
```

Open http://localhost:3000.

## Scripts

```bash
npm run dev         # start the dev server
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm test            # Vitest unit/component tests
npm run test:e2e    # Playwright E2E (requires browsers + a running app)
npm run build       # production build
npm run format      # Prettier check
```

Run `lint`, `typecheck`, `test`, and `build` before finishing any change.

## Email jobs

Email is sent by a single protected endpoint, dispatched by type:

```
GET /api/jobs/email?type=weekly_goal_setup_reminder
GET /api/jobs/email?type=midweek_behind_pace_reminder
GET /api/jobs/email?type=weekly_group_recap
```

Requests must include `Authorization: Bearer <CRON_SECRET>`. Sends are
deduplicated through the `email_events` table, so re-running a job never sends a
duplicate. `vercel.json` schedules the three jobs via Vercel Cron (Vercel
forwards the `CRON_SECRET` automatically); any other scheduler can call the same
endpoint. When `ENABLE_EMAIL_NOTIFICATIONS` is not `true`, jobs no-op safely.

## Security model

- All app data lives behind authentication; only **approved** group members can
  read group goals, activity, recaps, and proof photos — enforced by Postgres
  **Row Level Security**, not just the app layer.
- Proof photos are in a **private** Storage bucket and served only via
  short-lived **signed URLs**.
- The service-role key is used only by trusted server jobs and is never bundled
  into client code.

## Out of scope (V1)

No invite links, follows, public profiles/feeds, comments, DMs, nudges,
leaderboards, AI coaching, payments, native mobile, or push/SMS. Visibility is
intentionally limited to one trusted, manually-approved group.

## License

Private project — not licensed for redistribution.
