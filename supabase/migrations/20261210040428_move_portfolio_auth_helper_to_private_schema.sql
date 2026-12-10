-- Move the helper out of the exposed Data API schema.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.portfolio_admins pa
    where pa.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_portfolio_admin() from public;
grant execute on function private.is_portfolio_admin() to anon, authenticated;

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
    exists (
      select 1 from public.portfolio_highlights h
      where h.id = portfolio_items.highlight_id and h.published is true
    )
    or (select private.is_portfolio_admin())
  );

drop policy if exists "portfolio admins manage items" on public.portfolio_items;
create policy "portfolio admins manage items"
  on public.portfolio_items for all to authenticated
  using ((select private.is_portfolio_admin()))
  with check ((select private.is_portfolio_admin()));

drop policy if exists "portfolio admins manage portfolio storage" on storage.objects;
create policy "portfolio admins manage portfolio storage"
  on storage.objects for all to authenticated
  using (bucket_id = 'portfolio' and (select private.is_portfolio_admin()))
  with check (bucket_id = 'portfolio' and (select private.is_portfolio_admin()));

drop function if exists public.is_portfolio_admin();
