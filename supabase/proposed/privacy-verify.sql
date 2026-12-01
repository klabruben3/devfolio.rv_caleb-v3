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
