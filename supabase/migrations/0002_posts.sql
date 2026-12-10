-- Video posts: a LinkedIn-style feed where every post links to a project page.
-- Videos run 30 seconds to 3 minutes and live in the "videos" storage bucket.

create table posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  video_path text not null,                -- path in the "videos" bucket, or a full URL
  poster_path text,                        -- optional still image
  caption text not null check (char_length(caption) between 1 and 1000),
  duration_seconds numeric not null check (duration_seconds between 30 and 180),
  created_at timestamptz not null default now()
);

create index posts_feed on posts (created_at desc);
create index posts_project on posts (project_id, created_at desc);

alter table posts enable row level security;

-- Anyone can see posts about published projects; the team also sees posts on drafts.
create policy posts_read on posts for select using (is_published(project_id) or is_project_team(project_id));
-- Only someone on the project's team can post about it, as themselves.
create policy posts_insert on posts for insert with check (author_id = auth.uid() and is_project_team(project_id));
create policy posts_update on posts for update using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy posts_delete on posts for delete using (author_id = auth.uid() or is_admin());

-- Storage: public bucket for feed videos; each user writes only under their own folder (<user id>/...).
-- Skipped on plain Postgres (CI), where the storage schema does not exist.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('videos', 'videos', true, 209715200, array['video/mp4', 'video/webm', 'video/quicktime'])
    on conflict (id) do nothing;
    execute $p$create policy videos_upload on storage.objects for insert to authenticated
      with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
    execute $p$create policy videos_delete on storage.objects for delete to authenticated
      using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  end if;
end $$;
