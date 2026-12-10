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
create policy "portfolio admins manage highlights"
  on public.portfolio_highlights for all to authenticated
  using ((select private.is_portfolio_admin()))
  with check ((select private.is_portfolio_admin()));

drop policy if exists "items from published highlights are public" on public.portfolio_items;
create policy "items from published highlights are public"
  on public.portfolio_items for select to anon, authenticated
  using (
    exists (select 1 from public.portfolio_highlights h
      where h.id = portfolio_items.highlight_id and h.published is true)
    or (select private.is_portfolio_admin())
  );

drop policy if exists "portfolio admins manage items" on public.portfolio_items;
create policy "portfolio admins manage items"
  on public.portfolio_items for all to authenticated
  using ((select private.is_portfolio_admin()))
  with check ((select private.is_portfolio_admin()));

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
