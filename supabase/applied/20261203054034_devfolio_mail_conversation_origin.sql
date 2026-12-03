-- Keep acknowledgement links on the visitor's verified public portfolio origin.
alter table devfolio_private.mail_contacts add column site text not null default 'https://devfolio-rv-caleb-v3.vercel.app/' check(site in('https://devfolio-rv-caleb-v3.vercel.app/','https://klab.nullorigin.tech/'));
alter table devfolio_private.mail_jobs add column site text not null default 'https://devfolio-rv-caleb-v3.vercel.app/' check(site in('https://devfolio-rv-caleb-v3.vercel.app/','https://klab.nullorigin.tech/'));
create or replace function devfolio_private.enqueue_mail(p_chat uuid) returns void language plpgsql security definer set search_path='' as $$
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
  insert into devfolio_private.mail_jobs(chat_id,kind,recipient,site,dedupe)values(p_chat,'ack',contact.email,contact.site,'ack/'||p_chat||'/'||batch)on conflict(dedupe)do nothing;
 end if;
end $$;

create or replace function public.devfolio_mail(p_action text,p_secret text,p_payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare cfg devfolio_private.mail_config; owned uuid; contact devfolio_private.mail_contacts; job devfolio_private.mail_jobs; email text; code_hash text; site text;
begin
 select * into cfg from devfolio_private.mail_config where singleton for update;
 if not cfg.enabled or cfg.key_hash is null or p_secret is null or length(p_secret)<40 or encode(sha256(convert_to(p_secret,'UTF8')),'hex')<>cfg.key_hash then raise exception 'Mail unavailable' using errcode='42501';end if;
 if p_action in('status','challenge','verify','disable','route') then
  select chat_id into owned from public.visitors where auth_id=auth.uid();
  if owned is null then raise exception 'Conversation access denied' using errcode='42501';end if;
  select * into contact from devfolio_private.mail_contacts where chat_id=owned for update;
  if p_action='status' then return jsonb_build_object('email',contact.email,'verified',coalesce(contact.verified,false),'consent',coalesce(contact.consent,false));end if;
  if p_action='route' then
   site:=p_payload->>'site';
   if site is null or site not in('https://devfolio-rv-caleb-v3.vercel.app/','https://klab.nullorigin.tech/')then raise exception 'Invalid conversation origin';end if;
   update devfolio_private.mail_contacts c set site=p_payload->>'site'where c.chat_id=owned;
   -- Freeze a delivery once attempted so provider idempotency always sees identical content.
   update devfolio_private.mail_jobs j set site=p_payload->>'site'where j.chat_id=owned and j.kind='ack'and j.state='pending'and j.attempts=0;
   return '{}';
  end if;
  if p_action='disable' then
   update devfolio_private.mail_contacts set consent=false,code_hash=null where chat_id=owned;
   update devfolio_private.mail_jobs set state='cancelled'where chat_id=owned and kind='ack' and state='pending';
   return '{"disabled":true}';
  end if;
  email:=lower(btrim(p_payload->>'email')); code_hash:=p_payload->>'code_hash';
  if email is null or code_hash is null or length(email)>254 or email!~'^[^[:space:]<>@,]+@[^[:space:]<>@,]+\.[^[:space:]<>@,]+$' or code_hash!~'^[a-f0-9]{64}$'then raise exception 'Invalid email request';end if;
  if p_action='challenge' then
   site:=p_payload->>'site';
   if site is null or site not in('https://devfolio-rv-caleb-v3.vercel.app/','https://klab.nullorigin.tech/')then raise exception 'Invalid conversation origin';end if;
   if cfg.qa_recipient is not null and email<>cfg.qa_recipient then raise exception 'QA delivery is restricted';end if;
   if contact.last_request>now()-interval '60 seconds' then return '{"limited":true}';end if;
   if (select count(*)from devfolio_private.mail_requests where created_at>now()-interval '1 hour')>=20 or
      (select count(*)from devfolio_private.mail_requests where created_at>now()-interval '1 hour' and (user_id=auth.uid() or email_hash=encode(sha256(convert_to(email,'UTF8')),'hex')))>=3 then return '{"limited":true}';end if;
   insert into devfolio_private.mail_requests(email_hash,user_id)values(encode(sha256(convert_to(email,'UTF8')),'hex'),auth.uid());
   insert into devfolio_private.mail_contacts(chat_id,email,site,code_hash,expires_at,consent)values(owned,email,site,code_hash,now()+interval '10 minutes',true)
   on conflict(chat_id)do update set email=excluded.email,site=excluded.site,code_hash=excluded.code_hash,expires_at=excluded.expires_at,attempts=0,verified=false,consent=true,last_request=now();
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
