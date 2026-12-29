-- Apply only to a dedicated single-user project, after provisioning the owner.
create schema if not exists alba_private;
revoke all on schema alba_private from public, anon, authenticated;
create function alba_private.prevent_signup() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  raise exception 'Private workspace. Registration is closed.' using errcode = '42501';
end;
$$;
revoke execute on function alba_private.prevent_signup() from public, anon, authenticated;
create trigger alba_registration_closed before insert on auth.users
for each row execute function alba_private.prevent_signup();
