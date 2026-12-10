-- Separate write operations from SELECT policies to keep RLS evaluation efficient.
drop policy if exists "portfolio admins manage highlights" on public.portfolio_highlights;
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

drop policy if exists "portfolio admins manage items" on public.portfolio_items;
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
