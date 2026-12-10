/* SQL file synchronized with the live Supabase project. See the migration file for the full setup. */
-- Maria Filmmaker Portfolio Admin — schema for project rglekvpkralgkrqbxpyk.
-- Public can read only published highlights/items. Only users in portfolio_admins can write.
create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.portfolio_highlights (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 80),
  cover_url text,
  position integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  highlight_id uuid not null references public.portfolio_highlights(id) on delete cascade,
  type text not null check (type in ('image', 'video', 'instagram')),
  src text not null check (char_length(trim(src)) > 0),
  caption text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists portfolio_highlights_position_idx
  on public.portfolio_highlights(position, created_at);
create index if not exists portfolio_items_highlight_position_idx
  on public.portfolio_items(highlight_id, position, created_at);

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.is_portfolio_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.portfolio_admins pa where pa.user_id = (select auth.uid()));
$$;
revoke all on function private.is_portfolio_admin() from public;
grant execute on function private.is_portfolio_admin() to anon, authenticated;

alter table public.portfolio_admins enable row level security;
alter table public.portfolio_highlights enable row level security;
alter table public.portfolio_items enable row level security;

grant select on public.portfolio_highlights, public.portfolio_items to anon, authenticated;
grant select on public.portfolio_admins to authenticated;
grant insert, update, delete on public.portfolio_highlights, public.portfolio_items to authenticated;

drop policy if exists "portfolio admin reads own membership" on public.portfolio_admins;
create policy "portfolio admin reads own membership"
  on public.portfolio_admins for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "published highlights are public" on public.portfolio_highlights;
create policy "published highlights are public"
  on public.portfolio_highlights for select to anon, authenticated
  using (published is true or (select private.is_portfolio_admin()));

drop policy if exists "portfolio admins manage highlights" on public.portfolio_highlights;
drop policy if exists "portfolio admins insert highlights" on public.portfolio_highlights;
drop policy if exists "portfolio admins update highlights" on public.portfolio_highlights;
drop policy if exists "portfolio admins delete highlights" on public.portfolio_highlights;
create policy "portfolio admins insert highlights"
  on public.portfolio_highlights for insert to authenticated
  with check ((select private.is_portfolio_admin()));
create policy "portfolio admins update highlights"
  on public.portfolio_highlights for update to authenticated
  using ((select private.is_portfolio_admin()))
  with check ((select private.is_portfolio_admin()));
create policy "portfolio admins delete highlights"
  on public.portfolio_highlights for delete to authenticated
  using ((select private.is_portfolio_admin()));

drop policy if exists "items from published highlights are public" on public.portfolio_items;
create policy "items from published highlights are public"
  on public.portfolio_items for select to anon, authenticated
  using (
    exists (select 1 from public.portfolio_highlights h
      where h.id = portfolio_items.highlight_id and h.published is true)
    or (select private.is_portfolio_admin())
  );

drop policy if exists "portfolio admins manage items" on public.portfolio_items;
drop policy if exists "portfolio admins insert items" on public.portfolio_items;
drop policy if exists "portfolio admins update items" on public.portfolio_items;
drop policy if exists "portfolio admins delete items" on public.portfolio_items;
create policy "portfolio admins insert items"
  on public.portfolio_items for insert to authenticated
  with check ((select private.is_portfolio_admin()));
create policy "portfolio admins update items"
  on public.portfolio_items for update to authenticated
  using ((select private.is_portfolio_admin()))
  with check ((select private.is_portfolio_admin()));
create policy "portfolio admins delete items"
  on public.portfolio_items for delete to authenticated
  using ((select private.is_portfolio_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portfolio admins manage portfolio storage" on storage.objects;
create policy "portfolio admins manage portfolio storage"
  on storage.objects for all to authenticated
  using (bucket_id = 'portfolio' and (select private.is_portfolio_admin()))
  with check (bucket_id = 'portfolio' and (select private.is_portfolio_admin()));


-- Enable live updates for the public portfolio viewer.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'portfolio_highlights') then
    alter publication supabase_realtime add table public.portfolio_highlights;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'portfolio_items') then
    alter publication supabase_realtime add table public.portfolio_items;
  end if;
end $$;


-- Whitelist the agreed administrator email and automatically attach the auth user
-- after Supabase confirms that email. No public signup/admin registration is added.
create table if not exists private.portfolio_admin_allowlist (
  email text primary key,
  created_at timestamptz not null default now(),
  constraint portfolio_admin_allowlist_email_lowercase check (email = lower(trim(email)))
);

revoke all on table private.portfolio_admin_allowlist from public, anon, authenticated;

insert into private.portfolio_admin_allowlist (email)
values ('nicolaskirschner79@gmail.com')
on conflict (email) do nothing;

create or replace function private.sync_portfolio_admin_allowlist()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null
     and new.email is not null
     and exists (
       select 1
       from private.portfolio_admin_allowlist a
       where a.email = lower(trim(new.email))
     ) then
    insert into public.portfolio_admins (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  else
    delete from public.portfolio_admins
    where user_id = new.id;
  end if;

  return new;
end;
$$;

revoke all on function private.sync_portfolio_admin_allowlist() from public, anon, authenticated;

drop trigger if exists sync_portfolio_admin_allowlist on auth.users;
create trigger sync_portfolio_admin_allowlist
after insert or update on auth.users
for each row execute function private.sync_portfolio_admin_allowlist();

-- Backfill an already existing and confirmed account, if present.
insert into public.portfolio_admins (user_id)
select u.id
from auth.users u
join private.portfolio_admin_allowlist a
  on a.email = lower(trim(u.email))
where u.email_confirmed_at is not null
on conflict (user_id) do nothing;
