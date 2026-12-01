-- PREVIEW / ISOLATED TEST ONLY. Not applied to any hosted database.
-- Confirm existing messages/chats/visitors types, grants, RLS and owner identity before rollout.
create schema if not exists devfolio_private;
revoke all on schema devfolio_private from public,anon,authenticated;
grant usage on schema devfolio_private to service_role;
create table if not exists devfolio_private.settings(singleton boolean primary key default true check(singleton),enabled boolean not null default false,owner_id uuid,enabled_at timestamptz);
insert into devfolio_private.settings(singleton)values(true)on conflict(singleton)do nothing;
create table devfolio_private.owner_sessions(session_id uuid primary key,owner_id uuid not null,online boolean not null,expires_at timestamptz not null);
create table devfolio_private.epochs(chat_id text primary key,epoch bigint not null default 0);
create table devfolio_private.alerts(
 id uuid primary key default gen_random_uuid(),chat_id text not null,epoch bigint not null,message text not null check(length(message)<=4000),created_at timestamptz not null default now(),
 state text not null default 'pending' check(state in('pending','sent','blocked','cancelled')),
 attempts integer not null default 0,first_attempt_at timestamptz,next_attempt_at timestamptz not null default now(),lease uuid,lease_until timestamptz,
 delivery jsonb,provider_id text,unique(chat_id,epoch)
);
alter table devfolio_private.settings enable row level security;
alter table devfolio_private.owner_sessions enable row level security;
alter table devfolio_private.epochs enable row level security;
alter table devfolio_private.alerts enable row level security;
revoke all on all tables in schema devfolio_private from public,anon,authenticated;
grant select,insert,update,delete on all tables in schema devfolio_private to service_role;

create function devfolio_private.capture_message() returns trigger language plpgsql security definer set search_path='' as $$
declare c devfolio_private.settings; e bigint;
begin
 select * into c from devfolio_private.settings where singleton;
 if not c.enabled or c.owner_id is null then return new;end if;
 if new."from"='admin' then if auth.uid() is distinct from c.owner_id then raise exception 'Owner access denied';end if;return new;end if;
 if auth.uid() is null or not exists(select 1 from public.visitors v where v.chat_id::text=new.chat_id::text and v.auth_id=auth.uid()) then raise exception 'Conversation access denied';end if;
 if length(btrim(new.text)) not between 1 and 4000 then raise exception 'Message length invalid';end if;
 perform 1 from public.chats where id::text=new.chat_id::text for update;
 if(select count(*) from public.messages m where m.chat_id=new.chat_id and m."from"='visitor' and m.time>now()-interval '1 minute')>10 then raise exception 'Please wait before sending another message';end if;
 insert into devfolio_private.epochs(chat_id)values(new.chat_id::text)on conflict do nothing;
 select epoch into e from devfolio_private.epochs where chat_id=new.chat_id::text;
 update public.chats set admin_read=false,last_message=new.text where id::text=new.chat_id::text;
 if not exists(select 1 from devfolio_private.owner_sessions s where s.owner_id=c.owner_id and s.online and s.expires_at>now()) then
  insert into devfolio_private.alerts(chat_id,epoch,message)values(new.chat_id::text,e,new.text)on conflict(chat_id,epoch)do nothing;
 end if;
 return new;
end $$;
revoke all on function devfolio_private.capture_message() from public,anon,authenticated;
create trigger devfolio_queue_saved_message after insert on public.messages for each row execute function devfolio_private.capture_message();
create function devfolio_private.read_conversation() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.admin_read and not coalesce(old.admin_read,false) then
  if auth.uid() is distinct from (select owner_id from devfolio_private.settings where singleton)then raise exception 'Owner access denied';end if;
  insert into devfolio_private.epochs(chat_id,epoch)values(new.id::text,1)on conflict(chat_id)do update set epoch=devfolio_private.epochs.epoch+1;
  update devfolio_private.alerts set state='cancelled' where chat_id=new.id::text and state='pending';
 end if;
 return new;
end $$;
revoke all on function devfolio_private.read_conversation() from public,anon,authenticated;
create trigger devfolio_end_unread_batch after update of admin_read on public.chats for each row execute function devfolio_private.read_conversation();

-- Invoker RPCs are service-role-only; private schema is never exposed to browsers.
create function public.devfolio_owner_heartbeat(p_owner uuid,p_session uuid,p_online boolean) returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from devfolio_private.settings where singleton and enabled and owner_id=p_owner)then raise exception 'Owner access denied';end if;
 insert into devfolio_private.owner_sessions values(p_session,p_owner,p_online,now()+interval '120 seconds')on conflict(session_id)do update set online=p_online,expires_at=now()+interval '120 seconds';
end $$;
create function public.devfolio_claim_alert() returns jsonb language plpgsql security invoker set search_path='' as $$
declare c devfolio_private.settings; j devfolio_private.alerts;
begin
 select * into c from devfolio_private.settings where singleton for update;
 if not c.enabled or c.owner_id is null then return null;end if;
 update devfolio_private.alerts set state='blocked' where state='pending' and created_at<=now()-interval '23 hours';
 if exists(select 1 from devfolio_private.owner_sessions where owner_id=c.owner_id and online and expires_at>now())then return null;end if;
 if(select count(*) from devfolio_private.alerts where first_attempt_at>now()-interval '1 hour')>=20 then return null;end if;
 select a.* into j from devfolio_private.alerts a join public.chats chat on chat.id::text=a.chat_id where a.state='pending' and not chat.admin_read and a.next_attempt_at<=now() and (a.lease_until is null or a.lease_until<now()) order by a.created_at for update of a skip locked limit 1;
 if not found then return null;end if;
 update devfolio_private.alerts set attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,now()),lease=gen_random_uuid(),lease_until=now()+interval '2 minutes' where id=j.id returning * into j;
 return jsonb_build_object('id',j.id,'lease',j.lease,'message',j.message,'created_at',j.created_at,'delivery',j.delivery);
end $$;
create function public.devfolio_prepare_alert(p_id uuid,p_lease uuid,p_delivery jsonb)returns jsonb language plpgsql security invoker set search_path='' as $$
declare payload jsonb;
begin
 update devfolio_private.alerts a set delivery=coalesce(delivery,p_delivery)where id=p_id and lease=p_lease and state='pending' and lease_until>now() and exists(select 1 from public.chats c where c.id::text=a.chat_id and not c.admin_read)returning delivery into payload;
 return payload;
end $$;
create function public.devfolio_finish_alert(p_id uuid,p_lease uuid,p_state text,p_provider_id text default null)returns void language plpgsql security invoker set search_path='' as $$
begin
 if p_state not in('sent','retry','blocked')then raise exception 'Invalid alert result';end if;
 update devfolio_private.alerts set state=case when p_state='retry' then 'pending' else p_state end,provider_id=coalesce(p_provider_id,provider_id),lease_until=null,next_attempt_at=now()+interval '2 minutes' where id=p_id and lease=p_lease and state='pending';
end $$;
revoke all on function public.devfolio_owner_heartbeat(uuid,uuid,boolean),public.devfolio_claim_alert(),public.devfolio_prepare_alert(uuid,uuid,jsonb),public.devfolio_finish_alert(uuid,uuid,text,text)from public,anon,authenticated;
grant execute on function public.devfolio_owner_heartbeat(uuid,uuid,boolean),public.devfolio_claim_alert(),public.devfolio_prepare_alert(uuid,uuid,jsonb),public.devfolio_finish_alert(uuid,uuid,text,text)to service_role;
