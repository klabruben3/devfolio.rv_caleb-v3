-- Privacy-only prerequisite. Does not install or enable notification workers/triggers.
create schema if not exists devfolio_private;
revoke all on schema devfolio_private from public, anon, authenticated;
grant usage on schema devfolio_private to service_role;
create table if not exists devfolio_private.settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  owner_id uuid,
  enabled_at timestamptz
);
alter table devfolio_private.settings enable row level security;
revoke all on devfolio_private.settings from public, anon, authenticated;
grant select, insert, update, delete on devfolio_private.settings to service_role;
do $$
declare existing_owner uuid; owner_count integer;
begin
  select count(distinct (regexp_match(qual, '[0-9a-f]{8}-[0-9a-f-]{27}'))[1])
  into owner_count from pg_policies
  where schemaname='public' and policyname in
    ('admin full access on messages','admin full access on chats','admin full access on visitors','Admin can update');
  if owner_count <> 1 then raise exception 'Existing owner policies must agree'; end if;
  select ((regexp_match(qual, '[0-9a-f]{8}-[0-9a-f-]{27}'))[1])::uuid
  into existing_owner from pg_policies
  where schemaname='public' and tablename='messages' and policyname='admin full access on messages';
  if existing_owner is null or not exists(select 1 from auth.users where id=existing_owner) then
    raise exception 'Existing owner account is required';
  end if;
  if exists(select 1 from devfolio_private.settings where owner_id is not null and owner_id<>existing_owner) then
    raise exception 'Do not replace an existing owner';
  end if;
  insert into devfolio_private.settings(singleton,owner_id,enabled)
    values(true,existing_owner,false)
    on conflict(singleton) do update set owner_id=excluded.owner_id;
  if exists(select 1 from devfolio_private.settings where enabled) then
    raise exception 'Notification delivery must remain disabled';
  end if;
end $$;
