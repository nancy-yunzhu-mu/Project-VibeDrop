# VibeDrop

A verified record of what builders make, starting with physical AI in London.

The home page is a **full-screen vertical video feed**: one video per screen, scroll or swipe to the next, with
the builder, caption and project card over the video and Like, Share and Project buttons down the side. Builders
post 30-second to 3-minute videos, and every post links to its project page. Every project gets a lasting page: a short demo, build time, cost and specifications, a version history,
and a **Try it** button (a live demo for software, a free pilot request for hardware). Builders choose who
sees each layer and share the page on X. Event hosts keep their own booking tool and use VibeDrop to run
and record the build day.

Product thesis and Phase 1 spec: see the project's spec doc.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

With no environment variables the site runs in **demo mode** with sample content, for example
`/` (the feed), `/p/parcel-sorting-arm`, `/b/ada-robotics` and `/e/physical-ai-build-day-1`.

To use real data, create a Supabase project, then:

1. Run the files in `supabase/migrations/` in order in the Supabase SQL editor (or `supabase db push`).
   `0002_posts.sql` also creates the public `videos` storage bucket (MP4, WebM or MOV, up to 200 MB);
   `0003_likes.sql` adds likes.
2. Turn on the GitHub provider under Authentication → Providers, with `<site>/auth/callback` as a redirect URL.
3. Copy `.env.example` to `.env.local` and fill in the Supabase URL and anon key.

## How visibility works

| Level | Who sees it | Where it lives |
| --- | --- | --- |
| Teaser | Anyone, once published | `projects` |
| Members | Signed-in, identity-checked users | `project_details` |
| On request | The team, and people the builder approved | `project_private` |

Each level is a separate table guarded by Postgres row-level security, so a bug in the app can't leak a
deeper level. `src/lib/visibility.ts` mirrors the rules for the UI and strips hidden levels before rendering.

Funding rounds: a founder lists a round (no amounts or percentages) and names the investors; a round
becomes public only once a named investor confirms it. Nothing is ever shown as "unconfirmed".

## Video posts

Videos must run 30 seconds to 3 minutes. The browser reads the length before uploading, the server action
checks it again, and the database rejects anything outside that range. Only people on a project's team can post
about it, and each user uploads only into their own folder of the `videos` bucket.

## Checks

```bash
npm run lint
npm run typecheck
npm test           # visibility rules (Vitest)
npm run build
```

CI also applies the migration to Postgres 16 and runs `supabase/tests/rls_check.sql`, which checks what
each kind of user can read.

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth) · Vercel.
