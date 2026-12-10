-- Enable Realtime events for public portfolio highlights/items.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'portfolio_highlights') then
    alter publication supabase_realtime add table public.portfolio_highlights;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'portfolio_items') then
    alter publication supabase_realtime add table public.portfolio_items;
  end if;
end $$;
