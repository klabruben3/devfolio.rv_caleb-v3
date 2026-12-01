-- Shared privacy guards: isolated tests and the separately approved privacy-only rollout.
-- Already installed on the hosted Devfolio project; do not reapply there.
-- Fresh isolated databases must bootstrap settings.owner_id to the existing owner first.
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
