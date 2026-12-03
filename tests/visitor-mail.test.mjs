import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs/promises';import {createRequire}from'node:module';import{createHash}from'node:crypto';
import{emailCodeHash,mailDelivery}from'../lib/visitor-mail.ts';
const {PGlite}=createRequire(new URL('../../founder-test-tools/package.json',import.meta.url))('@electric-sql/pglite');
const secret='fixture-only-server-capability-0000000000000000000000000000',owner='11111111-1111-4111-8111-111111111111',alice='11111111-1111-4111-8111-111111111112',bob='11111111-1111-4111-8111-111111111113',chat='22222222-2222-4222-8222-222222222222',other='22222222-2222-4222-8222-222222222223';
test('email code is bound to user, address and server secret; delivery is plain text with a fixed friendly sender',()=>{
 const hash=emailCodeHash(secret,alice,'owner@example.test','123456');assert.equal(hash.length,64);assert.notEqual(hash,emailCodeHash(secret,bob,'owner@example.test','123456'));assert.notEqual(hash,emailCodeHash(secret,alice,'other@example.test','123456'));
 const d=mailDelivery({kind:'ack',recipient:'owner@example.test',message:'<script>private</script>'},'Ruben Caleb <notice@example.test>','support@example.test','https://devfolio-rv-caleb-v3.vercel.app/');assert.equal(d.from,'Ruben Caleb <notice@example.test>');assert.deepEqual(d.to,['owner@example.test']);assert.match(d.text,/currently offline/);assert.ok(!d.text.includes('private'));assert.ok(!('html'in d));assert.ok(!d.text.includes('?token='));
});
test('isolated PostgreSQL: verified consent, secret/ownership gates, dedupe, presence, cancellation and delivery leases',{timeout:120000},async()=>{
 const db=new PGlite();const assertions=[];const check=(name,value)=>{assert.ok(value,name);assertions.push(name)};
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;grant usage on schema public,auth to anon,authenticated,service_role;
 create function auth.uid()returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create schema devfolio_private;create table devfolio_private.settings(singleton boolean primary key default true,owner_id uuid);insert into devfolio_private.settings values(true,'${owner}');
 create table public.chats(id uuid primary key default gen_random_uuid(),visitor text not null,last_message text,updated_at timestamptz not null default now(),visitor_read boolean not null default true,admin_read boolean not null default true);
 create table public.visitors(id uuid primary key default gen_random_uuid(),auth_id uuid unique not null,chat_id uuid unique references public.chats(id),name text not null,email text);
 create table public.messages(id uuid primary key default gen_random_uuid(),chat_id uuid references public.chats(id),"from" text check("from"in('visitor','admin')),sender text not null,text text not null,time timestamptz not null default now());
 alter table public.chats enable row level security;alter table public.visitors enable row level security;alter table public.messages enable row level security;
 grant all on public.chats,public.visitors,public.messages to anon,authenticated,service_role;
 create policy existing on public.chats for all using(true)with check(true);create policy existing on public.visitors for all using(true)with check(true);create policy existing on public.messages for all using(true)with check(true);create policy "admin full access on messages"on public.messages for all using(auth.uid()='${owner}'::uuid)with check(auth.uid()='${owner}'::uuid);`);
 await db.exec(await fs.readFile(new URL('../supabase/proposed/privacy-hardening.sql',import.meta.url),'utf8'));
 await db.exec(await fs.readFile(new URL('../supabase/proposed/verified-chat-mail.sql',import.meta.url),'utf8'));
 await db.exec(await fs.readFile(new URL('../supabase/proposed/mail-conversation-origin.sql',import.meta.url),'utf8'));
 await db.query('update devfolio_private.mail_config set enabled=true,key_hash=$1,owner_email=$2,qa_recipient=$2',[createHash('sha256').update(secret).digest('hex'),'owner@example.test']);
 async function actor(id,role='authenticated'){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role '+role)}
 async function rpc(action,payload={},key=secret){return(await db.query('select public.devfolio_mail($1,$2,$3)as result',[action,key,payload])).rows[0].result}
 async function root(sql,args=[]){await actor('','postgres');return(await db.query(sql,args)).rows}
 async function message(text){await db.query('insert into public.messages(chat_id,"from",sender,text)values($1,$2,$3,$4)',[chat,'visitor','Fixture visitor',text])}
 await actor(alice);await db.query('insert into public.chats(id,visitor)values($1,$2)',[chat,'Fixture Alice']);await db.query('insert into public.visitors(auth_id,chat_id,name,email)values($1,$2,$3,$4)',[alice,chat,'Fixture Alice','unverified@example.test']);
 await actor(bob);await db.query('insert into public.chats(id,visitor)values($1,$2)',[other,'Fixture Bob']);await db.query('insert into public.visitors(auth_id,chat_id,name)values($1,$2,$3)',[bob,other,'Fixture Bob']);
 await actor(alice);await assert.rejects(()=>rpc('status',{},'wrong'));await assert.rejects(()=>db.query('select * from devfolio_private.mail_contacts'));check('browser cannot read private mail data or omit server capability',true);
 await message('First saved message');await message('Second saved message');
 let jobs=await root('select *from devfolio_private.mail_jobs');check('offline messages deduplicate owner notice and never use legacy unverified contact',jobs.length===1&&jobs[0].kind==='owner');
 await actor(alice);const hash=emailCodeHash(secret,alice,'owner@example.test','123456');check('code request accepted for owned chat',(await rpc('challenge',{email:'owner@example.test',site:'https://devfolio-rv-caleb-v3.vercel.app/',code_hash:hash})).challenge);
 check('resending within 60 seconds is limited',(await rpc('challenge',{email:'owner@example.test',site:'https://devfolio-rv-caleb-v3.vercel.app/',code_hash:hash})).limited);
 for(let n=0;n<5;n++)check('incorrect code attempt '+n+' denied',!(await rpc('verify',{email:'owner@example.test',code_hash:'a'.repeat(64)})).verified);
 check('five failed attempts lock the code',!(await rpc('verify',{email:'owner@example.test',site:'https://devfolio-rv-caleb-v3.vercel.app/',code_hash:hash})).verified);
 await root("update devfolio_private.mail_contacts set last_request=now()-interval '2 minutes'");await actor(alice);await rpc('challenge',{email:'owner@example.test',site:'https://devfolio-rv-caleb-v3.vercel.app/',code_hash:hash});
 check('matching verified email and consent accepted',(await rpc('verify',{email:'owner@example.test',site:'https://devfolio-rv-caleb-v3.vercel.app/',code_hash:hash})).verified);
 await rpc('route',{site:'https://klab.nullorigin.tech/'});
 await assert.rejects(()=>rpc('route',{site:'https://evil.test/'}));
 check('code cannot be replayed',!(await rpc('verify',{email:'owner@example.test',site:'https://devfolio-rv-caleb-v3.vercel.app/',code_hash:hash})).verified);
 jobs=await root('select *from devfolio_private.mail_jobs');check('acknowledgement only queued after verification',jobs.length===2&&jobs.some(j=>j.kind==='ack'&&j.site==='https://klab.nullorigin.tech/'));
 await actor('','anon');await assert.rejects(()=>rpc('status'));const job=await rpc('claim');check('worker acquires a lease',!!job.lease);await rpc('finish',{id:job.id,lease:owner,state:'sent',provider_id:'wrong-lease'});
 check('stale lease cannot settle a job',(await root('select state from devfolio_private.mail_jobs where id=$1',[job.id]))[0].state==='pending');
 await actor('','anon');await rpc('finish',{id:job.id,lease:job.lease,state:'sent',provider_id:'fixture-provider'});
 await actor(alice);await rpc('disable');check('unsubscribe does not delete saved messages',(await db.query('select *from public.messages where chat_id=$1',[chat])).rows.length===2);
 check('unsubscribe cancels pending receipt',(await root("select state from devfolio_private.mail_jobs where kind='ack'"))[0].state==='cancelled');
 await actor(bob);await assert.rejects(()=>db.query('select public.devfolio_mail_presence($1,true)',[bob]));check('guest cannot impersonate owner presence',true);
 await actor(owner);await db.query('select public.devfolio_mail_presence($1,true)',[owner]);await db.query('update public.chats set admin_read=true where id=$1',[chat]);
 await actor(alice);await message('Online owner message');check('fresh owner heartbeat suppresses offline mail',(await root('select *from devfolio_private.mail_jobs')).length===2);
 await root("update devfolio_private.mail_presence set expires_at=now()-interval '1 minute'");await actor(alice);await message('Owner heartbeat expired');check('expired heartbeat permits a new unread batch',(await root('select *from devfolio_private.mail_jobs')).length===3);
 await actor(owner);await db.query('update public.chats set admin_read=true where id=$1',[chat]);check('owner read cancels pending notices',(await root("select count(*)as n from devfolio_private.mail_jobs where state='pending'"))[0].n===0);
 console.log('Verified mail database assertions: '+assertions.length);
 }finally{await db.close()}
});
