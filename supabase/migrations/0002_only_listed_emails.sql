-- Accounts exist only for emails in private.admins, whatever the sign-up setting says.
-- Add the email there first, then create the account.
create function private.only_listed_emails() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.admins a where a.email = lower(new.email)) then
    raise exception 'accounts are limited to listed admins' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.only_listed_emails() from public, anon, authenticated;
create trigger only_listed_emails before insert or update of email on auth.users
  for each row execute function private.only_listed_emails();
