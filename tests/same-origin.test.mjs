import test from'node:test';import assert from'node:assert/strict';import{sameOriginRequest,conversationMailSite}from'../lib/same-origin.ts';
test('actual Host is checked behind Next internal localhost; foreign and missing origins remain denied',()=>{
 const r=(origin,host='127.0.0.1:3107',proto='http')=>new Request('http://localhost:3107/api/chat-mail',{headers:{...(origin?{Origin:origin}:{}),Host:host,'x-forwarded-proto':proto}});
 assert.equal(sameOriginRequest(r('http://127.0.0.1:3107')),true);
 assert.equal(sameOriginRequest(r('https://klab.nullorigin.tech','klab.nullorigin.tech','https')),true);
 assert.equal(sameOriginRequest(r('https://evil.test')),false);assert.equal(sameOriginRequest(r(null)),false);
 assert.equal(sameOriginRequest(r('http://127.0.0.1:3107','evil.test@127.0.0.1:3107')),false);
 assert.equal(conversationMailSite(r('https://klab.nullorigin.tech'),'https://devfolio-rv-caleb-v3.vercel.app/'),'https://klab.nullorigin.tech/');
 assert.equal(conversationMailSite(r('https://evil.test'),'https://devfolio-rv-caleb-v3.vercel.app/'),'https://devfolio-rv-caleb-v3.vercel.app/');
});
