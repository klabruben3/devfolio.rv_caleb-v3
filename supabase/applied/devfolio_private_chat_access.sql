-- Applied through Supabase migration 20261201160518 on the director's explicit approval.
-- This is the exact reviewed privacy-only rollout; do not run it again on that project.
set local lock_timeout='5s';
set local statement_timeout='60s';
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

-- ISOLATED TEST / REVIEW ONLY. Apply with the notification proposal in one reviewed transaction.
-- Seed settings.owner_id to the existing single owner before executing this file.
do $$begin if not exists(select 1 from devfolio_private.settings where owner_id is not null)then raise exception 'Configure and verify the existing owner before hardening';end if;end$$;
do $$begin if not exists(select 1 from pg_policies p cross join devfolio_private.settings s where p.schemaname='public' and p.tablename='messages' and p.policyname='admin full access on messages' and position(s.owner_id::text in p.qual)>0)then raise exception 'Configured owner must match the existing reviewed owner policy';end if;end$$;
alter table public.chats add column visitor_auth_id uuid default auth.uid();
update public.chats c set visitor_auth_id=v.auth_id from public.visitors v where v.chat_id=c.id;
create function public.devfolio_is_owner()returns boolean language sql stable security definer set search_path='' as $$select auth.uid() is not null and exists(select 1 from devfolio_private.settings where singleton and owner_id=auth.uid())$$;
revoke all on function public.devfolio_is_owner()from public,anon;
grant execute on function public.devfolio_is_owner()to authenticated;
-- Restrictive guards intersect existing policies; they cannot widen existing access.
create policy devfolio_private_chat_read on public.chats as restrictive for select to authenticated using(public.devfolio_is_owner()or visitor_auth_id=auth.uid());
create policy devfolio_private_chat_insert on public.chats as restrictive for insert to authenticated with check(public.devfolio_is_owner()or visitor_auth_id=auth.uid());
create policy devfolio_private_chat_update on public.chats as restrictive for update to authenticated using(public.devfolio_is_owner()or visitor_auth_id=auth.uid())with check(public.devfolio_is_owner()or visitor_auth_id=auth.uid());
create policy devfolio_visitor_read on public.visitors as restrictive for select to authenticated using(public.devfolio_is_owner()or auth_id=auth.uid());
create policy devfolio_visitor_insert on public.visitors as restrictive for insert to authenticated with check(public.devfolio_is_owner()or(auth_id=auth.uid()and exists(select 1 from public.chats c where c.id=chat_id and c.visitor_auth_id=auth.uid())));
create policy devfolio_visitor_update on public.visitors as restrictive for update to authenticated using(public.devfolio_is_owner()or auth_id=auth.uid())with check(public.devfolio_is_owner()or(auth_id=auth.uid()and exists(select 1 from public.chats c where c.id=chat_id and c.visitor_auth_id=auth.uid())));
create policy devfolio_message_read on public.messages as restrictive for select to authenticated using(public.devfolio_is_owner()or exists(select 1 from public.chats c where c.id=chat_id and c.visitor_auth_id=auth.uid()));
create policy devfolio_message_insert on public.messages as restrictive for insert to authenticated with check((public.devfolio_is_owner()and "from"='admin')or("from"='visitor'and exists(select 1 from public.chats c where c.id=chat_id and c.visitor_auth_id=auth.uid())));
-- Unauthenticated requests must not retain the old broad PUBLIC policies.
revoke all on public.chats,public.visitors,public.messages from public,anon;
create function devfolio_private.guard_chat()returns trigger language plpgsql security definer set search_path='' as $$begin if auth.uid()is distinct from(select owner_id from devfolio_private.settings where singleton)then if new.visitor_auth_id is distinct from old.visitor_auth_id or(new.admin_read and not old.admin_read)then raise exception 'Owner access denied';end if;end if;return new;end$$;
revoke all on function devfolio_private.guard_chat()from public,anon,authenticated;
create trigger devfolio_guard_chat before update on public.chats for each row execute function devfolio_private.guard_chat();
create function devfolio_private.message_time()returns trigger language plpgsql set search_path='' as $$begin new.time=now();return new;end$$;
revoke all on function devfolio_private.message_time()from public,anon,authenticated;
create trigger devfolio_message_time before insert on public.messages for each row execute function devfolio_private.message_time();

-- Atomic verification. Synthetic rows live only in the deliberately rolled-back subtransaction.
-- No auth API, session, email, notification worker or external service is invoked.
do $$
declare
  actor_a uuid := gen_random_uuid(); actor_b uuid := gen_random_uuid();
  chat_a uuid := gen_random_uuid(); chat_b uuid := gen_random_uuid();
  owner uuid; total_chats bigint; total_visitors bigint; total_messages bigint;
begin
  select owner_id into strict owner from devfolio_private.settings where singleton;
  select count(*) into total_chats from public.chats;
  select count(*) into total_visitors from public.visitors;
  select count(*) into total_messages from public.messages;
  begin
    insert into auth.users(id, aud, role, email, is_anonymous) values
      (actor_a,'authenticated','authenticated','privacy-qa-'||actor_a||'@example.invalid',true),
      (actor_b,'authenticated','authenticated','privacy-qa-'||actor_b||'@example.invalid',true);

    perform set_config('request.jwt.claim.sub',actor_a::text,true);
    perform set_config('request.jwt.claim.role','authenticated',true);
    execute 'set local role authenticated';
    insert into public.chats(id,visitor) values(chat_a,'Fictional privacy test A');
    insert into public.visitors(auth_id,chat_id,name) values(actor_a,chat_a,'Fictional privacy test A');
    insert into public.messages(chat_id,"from",sender,text) values(chat_a,'visitor','Fictional A','Synthetic privacy test');
    update public.chats set admin_read=false,last_message='Synthetic privacy test' where id=chat_a;
    if not found then raise exception 'Visitor summary update failed'; end if;
    if (select count(*) from public.visitors where chat_id=chat_a)<>1 then raise exception 'Visitor cannot restore own conversation'; end if;
    begin
      update public.chats set admin_read=true where id=chat_a;
      raise sqlstate 'ZX002' using message='Visitor could mark the owner read state';
    exception when insufficient_privilege or check_violation or raise_exception then null; end;
    begin
      update public.chats set visitor_auth_id=actor_b where id=chat_a;
      raise sqlstate 'ZX002' using message='Visitor could transfer chat ownership';
    exception when insufficient_privilege or check_violation or raise_exception then null; end;
    begin
      insert into public.messages(chat_id,"from",sender,text) values(chat_a,'admin','Spoof','Must fail');
      raise sqlstate 'ZX002' using message='Visitor could impersonate owner';
    exception when insufficient_privilege or check_violation then null; end;
    execute 'reset role';

    perform set_config('request.jwt.claim.sub',actor_b::text,true);
    execute 'set local role authenticated';
    if (select count(*) from public.chats where id=chat_a)<>0 or
       (select count(*) from public.visitors where chat_id=chat_a)<>0 or
       (select count(*) from public.messages where chat_id=chat_a)<>0 then raise exception 'Cross-conversation read leak'; end if;
    begin
      insert into public.messages(chat_id,"from",sender,text) values(chat_a,'visitor','Spoof','Must fail');
      raise sqlstate 'ZX002' using message='Other visitor could write to conversation';
    exception when insufficient_privilege or check_violation then null; end;
    begin
      insert into public.visitors(auth_id,chat_id,name) values(actor_b,chat_a,'Spoof');
      raise sqlstate 'ZX002' using message='Other visitor could attach to conversation';
    exception when insufficient_privilege or check_violation then null; end;
    insert into public.chats(id,visitor) values(chat_b,'Fictional privacy test B');
    insert into public.visitors(auth_id,chat_id,name) values(actor_b,chat_b,'Fictional privacy test B');
    execute 'reset role';

    perform set_config('request.jwt.claim.sub',owner::text,true);
    execute 'set local role authenticated';
    if not public.devfolio_is_owner() or (select count(*) from public.chats where id in(chat_a,chat_b))<>2 then raise exception 'Existing owner lost inbox access'; end if;
    if (select count(*) from public.visitors where chat_id in(chat_a,chat_b))<>2 then raise exception 'Existing owner lost visitor access'; end if;
    if (select count(*) from public.messages where chat_id=chat_a)<>1 then raise exception 'Existing owner lost message access'; end if;
    update public.chats set admin_read=true where id=chat_a;
    if not found then raise exception 'Existing owner cannot mark conversation read'; end if;
    insert into public.messages(chat_id,"from",sender,text) values(chat_a,'admin','Fictional owner','Synthetic owner reply');
    update public.presence set is_online=is_online where id='admin';
    if not found then raise exception 'Existing owner presence unavailable'; end if;
    execute 'reset role';

    perform set_config('request.jwt.claim.sub',actor_a::text,true);
    execute 'set local role authenticated';
    if (select count(*) from public.messages where chat_id=chat_a)<>2 then raise exception 'Visitor cannot read owner reply'; end if;
    update public.visitors set name='Fictional corrected name' where auth_id=actor_a;
    if not found then raise exception 'Visitor contact update failed'; end if;
    execute 'reset role';

    perform set_config('request.jwt.claim.sub','',true);
    perform set_config('request.jwt.claim.role','anon',true);
    execute 'set local role anon';
    begin perform count(*) from public.chats; raise sqlstate 'ZX002' using message='Unauthenticated chat read allowed'; exception when insufficient_privilege then null; end;
    begin perform count(*) from public.visitors; raise sqlstate 'ZX002' using message='Unauthenticated visitor read allowed'; exception when insufficient_privilege then null; end;
    begin perform count(*) from public.messages; raise sqlstate 'ZX002' using message='Unauthenticated message read allowed'; exception when insufficient_privilege then null; end;
    perform count(*) from public.presence;
    execute 'reset role';
    raise sqlstate 'ZX001' using message='All privacy checks passed; roll back synthetic fixtures';
  exception when sqlstate 'ZX001' then null;
  end;
  if exists(select 1 from auth.users where id in(actor_a,actor_b)) or
     (select count(*) from public.chats)<>total_chats or
     (select count(*) from public.visitors)<>total_visitors or
     (select count(*) from public.messages)<>total_messages then raise exception 'Synthetic fixtures were not fully rolled back'; end if;
  if (select enabled from devfolio_private.settings where singleton) then raise exception 'Notification delivery must stay disabled'; end if;
end $$;
