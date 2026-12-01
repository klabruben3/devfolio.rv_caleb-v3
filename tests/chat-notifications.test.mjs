import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createRequire}from'node:module';
import {notificationConfig,runNotifications,alertDelivery}from'../lib/chat-notify.ts';
const req=createRequire(new URL('../../founder-test-tools/package.json',import.meta.url));const {PGlite}=req('@electric-sql/pglite');
const config={enabled:true,from:'Gallery <notice@example.test>',to:'owner@example.test',inbox:'https://klab.nullorigin.tech/#inbox',apiKey:'mock-only'};
test('production is off by default; notification recipient and inbox cannot come from a visitor',()=>{
 assert.equal(notificationConfig({}),null);assert.throws(()=>notificationConfig({DEVFOLIO_CHAT_EMAIL_ENABLED:'true'}));
 assert.throws(()=>notificationConfig({DEVFOLIO_CHAT_EMAIL_ENABLED:'true',DEVFOLIO_NOTIFY_FROM:config.from,DEVFOLIO_NOTIFY_TO:config.to,RESEND_API_KEY:'mock',DEVFOLIO_NOTIFY_INBOX_URL:'https://other.test/?token=private'}));
 const d=alertDelivery({message:'<script>alert(1)</script>\nTo: stranger@example.test'},config);assert.deepEqual(d.to,['owner@example.test']);assert.ok(!('html'in d));assert.ok(d.text.includes('<script>'));assert.ok(d.text.includes('#inbox'));assert.ok(!new URL(config.inbox).search);
});
test('disabled worker never touches storage or provider',async()=>{let touched=false;const r=await runNotifications({store:{claim(){touched=true;}},config:null,send(){touched=true;}});assert.equal(touched,false);assert.equal(r.processed,0);});
test('retry expiry blocks automatic sends beyond the provider idempotency window',async()=>{let state,sends=0,n=0;await runNotifications({config,store:{claim:async()=>n++?null:{id:'old',created_at:new Date(Date.now()-24*3600000).toISOString()},finish:async(j,s)=>state=s},send:async()=>sends++});assert.equal(state,'blocked');assert.equal(sends,0);});
test('an account/payment-required provider response stops the batch',async()=>{let n=0,state;const r=await runNotifications({config,store:{claim:async()=>({id:String(n++),created_at:new Date().toISOString(),message:'Fictional test',delivery:null}),prepare:async(j,d)=>d,finish:async(j,s)=>state=s},send:async()=>({ok:false,status:402})});assert.equal(r.blocked,true);assert.equal(n,1);assert.equal(state,'blocked');});
test('real isolated Postgres: ownership, online/stale presence, durable queue, concurrency, retries and unread batches',{timeout:120000},async()=>{
 const db=new PGlite();const owner='11111111-1111-4111-8111-111111111111',alice='11111111-1111-4111-8111-111111111112',bob='11111111-1111-4111-8111-111111111113',chat='22222222-2222-4222-8222-222222222222',other='22222222-2222-4222-8222-222222222223';
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;grant usage on schema public,auth to anon,authenticated,service_role;
 create function auth.uid()returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table public.chats(id uuid primary key default gen_random_uuid(),visitor text not null,last_message text,updated_at timestamptz not null default now(),visitor_read boolean not null default true,admin_read boolean not null default true);
 create table public.visitors(id uuid primary key default gen_random_uuid(),auth_id uuid unique not null,chat_id uuid unique references public.chats(id),name text not null,email text);
 create table public.messages(id uuid primary key default gen_random_uuid(),chat_id uuid references public.chats(id),"from" text check("from"in('visitor','admin')),sender text not null,text text not null,time timestamptz not null default now());
 alter table public.chats enable row level security;alter table public.visitors enable row level security;alter table public.messages enable row level security;
 grant all on public.chats,public.visitors,public.messages to anon,authenticated,service_role;
 create policy existing on public.chats for all using(true)with check(true);create policy existing on public.visitors for all using(true)with check(true);create policy existing on public.messages for all using(true)with check(true);create policy "admin full access on messages"on public.messages for all using(auth.uid()='${owner}'::uuid)with check(auth.uid()='${owner}'::uuid);`);
 await db.exec(await fs.readFile(new URL('../supabase/proposed/offline-notifications.sql',import.meta.url),'utf8'));
 await db.query('update devfolio_private.settings set owner_id=$1,enabled=true,enabled_at=now()',[bob]);
 const privacy=await fs.readFile(new URL('../supabase/proposed/privacy-hardening.sql',import.meta.url),'utf8');await assert.rejects(()=>db.exec(privacy),/Configured owner must match/);
 await db.query('update devfolio_private.settings set owner_id=$1',[owner]);await db.exec(privacy);
 async function actor(id,role='authenticated'){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role '+role);}
 async function one(sql,args=[]){return(await db.query(sql,args)).rows[0];}
 async function message(text,from='visitor'){return db.query('insert into public.messages(chat_id,"from",sender,text)values($1,$2,$3,$4)returning id',[chat,from,'Fictional visitor',text]);}
 await actor(alice);await db.query('insert into public.chats(id,visitor)values($1,$2)',[chat,'Willow fictional']);await db.query('insert into public.visitors(auth_id,chat_id,name)values($1,$2,$3)',[alice,chat,'Willow fictional']);
 await actor(bob);await db.query('insert into public.chats(id,visitor)values($1,$2)',[other,'Another fictional']);await db.query('insert into public.visitors(auth_id,chat_id,name)values($1,$2,$3)',[bob,other,'Another fictional']);assert.equal((await db.query('select * from public.visitors')).rows.length,1);assert.equal((await db.query('select * from public.chats where id=$1',[chat])).rows.length,0);
 await assert.rejects(()=>db.query('insert into public.messages(chat_id,"from",sender,text)values($1,$2,$3,$4)',[chat,'visitor','Spoof','Denied']));
 await assert.rejects(()=>db.query('select public.devfolio_owner_heartbeat($1,$2,true)',[owner,owner]));
 await actor('', 'anon');await assert.rejects(()=>db.query('select * from public.visitors'));await assert.rejects(()=>db.query('select * from public.chats'));
 await actor(alice);await assert.rejects(()=>message('Not an owner','admin'));await Promise.all([message('First fictional message <b>plain text</b>'),message('Second line'),message('Third line')]);await assert.rejects(()=>db.query('update public.chats set admin_read=true where id=$1',[chat]));
 await actor(owner);assert.equal((await db.query('select * from public.visitors')).rows.length,2);assert.equal((await db.query('select * from public.messages')).rows.length,3);
 await actor(owner,'service_role');assert.equal(Number((await one('select count(*)n from devfolio_private.alerts')).n),1);
 const store={claim:async()=>(await one('select public.devfolio_claim_alert()j')).j,prepare:async(j,d)=>(await one('select public.devfolio_prepare_alert($1,$2,$3)j',[j.id,j.lease,JSON.stringify(d)])).j,finish:async(j,s,id)=>{await db.query('select public.devfolio_finish_alert($1,$2,$3,$4)',[j.id,j.lease,s,id||null]);}};
 const claimed=await Promise.all([store.claim(),store.claim()]);assert.equal(claimed.filter(Boolean).length,1);await db.exec("update devfolio_private.alerts set lease_until=now()-interval '1 second'");
 const accepted=new Map();let delivered=0,attempts=0;
 const send=async(d,key)=>{attempts++;if(!accepted.has(key)){accepted.set(key,JSON.stringify(d));delivered++;throw Error('Accepted but response lost');}assert.equal(accepted.get(key),JSON.stringify(d));return {ok:true,id:'mock-provider-id',status:200};};
 await runNotifications({store,config,send});assert.equal(Number((await one('select count(*)n from public.messages')).n),3);assert.equal((await one('select state from devfolio_private.alerts')).state,'pending');
 await db.exec("update devfolio_private.alerts set next_attempt_at=now()-interval '1 second'");await Promise.all([runNotifications({store,config,send}),runNotifications({store,config,send})]);assert.equal(delivered,1);assert.equal(attempts,2);assert.equal((await one('select state from devfolio_private.alerts')).state,'sent');
 await actor(alice);await message('Another line in the same unread conversation');await actor(owner,'service_role');assert.equal(Number((await one('select count(*)n from devfolio_private.alerts')).n),1);
 await actor(owner);await db.query('update public.chats set admin_read=true where id=$1',[chat]);await actor(owner,'service_role');await db.query('select public.devfolio_owner_heartbeat($1,$2,true)',[owner,owner]);
 await actor(alice);await message('Owner is online');await actor(owner,'service_role');assert.equal(Number((await one('select count(*)n from devfolio_private.alerts')).n),1);await db.exec("update devfolio_private.owner_sessions set expires_at=now()-interval '1 second'");
 await actor(alice);await message('Stale owner session counts as offline');await actor(owner,'service_role');assert.equal(Number((await one('select count(*)n from devfolio_private.alerts')).n),2);
 await actor(owner);await db.query('update public.chats set admin_read=true where id=$1',[chat]);await actor(owner,'service_role');assert.equal((await one("select state from devfolio_private.alerts where epoch=1")).state,'cancelled');
 await actor(alice);await message('New unread batch');await actor(owner,'service_role');await db.exec("update devfolio_private.alerts set created_at=now()-interval '24 hours' where state='pending'");assert.equal(await store.claim(),null);assert.equal((await one("select state from devfolio_private.alerts where epoch=2")).state,'blocked');
  await actor(alice);for(let n=0;n<3;n++)await message('Rate-limit test '+n);await assert.rejects(()=>message('Above the ten-message allowance'));
  await actor(owner,'service_role');await db.exec("insert into devfolio_private.alerts(chat_id,epoch,message,state,first_attempt_at)select 'quota-fixture',n,'Fictional quota row','blocked',now()from generate_series(1,20)n;insert into devfolio_private.alerts(chat_id,epoch,message)values('"+chat+"',3,'Hourly quota pending')");assert.equal(await store.claim(),null);
 }finally{await db.close();}
});
