import {test} from 'node:test';import assert from 'node:assert/strict';import {createGame,resolve,moves,aiMove,rankFor,turnSeconds,tiles,tileCategory} from './engine.mjs';
const blank=()=>{const g=createGame(()=>0);g.board=g.board.map(r=>r.map(()=> 'empty'));return g;};
test('board shifts before landing; heal is collected from row above',()=>{const g=blank();g.players[0].hp=40;g.board[1][2]='heal';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[0].hp,65);assert.equal(g.board[2][2],'heal');assert.equal(g.round,2);});
test('out-of-range input cannot advance the round',()=>{const g=blank();resolve(g,{x:14,y:4});assert.equal(g.round,1);});
test('mine damages unshielded jelly',()=>{const g=blank();g.board[1][2]='mine';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[0].hp,70);});
test('existing shield blocks mine damage',()=>{const g=blank();g.players[0].shield=3;g.board[1][2]='mine';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[0].hp,100);});
test('elimination ends player match and cannot advance again',()=>{const g=blank();g.players[0].hp=20;g.board[1][2]='mine';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.over,true);const r=g.round;resolve(g,{x:2,y:2});assert.equal(g.round,r);});
test('simulated matches preserve health, surviving positions and unique occupancy',()=>{for(let n=0;n<60;n++){const g=createGame();while(!g.over&&g.round<40){resolve(g,aiMove(g,0),'hard');for(const p of g.players){assert.ok(p.hp>=0&&p.hp<=100);if(p.hp>0)assert.ok(p.x>=0&&p.x<15&&p.y>=0&&p.y<5);}const occupied=g.players.filter(p=>p.hp>0).map(p=>p.x+15*p.y);assert.equal(new Set(occupied).size,occupied.length);}assert.ok(g.round<=40);}});
test('jump buff expands move radius',()=>{const g=blank();const p=g.players[0];p.x=7;assert.equal(moves(p).length,25);p.jump=3;assert.equal(moves(p).length,35);});
test('Super Jelly restores full health',()=>{const g=blank();g.players[0].hp=5;g.board[1][2]='super';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[0].hp,100);});
test('Handbag starts next turn, deals 30 damage for three turns, then expires',()=>{
 const g=blank();g.players[1].x=3;g.players.forEach(p=>p.frozen=1);g.board[1][2]='handbag';
 resolve(g,{x:2,y:2},'easy',()=>0);
 assert.equal(g.players[0].handbag,3);assert.equal(g.players[1].hp,100);
 for(const [charges,hp] of [[2,70],[1,40],[0,10],[0,10]]){
  g.board=g.board.map(r=>r.map(()=>'empty'));g.players.forEach(p=>p.frozen=1);
  resolve(g,{x:2,y:2},'easy',()=>0);
  assert.equal(g.players[0].handbag,charges);assert.equal(g.players[1].hp,hp);
  assert.equal(g.players[2].hp,100);
 }
});
test('Handbags damage invisible rivals in range and reveal them',()=>{
 const g=blank();g.players[0].handbag=3;Object.assign(g.players[1],{x:3,invisible:1});g.players.forEach(p=>p.frozen=1);
 resolve(g,{x:2,y:2},'easy',()=>0);
 assert.equal(g.players[1].hp,70);assert.equal(g.players[1].invisible,0);
 g.players.forEach(p=>p.frozen=1);resolve(g,{x:2,y:2},'easy',()=>0);
 assert.equal(g.players[1].hp,40);
});
test('Freeze holds rivals in place for one jump and expires',()=>{const g=blank();g.board[1][2]='freeze';resolve(g,{x:2,y:2},'easy',()=>0);const rival=g.players[1],pos={x:rival.x,y:rival.y};assert.deepEqual(moves(rival),[pos]);g.board=g.board.map(r=>r.map(()=> 'empty'));resolve(g,{x:2,y:2},'easy',()=>0);assert.deepEqual({x:rival.x,y:rival.y},pos);assert.equal(rival.frozen,0);assert.ok(moves(rival).length>1);});
test('Air Strike bombs damage opponents on their keys, including invisible rivals',()=>{
 for(const invisible of [0,3]){const g=blank();Object.assign(g.players[1],{x:0,y:0,invisible});g.players.forEach(p=>p.frozen=1);g.board[1][2]='air';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[1].hp,0);assert.equal(g.players[1].invisible,0);assert.equal(g.players[2].hp,100);}
});
test('De-Bonus removes existing buffs',()=>{const g=blank();Object.assign(g.players[1],{shield:3,invisible:3,rage:3,jump:4});g.board[1][2]='cleanse';resolve(g,{x:2,y:2},'easy',()=>0);for(const k of ['shield','invisible','rage','jump'])assert.equal(g.players[1][k],0);});
test('Random Drop damages the selected opponent',()=>{const g=blank();g.players[1].x=0;g.players[1].y=0;g.players[1].frozen=1;g.board[1][2]='drop';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[1].hp,75);});
test('Laser animation records its firing position and actual hits',()=>{const g=blank();g.players.forEach(p=>p.frozen=1);g.players[1].x=4;g.players[1].y=2;g.board[1][2]='laser';resolve(g,{x:2,y:2},'easy',()=>0);assert.ok(g.effects.some(e=>e.type==='laser'&&e.x===2&&e.y===2));assert.ok(g.effects.some(e=>e.type==='hit'&&e.x===4&&e.y===2&&e.damage===25));});
test('Handbag animation accompanies the area swing and shield blocks',()=>{const g=blank();g.players.forEach(p=>p.frozen=1);g.players[0].handbag=1;Object.assign(g.players[1],{x:3,y:2,shield:2});resolve(g,{x:2,y:2},'easy',()=>0);assert.ok(g.effects.some(e=>e.type==='handbag'&&e.x===2));assert.ok(g.effects.some(e=>e.type==='hit'&&e.x===3&&e.blocked&&e.damage===0));assert.equal(g.players[1].hp,100);});
test('Shield blocks Jelly Off damage and displacement stays on board',()=>{for(const shield of [0,2]){const g=blank();g.players.forEach(p=>p.frozen=1);Object.assign(g.players[1],{x:2,y:2});g.players[0].shield=shield;resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[0].hp,shield?100:85);assert.notDeepEqual(g.landings[0],g.landings[1]);assert.ok(g.players.every(p=>p.x>=0&&p.x<15&&p.y>=0&&p.y<5));}});
test('Random Drop selects an opponent even when all are invisible',()=>{const g=blank();g.players.forEach(p=>p.frozen=1);g.players.slice(1).forEach(p=>p.invisible=3);g.board[1][2]='drop';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[0].hp,100);assert.equal(g.players[1].hp,75);assert.equal(g.players[1].invisible,0);});
test('Frozen rival cannot teleport',()=>{const g=blank();g.players.forEach(p=>p.frozen=1);g.players[1].frozen=2;g.board[1][5]='teleport';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[1].x,5);assert.equal(g.players[1].y,2);assert.equal(g.players[1].frozen,1);});
test('Strike hits rivals in the row and the column, and misses diagonals',()=>{const g=blank();g.players.forEach(p=>p.frozen=1);Object.assign(g.players[1],{x:7,y:2});Object.assign(g.players[2],{x:2,y:4});Object.assign(g.players[3],{x:4,y:4});g.board[1][2]='laser';resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[0].hp,100);assert.equal(g.players[1].hp,75);assert.equal(g.players[2].hp,75);assert.equal(g.players[3].hp,100);assert.ok(g.events.includes("Amber −25 HP from You's Strike"));});
test('Blast distance falloff and Rage multiply each hit',()=>{for(const rage of [0,3]){const g=blank();g.players.forEach(p=>p.frozen=1);g.players[0].rage=rage;for(let i=1;i<4;i++)Object.assign(g.players[i],{x:2+i,y:2});g.board[1][2]='blast';resolve(g,{x:2,y:2},'easy',()=>0);assert.deepEqual(g.players.slice(1).map(p=>p.hp),rage?[20,40,60]:[60,70,80]);assert.equal(g.players[0].hp,100);assert.ok(g.events.every(event=>!event.startsWith('You −')));}});
test('Blast, Nuke and Air Strike never damage the jelly that set them off',()=>{
 const blast=blank();blast.players.forEach(p=>p.frozen=1);blast.players[1].x=3;blast.players[1].y=2;blast.board[1][2]='blast';
 resolve(blast,{x:2,y:2},'easy',()=>0);
 assert.equal(blast.players[0].hp,100);assert.equal(blast.players[1].hp,60);assert.ok(blast.events.includes("Violet −40 HP from You's Blast"));
 const nuke=blank();nuke.players.forEach(p=>p.frozen=1);nuke.board[1][2]='nuke';
 resolve(nuke,{x:2,y:2},'easy',()=>0);
 assert.equal(nuke.players[0].hp,100);assert.deepEqual(nuke.players.slice(1).map(p=>p.hp),[70,70,70]);
 const air=blank();air.players.forEach(p=>p.frozen=1);air.board[1][2]='air';
 let calls=0;resolve(air,{x:2,y:2},'easy',()=>{calls++;return calls<=18?0:calls%2?2.5/15:0.5;});
 assert.ok(air.effects.some(effect=>effect.type==='air'&&effect.x===2&&effect.y===2));
 assert.equal(air.players[0].hp,100);assert.ok(air.events.every(event=>!event.startsWith('You −')));
});
test('Shield, Invisible, Rage, Jump and Handbag icons grant their bonuses',()=>{for(const [tile,field,value] of [['shield','shield',3],['invisible','invisible',3],['rage','rage',3],['jump','jump',4],['handbag','handbag',3]]){const g=blank();g.players.forEach(p=>p.frozen=1);g.board[1][2]=tile;resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.players[0][field],value,tile);}});
test('Teleport moves to a free key and activates healing at its destination',()=>{const g=blank();g.players[0].hp=30;g.board[1][2]='teleport';g.players.slice(1).forEach(p=>p.frozen=1);let calls=0;resolve(g,{x:2,y:2},'easy',()=>calls++===3?21/22:0);assert.equal(g.players[0].x,0);assert.equal(g.players[0].y,0);assert.equal(g.players[0].hp,100);});

test('Frozen rival keeps its tile when another jelly lands on it',()=>{const g=blank();g.players.forEach(p=>p.frozen=1);g.players[0].frozen=0;Object.assign(g.players[1],{x:3,y:2});resolve(g,{x:3,y:2},'easy',()=>0);assert.deepEqual(g.landings[1],{x:3,y:2});assert.notDeepEqual(g.landings[0],g.landings[1]);});
test('Every non-weapon pickup records its activation for the renderer',()=>{for(const type of ['heal','super','shield','rage','invisible','jump','cleanse']){const g=blank();g.players.forEach(p=>p.frozen=1);g.board[1][2]=type;resolve(g,{x:2,y:2},'easy',()=>0);assert.ok(g.effects.some(e=>e.type===type&&e.x===2&&e.y===2),type);}});
test('Healing animation reports actual recovery, including the health cap',()=>{for(const [type,hp,amount] of [['heal',90,10],['super',25,75],['heal',100,0]]){const g=blank();g.players.forEach(p=>p.frozen=1);g.players[0].hp=hp;g.board[1][2]=type;resolve(g,{x:2,y:2},'easy',()=>0);assert.equal(g.effects.find(e=>e.type===type).amount,amount);}});
test('Teleport effect preserves both ends and the correct jelly identity',()=>{const g=blank();g.players.slice(1).forEach(p=>p.frozen=1);g.board[1][2]='teleport';resolve(g,{x:2,y:2},'easy',()=>0);assert.deepEqual(g.effects.find(e=>e.type==='teleport'),{type:'teleport',x:2,y:2,toX:0,toY:0,player:0});assert.deepEqual(g.landings[0],{x:2,y:2});});
test('Nuke hits every opponent at any distance and Rage doubles it',()=>{for(const rage of [0,3]){const g=blank();g.players.forEach(p=>p.frozen=1);g.players[0].rage=rage;g.board[1][2]='nuke';resolve(g,{x:2,y:2},'easy',()=>0);assert.deepEqual(g.players.slice(1).map(p=>p.hp),Array(3).fill(rage?40:70));assert.equal(g.players[0].hp,100);}});
test('Random Drop implements all three objects with matching damage',()=>{for(const [object,damage] of [[0,25],[1,35],[2,50]]){const g=blank();g.players.forEach(p=>p.frozen=1);g.board[1][2]='drop';let count=0;resolve(g,{x:2,y:2},'easy',()=>count++===19?(object+.1)/3:0);assert.equal(g.players[1].hp,100-damage);assert.equal(g.effects.find(e=>e.type==='drop').object,object);}});

test('All seven wiki ranks switch at the exact threshold',()=>{for(const [points,rank] of [[0,'Private'],[999,'Private'],[1000,'Corporal'],[1999,'Corporal'],[2000,'Sergeant'],[3999,'Sergeant'],[4000,'Captain'],[7499,'Captain'],[7500,'Major'],[14999,'Major'],[15000,'General'],[49999,'General'],[50000,'Field Marshall']])assert.equal(rankFor(points),rank);});
test('All sixteen special icons use the correct category',()=>{const groups={attack:['handbag','blast','laser','air','drop','nuke'],buff:['invisible','cleanse','shield','freeze','rage','jump'],teleport:['teleport'],mine:['mine'],heal:['heal','super']};assert.equal(Object.keys(tiles).length,17);for(const [category,types] of Object.entries(groups))for(const type of types)assert.equal(tileCategory(type),category);assert.ok(turnSeconds('easy')>turnSeconds('medium')&&turnSeconds('medium')>turnSeconds('hard'));});
