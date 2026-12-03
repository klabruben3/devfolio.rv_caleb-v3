import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';import {createRequire}from'node:module';
import {sameOriginRequest}from'../lib/same-origin.ts';
const require=createRequire(import.meta.url),ts=require('typescript'),crypto=require('node:crypto');
const owner='11111111-1111-4111-8111-111111111111',session='22222222-2222-4222-8222-222222222222';
async function fixture(name,{user={id:owner,is_anonymous:false},enabled=true,authError=null}={}) {
 const calls=[];const source=await fs.readFile(new URL('../app/api/notifications/'+name+'/route.ts',import.meta.url),'utf8');
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const exports={};const mocks={
  '@/lib/same-origin':{sameOriginRequest},
  '@supabase/supabase-js':{createClient:()=>({auth:{getUser:async()=>{calls.push('verify-user');return {data:{user},error:authError};}}})},
  '@/lib/notification-server':{notificationDatabase:()=>({rpc:async(name,args)=>{calls.push({name,args});return {error:null};}}),alertStore:()=>{calls.push('storage');return{};}},
  '@/lib/chat-notify':{notificationConfig:()=>({apiKey:'mock'}),runNotifications:async()=>{calls.push('worker');return {processed:0};}},
  'node:crypto':crypto,
 };
 vm.runInNewContext(code,{exports,require:n=>{if(!(n in mocks))throw Error('Unexpected import '+n);return mocks[n];},process:{env:{DEVFOLIO_CHAT_EMAIL_ENABLED:enabled?'true':'false',DEVFOLIO_OWNER_USER_ID:owner,NEXT_PUBLIC_SUPABASE_URL:'https://review.invalid',NEXT_PUBLIC_SUPABASE_ANON_KEY:'mock',DEVFOLIO_NOTIFY_WORKER_SECRET:'worker-mock-secret'}},Buffer,URL,Response,AbortSignal,fetch:()=>{throw Error('No real email allowed');}});
 return {post:exports.POST,calls};
}
const jwt='header.'+Buffer.from(JSON.stringify({session_id:session})).toString('base64url')+'.signature';
const request=(body={online:true},extra={})=>new Request('https://klab.nullorigin.tech/api/notifications/presence',{method:'POST',headers:{origin:'https://klab.nullorigin.tech',authorization:'Bearer '+jwt,'content-type':'application/json',...extra},body:JSON.stringify(body)});
test('notification endpoints are inert when disabled',async()=>{for(const n of ['presence','worker']){const f=await fixture(n,{enabled:false});assert.equal((await f.post(request())).status,404);assert.equal(f.calls.length,0);}});
test('presence rejects visitor, unrelated account, stale authentication and foreign origin before writing',async()=>{
 for(const opts of [{user:{id:owner,is_anonymous:true}},{user:{id:'unrelated',is_anonymous:false}},{user:null,authError:{message:'expired'}}]){const f=await fixture('presence',opts);assert.equal((await f.post(request())).status,403);assert.equal(f.calls.filter(c=>typeof c==='object').length,0);}
 const f=await fixture('presence');assert.equal((await f.post(request({}, {origin:'https://other.invalid'}))).status,403);assert.equal(f.calls.length,0);
});
test('verified owner heartbeat uses the validated session, never a body-supplied owner or session',async()=>{
 const f=await fixture('presence');assert.equal((await f.post(request({online:true,owner:'attacker',session:'attacker'}))).status,204);const call=f.calls.find(c=>typeof c==='object');assert.equal(call.name,'devfolio_owner_heartbeat');assert.equal(call.args.p_owner,owner);assert.equal(call.args.p_session,session);assert.equal(call.args.p_online,true);
});
test('oversized or malformed presence cannot mutate the owner session',async()=>{const f=await fixture('presence');assert.equal((await f.post(request({online:true},{'content-length':'4096'}))).status,403);assert.equal(f.calls.length,0);const g=await fixture('presence');assert.equal((await g.post(request({online:'true'}))).status,400);assert.equal(g.calls.filter(c=>typeof c==='object').length,0);});
test('worker requires its server-side credential before accessing any queued message',async()=>{const f=await fixture('worker');assert.equal((await f.post(request())).status,401);assert.equal(f.calls.length,0);const req=new Request('https://klab.nullorigin.tech/api/notifications/worker',{method:'POST',headers:{authorization:'Bearer worker-mock-secret'}});assert.equal((await f.post(req)).status,200);assert.ok(f.calls.includes('worker'));});
