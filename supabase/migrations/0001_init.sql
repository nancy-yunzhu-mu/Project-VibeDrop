-- VibeDrop Phase 1 schema.
--
-- Visibility is enforced here, with row-level security, not only in the app.
-- A project's content is split into three tables, one per level:
--   projects          public teaser       anyone
--   project_details   members             signed-in, identity-checked users
--   project_private   on request          the team, or a viewer the builder approved
-- So a bug in the web app cannot leak a deeper level.

create extension if not exists citext;

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

create type user_role as enum ('builder', 'host', 'investor', 'admin');

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle citext unique not null check (handle ~ '^[a-z0-9-]{2,40}$'),
  display_name text not null,
  role user_role not null default 'builder',
  bio text,
  github_login text,
  linkedin_url text,
  x_handle text,
  -- Set by the VibeDrop team after checking GitHub + LinkedIn (badge: "Identity checked").
  identity_checked_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Events: hosts keep their own booking tool; VibeDrop runs and records the day.
-- ---------------------------------------------------------------------------

create table events (
  id uuid primary key default gen_random_uuid(),
  slug citext unique not null,
  title text not null,
  host_id uuid not null references profiles (id),
  starts_at timestamptz not null,
  location text,
  booking_url text,            -- e.g. the host's Luma page
  theme text,                  -- e.g. 'Physical AI'
  created_at timestamptz not null default now()
);

create table event_participants (
  event_id uuid references events (id) on delete cascade,
  profile_id uuid references profiles (id) on delete cascade,
  attended boolean,            -- null until the host marks it
  primary key (event_id, profile_id)
);

-- ---------------------------------------------------------------------------
-- Projects, one table per visibility level
-- ---------------------------------------------------------------------------

create type project_kind as enum ('software', 'hardware');

create table projects (
  id uuid primary key default gen_random_uuid(),
  slug citext unique not null,
  owner_id uuid not null references profiles (id),
  kind project_kind not null,
  title text not null,
  problem text not null,                 -- one line
  teaser_video_url text,                 -- short public clip
  build_time_days numeric,
  build_cost_gbp numeric,
  specs jsonb not null default '{}',     -- free-form specifications
  tools_used text[] not null default '{}',
  event_id uuid references events (id),  -- "built at"
  -- "Try it": software -> live demo URL; hardware -> pilot requests.
  try_url text,
  accepts_pilot_requests boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table project_members (
  project_id uuid references projects (id) on delete cascade,
  profile_id uuid references profiles (id) on delete cascade,
  role text,
  primary key (project_id, profile_id)
);

-- Members level: full demo and how it works.
create table project_details (
  project_id uuid primary key references projects (id) on delete cascade,
  demo_video_url text,         -- 60-90 seconds: problem, live demo, how it works
  write_up text,
  parts_list jsonb             -- bill of materials for hardware
);

-- On-request level: code, architecture, data.
create table project_private (
  project_id uuid primary key references projects (id) on delete cascade,
  repo_url text,
  architecture text,
  data_notes text
);

-- Dated versions, so the record shows progress over time.
create table project_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  label text not null,         -- e.g. 'v0.2' or a GitHub release tag
  notes text,
  demo_video_url text,
  released_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Access requests, view log, pilot requests
-- ---------------------------------------------------------------------------

create type request_status as enum ('pending', 'approved', 'declined');

create table access_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  requester_id uuid not null references profiles (id) on delete cascade,
  message text,
  status request_status not null default 'pending',
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (project_id, requester_id)
);

create type view_level as enum ('teaser', 'members', 'private');

create table project_views (
  id bigint generated always as identity primary key,
  project_id uuid not null references projects (id) on delete cascade,
  viewer_id uuid references profiles (id) on delete set null,  -- null = signed out
  level view_level not null,
  viewed_at timestamptz not null default now()
);

create table pilot_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  requester_id uuid references profiles (id) on delete set null,
  name text not null,
  email text not null,
  organisation text,
  message text not null,
  status request_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Funding rounds: founder lists, investor confirms. No amounts or percentages.
-- Only confirmed rounds are shown; nothing is ever labelled "unconfirmed".
-- ---------------------------------------------------------------------------

create table funding_rounds (
  id uuid primary key default gen_random_uuid(),
  founder_id uuid not null references profiles (id) on delete cascade,
  company_name text not null,
  round_name text not null,    -- e.g. 'Pre-seed'
  announced_on date,
  created_at timestamptz not null default now()
);

create table round_confirmations (
  round_id uuid references funding_rounds (id) on delete cascade,
  investor_id uuid references profiles (id) on delete cascade,
  confirmed_at timestamptz,    -- null = invited, not yet confirmed
  primary key (round_id, investor_id)
);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so policies can call them without recursion)
-- ---------------------------------------------------------------------------

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create function is_identity_checked() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and identity_checked_at is not null);
$$;

create function is_project_team(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from projects where id = p and owner_id = auth.uid())
      or exists (select 1 from project_members where project_id = p and profile_id = auth.uid());
$$;

create function has_private_access(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from access_requests
    where project_id = p and requester_id = auth.uid() and status = 'approved'
  );
$$;

create function is_published(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select published from projects where id = p), false);
$$;

create function is_round_founder(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from funding_rounds where id = r and founder_id = auth.uid());
$$;

create function is_round_confirmed(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from round_confirmations where round_id = r and confirmed_at is not null);
$$;

create function is_round_investor(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from round_confirmations where round_id = r and investor_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table profiles enable row level security;
alter table events enable row level security;
alter table event_participants enable row level security;
alter table projects enable row level security;
alter table project_members enable row level security;
alter table project_details enable row level security;
alter table project_private enable row level security;
alter table project_versions enable row level security;
alter table access_requests enable row level security;
alter table project_views enable row level security;
alter table pilot_requests enable row level security;
alter table funding_rounds enable row level security;
alter table round_confirmations enable row level security;

-- Profiles: public; you edit your own, but not your role or identity check.
create policy profiles_read on profiles for select using (true);
create policy profiles_insert on profiles for insert with check (id = auth.uid() and role in ('builder', 'host', 'investor') and identity_checked_at is null);
create policy profiles_update on profiles for update using (id = auth.uid() or is_admin());
-- Column guard: only admins change role or identity_checked_at.
create function guard_profile_columns() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() and (new.role is distinct from old.role or new.identity_checked_at is distinct from old.identity_checked_at) then
    raise exception 'only admins can change role or identity check';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on profiles for each row execute function guard_profile_columns();

-- Events: public; hosts manage their own.
create policy events_read on events for select using (true);
create policy events_write on events for all using (host_id = auth.uid() or is_admin()) with check (host_id = auth.uid() or is_admin());
create policy participants_read on event_participants for select using (true);
create policy participants_write on event_participants for all
  using (exists (select 1 from events e where e.id = event_id and (e.host_id = auth.uid() or is_admin())))
  with check (exists (select 1 from events e where e.id = event_id and (e.host_id = auth.uid() or is_admin())));

-- Level 1, teaser: published projects are public; the team sees drafts.
create policy projects_read on projects for select using (published or owner_id = auth.uid() or is_project_team(id) or is_admin());
create policy projects_insert on projects for insert with check (owner_id = auth.uid());
create policy projects_update on projects for update using (owner_id = auth.uid() or is_admin());
create policy projects_delete on projects for delete using (owner_id = auth.uid());

create policy members_read on project_members for select using (true);
create policy members_write on project_members for all
  using (exists (select 1 from projects p where p.id = project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = project_id and p.owner_id = auth.uid()));

create policy versions_read on project_versions for select using (is_published(project_id) or is_project_team(project_id));
create policy versions_write on project_versions for all using (is_project_team(project_id)) with check (is_project_team(project_id));

-- Level 2, members: identity-checked users, on published projects.
create policy details_read on project_details for select
  using (is_project_team(project_id) or is_admin() or (is_identity_checked() and is_published(project_id)));
create policy details_write on project_details for all using (is_project_team(project_id)) with check (is_project_team(project_id));

-- Level 3, on request: only the team, or a requester the builder approved.
create policy private_read on project_private for select
  using (is_project_team(project_id) or has_private_access(project_id));
create policy private_write on project_private for all using (is_project_team(project_id)) with check (is_project_team(project_id));

-- Access requests: requester and team see them; only the team decides.
create policy access_read on access_requests for select using (requester_id = auth.uid() or is_project_team(project_id));
create policy access_insert on access_requests for insert with check (requester_id = auth.uid() and is_identity_checked() and status = 'pending');
create policy access_decide on access_requests for update using (is_project_team(project_id));

-- View log: anyone may record a view of themselves; only the team reads it.
create policy views_insert on project_views for insert with check (viewer_id is null or viewer_id = auth.uid());
create policy views_read on project_views for select using (is_project_team(project_id) or is_admin());

-- Pilot requests: anyone can ask (hardware "Try it"); the team reads and decides.
create policy pilots_insert on pilot_requests for insert
  with check (status = 'pending' and (requester_id is null or requester_id = auth.uid())
              and exists (select 1 from projects p where p.id = project_id and p.published and p.accepts_pilot_requests));
create policy pilots_read on pilot_requests for select using (is_project_team(project_id) or requester_id = auth.uid());
create policy pilots_decide on pilot_requests for update using (is_project_team(project_id));

-- Funding: rounds are public only once confirmed by at least one investor.
create policy rounds_read on funding_rounds for select using (
  founder_id = auth.uid() or is_admin() or is_round_confirmed(id) or is_round_investor(id)
);
create policy rounds_write on funding_rounds for all using (founder_id = auth.uid()) with check (founder_id = auth.uid());

create policy confirmations_read on round_confirmations for select using (
  confirmed_at is not null or investor_id = auth.uid() or is_round_founder(round_id)
);
-- The founder names the investor; only that investor can confirm.
create policy confirmations_invite on round_confirmations for insert with check (
  confirmed_at is null and is_round_founder(round_id)
);
create policy confirmations_confirm on round_confirmations for update using (investor_id = auth.uid()) with check (investor_id = auth.uid());
