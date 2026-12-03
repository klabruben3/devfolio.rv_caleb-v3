import test from'node:test';import assert from'node:assert/strict';import{mergeChatRow,unreadChatCount}from'../lib/chat-state.ts';
test('unread badge follows current rows without requiring old realtime fields; duplicate and late events do not corrupt it',()=>{
 let rows=[{id:'qa',admin_read:true}];assert.equal(unreadChatCount(rows),0);
 rows=mergeChatRow(rows,{id:'qa',admin_read:false});assert.equal(unreadChatCount(rows),1);
 rows=mergeChatRow(rows,{id:'qa',admin_read:false});assert.equal(unreadChatCount(rows),1);
 rows=mergeChatRow(rows,{id:'qa',admin_read:true},true);assert.equal(unreadChatCount(rows),1);assert.equal(rows.length,1);
 rows=mergeChatRow(rows,{id:'qa',admin_read:true});assert.equal(unreadChatCount(rows),0);
 assert.equal(unreadChatCount(null),null);
});
