-- Row-level security checks: run after auth_stub.sql and the migrations.
grant usage on schema public, auth to authenticated;
grant all on all tables in schema public to authenticated;
grant execute on all functions in schema auth to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003'),('00000000-0000-0000-0000-000000000004');
insert into profiles (id, handle, display_name, role, identity_checked_at) values
 ('00000000-0000-0000-0000-000000000001','owner','Owner','builder',now()),
 ('00000000-0000-0000-0000-000000000002','checked','Checked','investor',now()),
 ('00000000-0000-0000-0000-000000000003','fresh','Fresh','builder',null),
 ('00000000-0000-0000-0000-000000000004','approved','Approved','investor',now());
insert into projects (id, slug, owner_id, kind, title, problem, published) values
 ('10000000-0000-0000-0000-000000000001','arm','00000000-0000-0000-0000-000000000001','hardware','Arm','x',true);
insert into project_details values ('10000000-0000-0000-0000-000000000001','v','w',null);
insert into project_private values ('10000000-0000-0000-0000-000000000001','repo','arch',null);
insert into access_requests (project_id, requester_id, status) values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000004','approved');
insert into funding_rounds (id, founder_id, company_name, round_name) values ('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','Co','Pre-seed');
insert into round_confirmations values ('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002',null);

set role authenticated;

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.expect(label text, got bigint, want bigint) returns void language plpgsql as $$
begin
  if got <> want then raise exception 'FAIL %: got %, want %', label, got, want; end if;
  raise notice 'ok  %', label;
end $$;

-- Not identity-checked: teaser only.
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
select pg_temp.expect('fresh sees teaser', (select count(*) from projects), 1);
select pg_temp.expect('fresh cannot see members level', (select count(*) from project_details), 0);
select pg_temp.expect('fresh cannot see private level', (select count(*) from project_private), 0);
select pg_temp.expect('unconfirmed round is hidden', (select count(*) from funding_rounds), 0);

-- Identity-checked: members level, not private.
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
select pg_temp.expect('checked sees members level', (select count(*) from project_details), 1);
select pg_temp.expect('checked cannot see private level', (select count(*) from project_private), 0);

-- Approved by the builder: private level.
select pg_temp.as_user('00000000-0000-0000-0000-000000000004');
select pg_temp.expect('approved sees private level', (select count(*) from project_private), 1);

-- The named investor confirms; the round becomes public.
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
update round_confirmations set confirmed_at = now();
select pg_temp.as_user('00000000-0000-0000-0000-000000000003');
select pg_temp.expect('confirmed round is public', (select count(*) from funding_rounds), 1);

-- Nobody can mark themselves identity-checked.
do $$
begin
  update profiles set identity_checked_at = now() where id = auth.uid();
  raise exception 'FAIL self-verification was allowed';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok  self-verification blocked';
end $$;

-- Posts: 30 s to 3 min only; only the project team can post.
reset role;
grant all on posts to authenticated;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
insert into posts (author_id, project_id, video_path, caption, duration_seconds)
  values (auth.uid(), '10000000-0000-0000-0000-000000000001', 'u/a.mp4', 'First test run', 75);
select pg_temp.expect('team member can post', (select count(*) from posts), 1);
do $$
begin
  insert into posts (author_id, project_id, video_path, caption, duration_seconds)
    values (auth.uid(), '10000000-0000-0000-0000-000000000001', 'u/b.mp4', 'Too long', 240);
  raise exception 'FAIL a 4-minute video was accepted';
exception when check_violation then raise notice 'ok  over 3 minutes rejected';
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
do $$
begin
  insert into posts (author_id, project_id, video_path, caption, duration_seconds)
    values (auth.uid(), '10000000-0000-0000-0000-000000000001', 'u/c.mp4', 'Not mine', 60);
  raise exception 'FAIL an outsider posted on someone else''s project';
exception when insufficient_privilege then raise notice 'ok  outsider cannot post';
end $$;
select pg_temp.expect('anyone sees posts on published projects', (select count(*) from posts), 1);

-- Likes: you can like as yourself only.
reset role;
grant all on post_likes to authenticated;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-000000000002');
insert into post_likes (post_id, profile_id) select id, auth.uid() from posts limit 1;
select pg_temp.expect('a member can like a post', (select count(*) from post_likes), 1);
do $$
begin
  insert into post_likes (post_id, profile_id) select id, '00000000-0000-0000-0000-000000000003' from posts limit 1;
  raise exception 'FAIL liked on someone else''s behalf';
exception when insufficient_privilege then raise notice 'ok  cannot like for someone else';
end $$;
