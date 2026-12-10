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
