-- shawarma.in CMS: roles, content (draft + published), publish history, media storage.
-- Run once in the Supabase SQL editor (or `supabase db push`). Safe to re-run.

-- ───────────────────────── Roles ─────────────────────────
-- admin  : edit, publish, delete media, manage team
-- editor : edit drafts and upload images (cannot publish, delete media or manage team)
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.cms_role()
returns text
language sql stable security definer
set search_path = ''
as $$
  select role from public.admin_users where user_id = (select auth.uid());
$$;

create or replace function public.is_cms_member()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;

create or replace function public.is_cms_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()) and role = 'admin');
$$;

revoke all on function public.cms_role(), public.is_cms_member(), public.is_cms_admin() from public, anon;
grant execute on function public.cms_role(), public.is_cms_member(), public.is_cms_admin() to authenticated;

revoke all on public.admin_users from anon, authenticated;
grant select, update, delete on public.admin_users to authenticated;

drop policy if exists "members see themselves, admins see all" on public.admin_users;
create policy "members see themselves, admins see all" on public.admin_users
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_cms_admin()));

drop policy if exists "admins change roles" on public.admin_users;
create policy "admins change roles" on public.admin_users
  for update to authenticated
  using ((select public.is_cms_admin()))
  with check ((select public.is_cms_admin()));

drop policy if exists "admins remove members" on public.admin_users;
create policy "admins remove members" on public.admin_users
  for delete to authenticated
  using ((select public.is_cms_admin()));

-- Never leave the CMS without an admin.
create or replace function public.cms_keep_one_admin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admin_users where role = 'admin') then
    raise exception 'At least one admin is required' using errcode = 'P0001';
  end if;
  return null;
end;
$$;
drop trigger if exists cms_keep_one_admin on public.admin_users;
create constraint trigger cms_keep_one_admin
  after update or delete on public.admin_users
  for each row execute function public.cms_keep_one_admin();

-- Admins add an existing Supabase Auth user (Authentication → Users → Add user) by email.
create or replace function public.cms_add_member(p_email text, p_role text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.is_cms_admin() then
    raise exception 'Only admins can manage the team' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'editor') then
    raise exception 'Invalid role' using errcode = '22023';
  end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then
    raise exception 'No login exists for that email. Create the user in Supabase → Authentication → Users first.' using errcode = 'P0002';
  end if;
  insert into public.admin_users (user_id, role) values (v_id, p_role)
  on conflict (user_id) do update set role = excluded.role;
end;
$$;

create or replace function public.cms_list_members()
returns table (user_id uuid, email text, role text, created_at timestamptz)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.is_cms_admin() then
    raise exception 'Only admins can manage the team' using errcode = '42501';
  end if;
  return query
    select a.user_id, u.email::text, a.role, a.created_at
    from public.admin_users a join auth.users u on u.id = a.user_id
    order by a.created_at;
end;
$$;

revoke all on function public.cms_add_member(text, text), public.cms_list_members() from public, anon;
grant execute on function public.cms_add_member(text, text), public.cms_list_members() to authenticated;

-- ───────────────────────── Content ─────────────────────────
-- One JSON document per section. The website reads only `published`; the admin edits `draft`.
create table if not exists public.site_content (
  key              text primary key check (key in ('settings', 'home', 'offers', 'menu', 'gallery')),
  draft            jsonb not null default '{}'::jsonb,
  published        jsonb,
  draft_updated_at timestamptz not null default now(),
  draft_updated_by uuid references auth.users (id) on delete set null,
  published_at     timestamptz,
  published_by     uuid references auth.users (id) on delete set null
);
alter table public.site_content enable row level security;

create table if not exists public.site_content_history (
  id           bigint generated always as identity primary key,
  key          text not null,
  content      jsonb not null,
  published_at timestamptz,
  published_by uuid,
  replaced_at  timestamptz not null default now()
);
alter table public.site_content_history enable row level security;

-- Visitors (anon) may read only the published columns.
revoke all on public.site_content from anon, authenticated;
grant select (key, published, published_at) on public.site_content to anon;
grant select on public.site_content to authenticated;
grant insert (key, draft) on public.site_content to authenticated;
grant update (draft) on public.site_content to authenticated;

drop policy if exists "anyone reads published content" on public.site_content;
create policy "anyone reads published content" on public.site_content
  for select to anon
  using (published is not null);

drop policy if exists "members read content" on public.site_content;
create policy "members read content" on public.site_content
  for select to authenticated
  using ((select public.is_cms_member()));

drop policy if exists "members create drafts" on public.site_content;
create policy "members create drafts" on public.site_content
  for insert to authenticated
  with check ((select public.is_cms_member()));

drop policy if exists "members edit drafts" on public.site_content;
create policy "members edit drafts" on public.site_content
  for update to authenticated
  using ((select public.is_cms_member()))
  with check ((select public.is_cms_member()));

revoke all on public.site_content_history from anon, authenticated;
grant select on public.site_content_history to authenticated;
drop policy if exists "admins read history" on public.site_content_history;
create policy "admins read history" on public.site_content_history
  for select to authenticated
  using ((select public.is_cms_admin()));

-- Stamp who/when on every draft write (clients cannot forge these).
create or replace function public.cms_stamp_draft()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.draft is distinct from old.draft then
    new.draft_updated_at := now();
    new.draft_updated_by := auth.uid();
  end if;
  return new;
end;
$$;
drop trigger if exists cms_stamp_draft on public.site_content;
create trigger cms_stamp_draft
  before insert or update on public.site_content
  for each row execute function public.cms_stamp_draft();

-- Publish: copy draft → published for the given sections (all when null). Admins only.
create or replace function public.publish_site_content(p_keys text[] default null)
returns setof text
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.is_cms_admin() then
    raise exception 'Only admins can publish' using errcode = '42501';
  end if;

  insert into public.site_content_history (key, content, published_at, published_by)
    select c.key, c.published, c.published_at, c.published_by
    from public.site_content c
    where c.published is not null
      and (p_keys is null or c.key = any (p_keys))
      and c.published is distinct from c.draft;

  return query
    update public.site_content c
       set published = c.draft, published_at = now(), published_by = auth.uid()
     where (p_keys is null or c.key = any (p_keys))
       and c.published is distinct from c.draft
    returning c.key;
end;
$$;
revoke all on function public.publish_site_content(text[]) from public, anon;
grant execute on function public.publish_site_content(text[]) to authenticated;

-- ───────────────────────── Media (Storage) ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public bucket: visitors load images by URL. Listing and writes need a CMS role.
drop policy if exists "cms members list media" on storage.objects;
create policy "cms members list media" on storage.objects
  for select to authenticated
  using (bucket_id = 'site-media' and (select public.is_cms_member()));

drop policy if exists "cms members upload media" on storage.objects;
create policy "cms members upload media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-media' and (select public.is_cms_member()));

drop policy if exists "cms members replace media" on storage.objects;
create policy "cms members replace media" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-media' and (select public.is_cms_member()))
  with check (bucket_id = 'site-media' and (select public.is_cms_member()));

drop policy if exists "cms admins delete media" on storage.objects;
create policy "cms admins delete media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-media' and (select public.is_cms_admin()));

-- ───────────────────────── First admin ─────────────────────────
-- After creating your login in Authentication → Users, run (with your email):
--   insert into public.admin_users (user_id, role)
--   select id, 'admin' from auth.users where email = 'you@example.com';
