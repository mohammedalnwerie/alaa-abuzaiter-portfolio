-- Admin panel for the portfolio (docs/ADMIN_PANEL.md).
-- content  : one draft per section, visible to admins only
-- releases : every published snapshot, kept so an older one can be restored
-- live     : the single snapshot the public site is built from (readable by anyone)

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Allow-list. Emails are added by hand in the SQL editor, never committed to the repository.
create table private.admins (
  email text primary key check (email = lower(email)),
  added_at timestamptz not null default now()
);
revoke all on private.admins from public, anon, authenticated;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.admins a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create table public.content (
  key text primary key check (key in ('profile','publications','education','career','leadership','awards','workshops','courses','skills','research','gallery','site')),
  draft jsonb not null check (octet_length(draft::text) < 1500000),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users on delete set null
);

create table public.releases (
  id bigint generated always as identity primary key,
  data jsonb not null,
  note text check (char_length(note) <= 300),
  restored_from bigint references public.releases on delete set null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users on delete set null
);

create table public.live (
  id smallint primary key default 1 check (id = 1),
  release_id bigint not null references public.releases,
  data jsonb not null,
  published_at timestamptz not null default now()
);
create index on public.content (updated_by);
create index on public.releases (created_by);
create index on public.releases (restored_from);
create index on public.live (release_id);

alter table public.content enable row level security;
alter table public.releases enable row level security;
alter table public.live enable row level security;

revoke all on public.content, public.releases, public.live from anon, authenticated;
grant select, insert, update, delete on public.content to authenticated;
grant select, insert on public.releases to authenticated;
grant select on public.live to anon, authenticated;
grant insert, update on public.live to authenticated;

create policy "admins manage drafts" on public.content for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins read releases" on public.releases for select to authenticated
  using ((select private.is_admin()));
create policy "admins add releases" on public.releases for insert to authenticated
  with check ((select private.is_admin()));
create policy "anyone reads the live snapshot" on public.live for select to anon, authenticated using (true);
create policy "admins create live" on public.live for insert to authenticated with check ((select private.is_admin()));
create policy "admins replace live" on public.live for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create function private.touch_content() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); new.updated_by := (select auth.uid()); return new; end $$;
create trigger touch_content before insert or update on public.content
  for each row execute function private.touch_content();

-- Both run as the caller, so row level security applies as well as the explicit check.
create function public.publish_content(p_note text default null, p_restored_from bigint default null) returns bigint
language plpgsql set search_path = '' as $$
declare v_id bigint; v_data jsonb;
begin
  if not private.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select coalesce(jsonb_object_agg(key, draft), '{}'::jsonb) into v_data from public.content;
  insert into public.releases (data, note, restored_from) values (v_data, nullif(trim(p_note), ''), p_restored_from) returning id into v_id;
  insert into public.live (id, release_id, data, published_at) values (1, v_id, v_data, now())
    on conflict (id) do update set release_id = excluded.release_id, data = excluded.data, published_at = excluded.published_at;
  return v_id;
end $$;

create function public.restore_release(p_id bigint) returns bigint
language plpgsql set search_path = '' as $$
declare v_data jsonb;
begin
  if not private.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select data into v_data from public.releases where id = p_id;
  if v_data is null then raise exception 'release not found' using errcode = 'P0002'; end if;
  delete from public.content where not (v_data ? key);
  insert into public.content (key, draft) select e.key, e.value from jsonb_each(v_data) e
    on conflict (key) do update set draft = excluded.draft;
  return public.publish_content(null, p_id);
end $$;

create function public.am_i_admin() returns boolean language sql stable set search_path = '' as $$ select private.is_admin() $$;

revoke all on function public.publish_content(text, bigint), public.restore_release(bigint), public.am_i_admin() from public, anon;
grant execute on function public.publish_content(text, bigint), public.restore_release(bigint), public.am_i_admin() to authenticated;

-- Photos uploaded from the panel. The panel re-encodes them first, which removes EXIF and location.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "admins see media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.is_admin()));
create policy "admins add media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.is_admin()));
create policy "admins delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.is_admin()));
