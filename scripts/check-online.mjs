import assert from 'node:assert/strict';
const base=process.argv[2]||'http://127.0.0.1:8787';
const tokens=Array.from({length:5},()=>crypto.randomUUID());
const unknown=await fetch(`${base}/api/rooms/ffffffffffff/join`,{method:'POST',headers:{Authorization:`Bearer ${tokens[0]}`,'Content-Type':'application/json'},body:JSON.stringify({name:'Nope'})});assert.equal(unknown.status,404);
const create=await fetch(`${base}/api/rooms/create`,{method:'POST'});assert.equal(create.status,200);const {code}=await create.json();
async function call(i,action,data){const response=await fetch(`${base}/api/rooms/${code}/${action}`,{method:data===undefined?'GET':'POST',headers:{Authorization:`Bearer ${tokens[i]}`,...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)})});return {status:response.status,data:await response.json()};}
for(let i=0;i<4;i++){const result=await call(i,'join',{name:`Tester ${i+1}`});assert.equal(result.status,200);assert.equal(result.data.slot,i);await call(i,'ready',{ready:true});}
assert.equal((await call(4,'join',{name:'Fifth'})).status,400);
assert.equal((await call(1,'start',{})).status,400);
const started=await call(0,'start',{});assert.equal(started.status,200);assert.equal(started.data.game.round,1);
assert.equal((await call(0,'move',{round:1,target:{x:14,y:4}})).status,400);
assert.equal((await call(0,'move',{round:1,target:{x:started.data.game.players[0].x,y:started.data.game.players[0].y}})).status,200);
assert.equal((await call(0,'move',{round:1,target:{x:started.data.game.players[0].x,y:started.data.game.players[0].y}})).status,400);
for(let i=1;i<4;i++){const p=started.data.game.players[i];const result=await call(i,'move',{round:1,target:{x:p.x,y:p.y}});assert.equal(result.status,200);}
const views=await Promise.all(tokens.slice(0,4).map((_,i)=>call(i,'state')));for(const v of views){assert.equal(v.data.game.round,2);assert.equal(v.data.seats.length,4);assert.ok(v.data.seats.every(s=>!('token' in s)));assert.ok(!('orders' in v.data));}
assert.ok(views.every(v=>v.data.game.events.join('|')===views[0].data.game.events.join('|')));
assert.equal((await call(2,'join',{name:'Returning'})).data.slot,2);
console.log('Four-client integration passed: capacity, ready/start, auth, hidden moves, shared turn, reconnect.');
if(!views[0].data.game.over){await new Promise(resolve=>setTimeout(resolve,Math.max(0,views[0].data.deadline-views[0].data.serverTime)+800));const timed=await call(0,'state');assert.ok(timed.data.game.round>=3);console.log('Server alarm advanced the next turn without submitted moves.');}
const csrf=await fetch(`${base}/api/rooms/create`,{method:'POST',headers:{Origin:'https://invalid.example'}});assert.equal(csrf.status,403);
