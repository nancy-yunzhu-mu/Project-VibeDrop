-- Likes on feed posts. One like per person per post.

create table post_likes (
  post_id uuid references posts (id) on delete cascade,
  profile_id uuid references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

alter table post_likes enable row level security;

create policy likes_read on post_likes for select using (true);
create policy likes_insert on post_likes for insert with check (profile_id = auth.uid());
create policy likes_delete on post_likes for delete using (profile_id = auth.uid());
