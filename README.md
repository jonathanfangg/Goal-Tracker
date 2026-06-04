# Accountability App

A small web app for keeping a group of friends honest about their weekly goals.
Think Strava, except instead of just runs it covers whatever you're trying to
stay consistent with: reading, lifting, LeetCode, running, that sort of thing.
Everyone sets goals for the week, logs what they actually did with a photo to
prove it, and the rest of the group can see how it's going.

It's meant to stay small. There's one private group, members get approved by
hand, and nobody outside the group can see anything. No followers, no public
profiles, none of that.

## What you can do

**Sign up and get approved.** Anyone can create an account, but a new account
can't see group data until an admin approves it.

**Set weekly goals.** A goal has a title, a category, a way to measure it (hours,
a plain count, miles, pages, or your own unit), a target, and the week it belongs
to. You can add goals for a given week up until Thursday at 11:59 PM Eastern. If
you set a goal before its week starts, you can keep editing it until the week
begins (midnight on Monday), and after that it locks.

**Log activity toward a goal.** A photo is required every time, which is really
the whole point. You also enter how much you did and the start and end time, so
the app can show both when it happened and how long it took, like "8:53 PM, 3 hrs
45 min". Photos sit in a private storage bucket and are only ever handed out
through short-lived signed links. You can delete your own logs, but you can't
edit them after the fact.

**See where everyone stands.** The dashboard is the home screen and the main
thing you'll look at. For each person it lists their goals for the week with a
progress bar and a status (Not Started, Behind, On Track, Ahead, Completed, or
Missed), along with a running list of recent activity. Tap any activity to open
its photo and details. There's no separate feed page; this is where the proof
lives.

**Look back with the recap.** The recap opens on last week by default and reads
like a report card: who finished what, who came up short, and the totals for
each person. There's a date picker if you want to go further back.

**Get a few emails.** Three of them, on a schedule, through Resend: a reminder to
set goals at the start of the week, a mid-week nudge if you're falling behind,
and the recap once the week wraps up. The app keeps track of what it has already
sent so the same email never goes out twice.

Weeks run Monday through Sunday, in Eastern time.

## Built with

Next.js (App Router) and TypeScript, with Tailwind for styling. Supabase handles
auth, the Postgres database, and file storage, and Row Level Security does most
of the work deciding who can see what. Email goes out through Resend. Tests are
split between Vitest for unit and component coverage and Playwright for the
end-to-end flows. It deploys on Vercel, which also runs the scheduled email jobs.

## How the code is laid out

```
src/
  app/            routes (Next App Router): auth pages, the protected app, the email job endpoint
  components/     React components, kept mostly presentational
  lib/            the pure logic: goal rules, progress math, durations, email templates
  server/         anything that talks to the database, plus the server actions
supabase/migrations/   schema, RLS policies, and helpers (the source of truth for the DB)
tests/            Vitest specs
e2e/              Playwright specs
```

The rough rule of thumb: logic you can test without a database goes in `lib`,
database access goes in `server`, and components stay dumb.

## Running it locally

You'll need Node 20 or newer and a Supabase project. A Resend account is only
necessary if you actually want to send email.

Install dependencies:

```bash
npm install
```

Copy `.env.example` to `.env.local` and fill it in:

| Variable | Needed for | What it is |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | everything | your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | everything | the Supabase anon key (used in the browser and on the server, bound by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | the jobs | a server-only key for the email and metrics jobs; it bypasses RLS, so never ship it to the browser |
| `RESEND_API_KEY` | email | your Resend API key |
| `EMAIL_FROM` | email | a verified sender address |
| `ENABLE_EMAIL_NOTIFICATIONS` | optional | set to `true` to actually send mail; anything else makes the jobs no-op |
| `APP_BASE_URL` | email | the base URL used to build links in emails |
| `CRON_SECRET` | the jobs | the bearer token the email endpoint checks before doing anything |

`.env.local` is gitignored, so real secrets stay out of the repo.

Next, set up the database by running everything in `supabase/migrations/`
against your project, either with the Supabase CLI (`supabase db push`) or by
pasting the SQL into the dashboard. That creates the tables, the security
policies, the private photo bucket, and one starter group.

To let someone into that group, run this as the service role (the SQL editor
works):

```sql
select * from public.approve_user_for_default_group('them@example.com');
```

Then start the dev server:

```bash
npm run dev
```

and open http://localhost:3000.

## Scripts

```bash
npm run dev         # start the dev server
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm test            # Vitest unit and component tests
npm run test:e2e    # Playwright end-to-end tests (needs browsers and a running app)
npm run build       # production build
npm run format      # Prettier check
```

Run lint, typecheck, test, and build before you call a change done.

## The email jobs

All three emails are sent by one endpoint, chosen with a `type` query param:

```
GET /api/jobs/email?type=weekly_goal_setup_reminder
GET /api/jobs/email?type=midweek_behind_pace_reminder
GET /api/jobs/email?type=weekly_group_recap
```

Every request has to carry `Authorization: Bearer <CRON_SECRET>` or it gets
turned away. Sends are recorded in an `email_events` table and checked against it
first, so re-running a job won't double up. `vercel.json` wires the three jobs to
Vercel Cron, which forwards the secret for you, but any scheduler that can hit a
URL will do. If `ENABLE_EMAIL_NOTIFICATIONS` isn't `true`, the jobs run and
quietly send nothing.

## Keeping data private

Everything sits behind a login. Beyond that, only approved members of the group
can read its goals, activity, recaps, and photos, and that's enforced in Postgres
with Row Level Security rather than trusting the app code. Proof photos live in a
private bucket and are only reachable through signed URLs that expire. The
service-role key is used by the background jobs and nowhere near the client.

## What it doesn't do

On purpose, V1 leaves out invite links, followers, public profiles or feeds,
comments, DMs, nudges, leaderboards, AI, payments, a native app, and push or SMS.
The whole idea is one trusted group you join by being added, not a network you
grow.

## License

Private project, not licensed for reuse.
