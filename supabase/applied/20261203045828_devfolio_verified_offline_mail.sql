-- Additive mail delivery. Existing chat policies, owner identity and originals remain unchanged.
-- Activation is separate: install disabled, configure only a SHA-256 server-key digest.
create table devfolio_private.mail_config (
 singleton boolean primary key default true check(singleton), enabled boolean not null default false,
 key_hash text, owner_email text, qa_recipient text,qa_chat uuid
);
insert into devfolio_private.mail_config(singleton) values(true);
create table devfolio_private.mail_presence(session_id uuid primary key,expires_at timestamptz not null);
create table devfolio_private.mail_contacts(
 chat_id uuid primary key references public.chats(id) on delete cascade,email text not null,
 code_hash text,expires_at timestamptz,attempts int not null default 0,
 verified boolean not null default false,consent boolean not null default false,last_request timestamptz not null default now()
);
create table devfolio_private.mail_requests(email_hash text not null,user_id uuid not null,created_at timestamptz not null default now());
create index mail_requests_time on devfolio_private.mail_requests(created_at);
create table devfolio_private.mail_batches(chat_id uuid primary key references public.chats(id) on delete cascade,epoch bigint not null default 0);
create table devfolio_private.mail_jobs(
 id uuid primary key default gen_random_uuid(),chat_id uuid not null references public.chats(id) on delete cascade,
 kind text not null check(kind in('owner','ack')),recipient text not null,message text not null default '',
 dedupe text not null unique,state text not null default 'pending' check(state in('pending','sent','blocked','cancelled')),
 created_at timestamptz not null default now(),next_attempt timestamptz not null default now(),
 attempts int not null default 0,first_attempt_at timestamptz,lease uuid,lease_until timestamptz,provider_id text
);
alter table devfolio_private.mail_config enable row level security;
alter table devfolio_private.mail_presence enable row level security;
alter table devfolio_private.mail_contacts enable row level security;
alter table devfolio_private.mail_requests enable row level security;
alter table devfolio_private.mail_batches enable row level security;
alter table devfolio_private.mail_jobs enable row level security;
revoke all on devfolio_private.mail_config,devfolio_private.mail_presence,devfolio_private.mail_contacts,devfolio_private.mail_requests,devfolio_private.mail_batches,devfolio_private.mail_jobs from public,anon,authenticated;

create function devfolio_private.enqueue_mail(p_chat uuid) returns void language plpgsql security definer set search_path='' as $$
declare cfg devfolio_private.mail_config; c public.chats; contact devfolio_private.mail_contacts; batch bigint;
begin
 select * into cfg from devfolio_private.mail_config where singleton;
 if not cfg.enabled or cfg.owner_email is null or(cfg.qa_chat is not null and cfg.qa_chat<>p_chat)then return;end if;
 if exists(select 1 from devfolio_private.mail_presence where expires_at>now()) then return;end if;
 select * into c from public.chats where id=p_chat;
 if not found or c.admin_read or not exists(select 1 from public.messages where chat_id=p_chat and "from"='visitor') then return;end if;
 insert into devfolio_private.mail_batches(chat_id) values(p_chat) on conflict do nothing;
 select epoch into batch from devfolio_private.mail_batches where chat_id=p_chat;
 insert into devfolio_private.mail_jobs(chat_id,kind,recipient,message,dedupe)
 values(p_chat,'owner',cfg.owner_email,left(coalesce(c.visitor,'Visitor')||': '||coalesce(c.last_message,''),4000),'owner/'||p_chat||'/'||batch) on conflict(dedupe)do nothing;
 select * into contact from devfolio_private.mail_contacts where chat_id=p_chat;
 if contact.verified and contact.consent and (cfg.qa_recipient is null or contact.email=cfg.qa_recipient) then
  insert into devfolio_private.mail_jobs(chat_id,kind,recipient,dedupe)values(p_chat,'ack',contact.email,'ack/'||p_chat||'/'||batch)on conflict(dedupe)do nothing;
 end if;
end $$;
revoke all on function devfolio_private.enqueue_mail(uuid) from public,anon,authenticated;

create function devfolio_private.saved_mail_event()returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new."from"='visitor' then
  -- The existing ownership/message guard remains authoritative. No email can address a visitor-supplied recipient.
  perform 1 from public.chats where id=new.chat_id for update;
  update public.chats set last_message=new.text,admin_read=false where id=new.chat_id;
  perform devfolio_private.enqueue_mail(new.chat_id);
 end if;
 return new;
end $$;
revoke all on function devfolio_private.saved_mail_event()from public,anon,authenticated;
create trigger devfolio_saved_mail_event after insert on public.messages for each row execute function devfolio_private.saved_mail_event();
create function devfolio_private.read_mail_event()returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.admin_read and not coalesce(old.admin_read,false) then
  insert into devfolio_private.mail_batches(chat_id,epoch)values(new.id,1)on conflict(chat_id)do update set epoch=devfolio_private.mail_batches.epoch+1;
  update devfolio_private.mail_jobs set state='cancelled'where chat_id=new.id and state='pending';
 end if;
 return new;
end $$;
revoke all on function devfolio_private.read_mail_event()from public,anon,authenticated;
create trigger devfolio_read_mail_event after update of admin_read on public.chats for each row execute function devfolio_private.read_mail_event();

-- Narrow server capability, rather than a broad service-role credential. All guest actions ALSO require the caller's signed JWT and ownership.
create function public.devfolio_mail(p_action text,p_secret text,p_payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare cfg devfolio_private.mail_config; owned uuid; contact devfolio_private.mail_contacts; job devfolio_private.mail_jobs; email text; code_hash text;
begin
 select * into cfg from devfolio_private.mail_config where singleton for update;
 if not cfg.enabled or cfg.key_hash is null or p_secret is null or length(p_secret)<40 or encode(sha256(convert_to(p_secret,'UTF8')),'hex')<>cfg.key_hash then raise exception 'Mail unavailable' using errcode='42501';end if;
 if p_action in('status','challenge','verify','disable') then
  select chat_id into owned from public.visitors where auth_id=auth.uid();
  if owned is null then raise exception 'Conversation access denied' using errcode='42501';end if;
  select * into contact from devfolio_private.mail_contacts where chat_id=owned for update;
  if p_action='status' then return jsonb_build_object('email',contact.email,'verified',coalesce(contact.verified,false),'consent',coalesce(contact.consent,false));end if;
  if p_action='disable' then
   update devfolio_private.mail_contacts set consent=false,code_hash=null where chat_id=owned;
   update devfolio_private.mail_jobs set state='cancelled'where chat_id=owned and kind='ack' and state='pending';
   return '{"disabled":true}';
  end if;
  email:=lower(btrim(p_payload->>'email')); code_hash:=p_payload->>'code_hash';
  if email is null or code_hash is null or length(email)>254 or email!~'^[^[:space:]<>@,]+@[^[:space:]<>@,]+\.[^[:space:]<>@,]+$' or code_hash!~'^[a-f0-9]{64}$'then raise exception 'Invalid email request';end if;
  if p_action='challenge' then
   if cfg.qa_recipient is not null and email<>cfg.qa_recipient then raise exception 'QA delivery is restricted';end if;
   if contact.last_request>now()-interval '60 seconds' then return '{"limited":true}';end if;
   if (select count(*)from devfolio_private.mail_requests where created_at>now()-interval '1 hour')>=20 or
      (select count(*)from devfolio_private.mail_requests where created_at>now()-interval '1 hour' and (user_id=auth.uid() or email_hash=encode(sha256(convert_to(email,'UTF8')),'hex')))>=3 then return '{"limited":true}';end if;
   insert into devfolio_private.mail_requests(email_hash,user_id)values(encode(sha256(convert_to(email,'UTF8')),'hex'),auth.uid());
   insert into devfolio_private.mail_contacts(chat_id,email,code_hash,expires_at,consent)values(owned,email,code_hash,now()+interval '10 minutes',true)
   on conflict(chat_id)do update set email=excluded.email,code_hash=excluded.code_hash,expires_at=excluded.expires_at,attempts=0,verified=false,consent=true,last_request=now();
   return '{"challenge":true}';
  end if;
  if contact.email is distinct from email or contact.code_hash is null or contact.expires_at<=now() or contact.attempts>=5 then return '{"verified":false}';end if;
  if contact.code_hash<>code_hash then update devfolio_private.mail_contacts set attempts=attempts+1 where chat_id=owned;return '{"verified":false}';end if;
  update devfolio_private.mail_contacts set verified=true,code_hash=null where chat_id=owned;
  perform devfolio_private.enqueue_mail(owned);
  return '{"verified":true}';
 elsif p_action='claim' then
  update devfolio_private.mail_jobs set state='blocked'where state='pending'and(created_at<now()-interval '23 hours' or attempts>=6);
  if (select count(*)from devfolio_private.mail_jobs where first_attempt_at>now()-interval '1 hour')>=20 then return null;end if;
  if exists(select 1 from devfolio_private.mail_presence where expires_at>now())then return null;end if;
  select j.* into job from devfolio_private.mail_jobs j join public.chats c on c.id=j.chat_id
  where j.state='pending'and not c.admin_read and j.next_attempt<=now()and(j.lease_until is null or j.lease_until<now())
  and(cfg.qa_recipient is null or j.recipient=cfg.qa_recipient)
  and(j.kind='owner' or exists(select 1 from devfolio_private.mail_contacts v where v.chat_id=j.chat_id and v.verified and v.consent and v.email=j.recipient))
  order by j.created_at for update of j skip locked limit 1;
  if not found then return null;end if;
  update devfolio_private.mail_jobs set attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,now()),lease=gen_random_uuid(),lease_until=now()+interval '2 minutes'where id=job.id returning * into job;
  return to_jsonb(job);
 elsif p_action='finish' then
  if p_payload->>'state'not in('sent','pending','blocked')then raise exception 'Invalid delivery result';end if;
  update devfolio_private.mail_jobs set state=p_payload->>'state',provider_id=coalesce(p_payload->>'provider_id',provider_id),lease_until=null,next_attempt=now()+interval '2 minutes'
  where id=(p_payload->>'id')::uuid and lease=(p_payload->>'lease')::uuid and state='pending';
  return '{}';
 end if;
 raise exception 'Unknown mail action';
end $$;
revoke all on function public.devfolio_mail(text,text,jsonb)from public,anon,authenticated;
grant execute on function public.devfolio_mail(text,text,jsonb)to anon,authenticated;

create function public.devfolio_mail_presence(p_session uuid,p_online boolean)returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid()is null or auth.uid()is distinct from(select owner_id from devfolio_private.settings where singleton)then raise exception 'Owner access denied'using errcode='42501';end if;
 if p_online then insert into devfolio_private.mail_presence values(p_session,now()+interval '120 seconds')on conflict(session_id)do update set expires_at=excluded.expires_at;
 else delete from devfolio_private.mail_presence where session_id=p_session;end if;
end $$;
revoke all on function public.devfolio_mail_presence(uuid,boolean)from public,anon,authenticated;
grant execute on function public.devfolio_mail_presence(uuid,boolean)to authenticated;
