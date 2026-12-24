import {test} from 'node:test';import assert from 'node:assert/strict';
import {newRegistry,registerCode,hasCode,CREATE_LIMIT} from './registry.mjs';
test('Created room codes are registered and unknown codes stay closed',()=>{
 const registry=newRegistry();registerCode(registry,'1.1.1.1','abc123abc123',1000);
 assert.equal(hasCode(registry,'abc123abc123',1001),true);assert.equal(hasCode(registry,'ffffffffffff',1001),false);
});
test('Room creation is rate limited per client address',()=>{
 const registry=newRegistry();
 for(let i=0;i<CREATE_LIMIT;i++)registerCode(registry,'9.9.9.9',i.toString(16).padStart(12,'0'),1000+i);
 assert.throws(()=>registerCode(registry,'9.9.9.9','aaaaaaaaaaaa',2000),/Too many/);
 registerCode(registry,'8.8.8.8','bbbbbbbbbbbb',2000);
 assert.equal(hasCode(registry,'bbbbbbbbbbbb',2001),true);
});
