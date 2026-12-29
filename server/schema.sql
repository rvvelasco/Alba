create table public.alba (
 owner uuid primary key default auth.uid() references auth.users on delete cascade,
 revision bigint not null check (revision > 0),
 payload jsonb not null
);
create table public.alba_push (
 endpoint text primary key,
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 subscription jsonb not null,
 constraint push_endpoint check(endpoint = subscription->>'endpoint')
);
create index alba_push_owner_idx on public.alba_push(owner);
alter table public.alba enable row level security;
alter table public.alba_push enable row level security;
revoke all on public.alba, public.alba_push from public, anon, authenticated;
grant select,insert,update on public.alba to authenticated;
grant select,insert,update,delete on public.alba_push to authenticated;
create policy personal on public.alba for all to authenticated
 using (owner=(select auth.uid())) with check (owner=(select auth.uid()));
create policy devices on public.alba_push for all to authenticated
 using (owner=(select auth.uid())) with check (owner=(select auth.uid()));
grant select on public.alba to service_role;
grant select,delete on public.alba_push to service_role;
