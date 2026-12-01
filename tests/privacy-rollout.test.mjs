import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
const require = createRequire(new URL('../../founder-test-tools/package.json', import.meta.url));
const {PGlite} = require('@electric-sql/pglite');
const owner = '11111111-1111-4111-8111-111111111111';
const visitor = '11111111-1111-4111-8111-111111111112';
const chat = '22222222-2222-4222-8222-222222222222';
const sql = name => fs.readFile(new URL('../supabase/proposed/' + name + '.sql', import.meta.url), 'utf8');
test('privacy-only rollout preserves real policy semantics and existing conversations without enabling notifications', {timeout: 120000}, async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; grant usage on schema public,auth to anon,authenticated,service_role;
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function auth.role() returns text language sql stable as $$select nullif(current_setting('request.jwt.claim.role',true),'')$$;
      create table auth.users(id uuid primary key,aud text,role text,email text,is_anonymous boolean);
      insert into auth.users(id,is_anonymous) values('${owner}',false),('${visitor}',true);
      create table public.chats(id uuid primary key default gen_random_uuid(),visitor text not null,last_message text,updated_at timestamptz not null default now(),visitor_read boolean not null default true,admin_read boolean not null default true);
      create table public.visitors(id uuid primary key default gen_random_uuid(),auth_id uuid unique not null references auth.users(id)on delete cascade,chat_id uuid unique not null references public.chats(id)on delete cascade,name text not null,email text,phone text,whatsapp boolean default false,created_at timestamptz default now());
      create table public.messages(id uuid primary key default gen_random_uuid(),chat_id uuid not null references public.chats(id)on delete cascade,"from" text not null check("from"in('visitor','admin')),sender text not null,text text not null,time timestamptz not null default now());
      create table public.presence(id text primary key default 'admin',updated_at timestamptz default now(),is_online boolean default false);
      insert into public.presence(id)values('admin');
      alter table public.chats enable row level security; alter table public.visitors enable row level security; alter table public.messages enable row level security; alter table public.presence enable row level security;
      grant all on public.chats,public.visitors,public.messages,public.presence to anon,authenticated,service_role;
      insert into public.chats(id,visitor)values('${chat}','Existing fictional visitor');
      insert into public.visitors(auth_id,chat_id,name)values('${visitor}','${chat}','Existing fictional visitor');
      insert into public.messages(chat_id,"from",sender,text)values('${chat}','visitor','Fictional','Existing fictional message');`);
    const policies = JSON.parse(await fs.readFile(new URL('./fixtures/chat-policy-baseline.json', import.meta.url), 'utf8'));
    const quote = value => '"' + value.replaceAll('"', '""') + '"';
    for (const policy of policies) {
      assert.equal(policy.schemaname, 'public');
      assert.ok(['chats','visitors','messages','presence'].includes(policy.tablename));
      await db.exec(`create policy ${quote(policy.policyname)} on public.${quote(policy.tablename)} for ${policy.cmd} to ${policy.roles.join(',')} ${policy.qual ? 'using (' + policy.qual + ')' : ''} ${policy.with_check ? 'with check (' + policy.with_check + ')' : ''}`);
    }
    await db.exec(await sql('privacy-bootstrap'));
    await db.exec(await sql('privacy-hardening'));
    await db.exec(await sql('privacy-verify'));
    assert.equal((await db.query('select enabled from devfolio_private.settings')).rows[0].enabled, false);
    assert.equal((await db.query('select count(*)::int as n from auth.users')).rows[0].n, 2);
    assert.equal((await db.query('select count(*)::int as n from public.chats')).rows[0].n, 1);
    assert.equal((await db.query('select count(*)::int as n from public.messages')).rows[0].n, 1);
    await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role','authenticated',false)", [visitor]);
    await db.exec('set role authenticated');
    assert.equal((await db.query('select id from public.chats')).rows[0].id, chat);
    assert.equal((await db.query('select text from public.messages')).rows[0].text, 'Existing fictional message');
    await db.exec('reset role');
    assert.equal((await db.query("select count(*)::int as n from pg_trigger where tgname='devfolio_queue_saved_message'")).rows[0].n, 0);
  } finally { await db.close(); }
});
