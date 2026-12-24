import {test} from 'node:test';import assert from 'node:assert/strict';
import {newRoom,joinRoom,startRoom,submitMove,advanceRoom,snapshot,closeDisconnectedRoom} from './room.mjs';
const lobby=()=>{const r=newRoom();for(let i=0;i<4;i++){joinRoom(r,'token'+i,'Player '+i,1000);r.seats[i].ready=true;}return r;};
test('Four distinct seats, rejoin identity, full-room rejection',()=>{const r=lobby();assert.equal(joinRoom(r,'token2','Changed',1001),2);assert.equal(r.seats[2].name,'Player 2');assert.throws(()=>joinRoom(r,'extra','Extra',1001),/four/);});
test('Only host starts; four ready connected players required',()=>{const r=lobby();assert.throws(()=>startRoom(r,1,1001),/host/);r.seats[3].ready=false;assert.throws(()=>startRoom(r,0,1001),/ready/);r.seats[3].ready=true;startRoom(r,0,1001);assert.equal(r.game.players.length,4);assert.equal(r.deadline,13001);});
test('Move validation rejects stale, invalid, premature and eliminated inputs',()=>{const r=lobby();startRoom(r,0,1000);assert.throws(()=>submitMove(r,0,2,{x:2,y:2},1001),/closed/);assert.throws(()=>submitMove(r,0,1,{x:14,y:4},1001),/range/);assert.throws(()=>submitMove(r,0,1,{x:2.1,y:2},1001),/range/);assert.throws(()=>submitMove(r,0,1,{x:2,y:2},13000),/closed/);r.game.players[0].hp=0;assert.throws(()=>submitMove(r,0,1,{x:2,y:2},1001),/cannot/);});
test('Server waits for all human orders then resolves once, keeping selections private',()=>{const r=lobby();startRoom(r,0,1000);r.game.board=r.game.board.map(row=>row.map(()=> 'empty'));for(let i=0;i<3;i++)submitMove(r,i,1,{x:r.game.players[i].x,y:3},1001);assert.equal(advanceRoom(r,1001),false);const view=snapshot(r,0,1001);assert.equal(view.orders,undefined);assert.equal(view.seats[1].token,undefined);assert.deepEqual(view.ownMove,{x:2,y:3});submitMove(r,3,1,{x:12,y:3},1001);assert.equal(advanceRoom(r,1001),true);assert.equal(r.game.round,2);assert.ok(r.game.players.every(p=>p.y===3));assert.equal(advanceRoom(r,1001),false);});
test('Timeout uses current key for absent players; frozen human cannot select another key',()=>{const r=lobby();startRoom(r,0,1000);r.game.board=r.game.board.map(row=>row.map(()=> 'empty'));r.game.players[1].frozen=1;assert.throws(()=>submitMove(r,1,1,{x:6,y:2},1001),/range/);assert.equal(advanceRoom(r,r.deadline),true);assert.deepEqual(r.game.players.map(p=>[p.x,p.y]),[[2,2],[5,2],[9,2],[12,2]]);});
test('Online match continues after seat zero is eliminated; only last survivor wins',()=>{const r=lobby();startRoom(r,0,1000);r.game.board=r.game.board.map(row=>row.map(()=> 'empty'));r.game.players[0].hp=0;advanceRoom(r,r.deadline);assert.equal(r.game.over,false);r.game.players[1].hp=0;r.game.players[2].hp=0;advanceRoom(r,r.deadline);assert.equal(r.game.over,true);assert.equal(r.game.winner,'Player 3');});
test('Hidden rival coordinates are redacted without hiding the local jelly',()=>{const r=lobby();startRoom(r,0,1000);r.game.players[0].invisible=3;r.game.players[1].invisible=3;const view=snapshot(r,0);assert.equal(view.game.players[0].x,2);assert.equal(view.game.players[1].x,-1);assert.equal(r.game.players[1].x,5);});
test('Invisible opponents stay hidden through events, teleports and named attacks',()=>{
 const r=lobby();startRoom(r,0,1000);r.game.board=r.game.board.map(row=>row.map(()=> 'empty'));
 Object.assign(r.game.players[1],{invisible:3,x:5,y:2});r.game.board[1][5]='teleport';
 for(let i=0;i<4;i++)submitMove(r,i,1,{x:r.game.players[i].x,y:r.game.players[i].y},1001);
 assert.equal(advanceRoom(r,1001),true);
 const view=snapshot(r,0,2000),self=snapshot(r,1,2000);
 assert.equal(view.game.players[1].x,-1);assert.equal(self.game.players[1].x,r.game.players[1].x);
 assert.ok(view.game.events.every(event=>!event.includes('Player 1')));
 assert.ok(view.game.events.some(event=>event.includes('An invisible jelly teleported.')));
 assert.ok(!view.game.effects?.some(effect=>effect.type==='teleport'||effect.player===1));
 assert.ok(self.game.effects.some(effect=>effect.type==='teleport'&&effect.player===1));
 assert.equal(view.turns.length,1);assert.equal(view.turns[0].players[1].x,-1);
});
test('A locked jump cannot be replaced before the turn resolves',()=>{
 const r=lobby();startRoom(r,0,1000);submitMove(r,0,1,{x:2,y:2},1001);
 assert.throws(()=>submitMove(r,0,1,{x:3,y:2},1002),/already locked/);
 assert.deepEqual(r.orders[0],{x:2,y:2});
});
test('Resolved turns stay available for clients that missed a poll',()=>{
 const r=lobby();startRoom(r,0,1000);r.game.board=r.game.board.map(row=>row.map(()=> 'empty'));
 advanceRoom(r,r.deadline);const first=r.game.round;advanceRoom(r,r.deadline);
 const view=snapshot(r,0,r.opensAt);assert.deepEqual(view.turns.map(turn=>turn.round),[first,r.game.round]);
 assert.ok(r.opensAt>=r.deadline-12000);assert.equal(r.deadline,r.opensAt+12000);
});
test('Disconnect close ends the match without inventing a winner',()=>{
 const r=lobby();startRoom(r,0,1000);assert.equal(closeDisconnectedRoom(r),true);
 assert.equal(r.game.over,true);assert.equal(r.game.winner,null);assert.equal(r.seats[0].ready,false);
});
test('Disconnected lobby seat can be reclaimed, active-game session can rejoin',()=>{const r=lobby();r.seats[2].seen=0;assert.equal(joinRoom(r,'replacement','New',61001),0);const match=lobby();startRoom(match,0,1000);assert.equal(joinRoom(match,'token2','ignored',99999),2);assert.throws(()=>joinRoom(match,'new','New',99999),/started/);});
