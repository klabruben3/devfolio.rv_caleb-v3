import test from'node:test';import assert from'node:assert/strict';import{OLD_PORTFOLIO,recoveryMessageAllowed}from'../lib/guest-recovery.ts';
test('guest recovery requires exact old origin, expected popup and one-time nonce; credentials never appear in a URL',()=>{
 const popup={},nonce='public-random-challenge',data={type:'devfolio-guest-recovery',nonce,access_token:'fixture-token',refresh_token:'fixture-refresh'};
 assert.equal(recoveryMessageAllowed(OLD_PORTFOLIO,popup,popup,nonce,data),true);
 for(const origin of['https://evil.test',OLD_PORTFOLIO+'.evil.test','null'])assert.equal(recoveryMessageAllowed(origin,popup,popup,nonce,data),false);
 assert.equal(recoveryMessageAllowed(OLD_PORTFOLIO,{},popup,nonce,data),false);
 assert.equal(recoveryMessageAllowed(OLD_PORTFOLIO,popup,popup,'different',data),false);
 assert.equal(recoveryMessageAllowed(OLD_PORTFOLIO,popup,popup,nonce,{...data,access_token:'x'.repeat(16000)}),false);
 assert.equal(recoveryMessageAllowed(OLD_PORTFOLIO,popup,popup,nonce,null),false);
});
