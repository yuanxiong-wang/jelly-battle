import {createGame,moves,resolve} from '../src/engine.mjs';
export function newRoom(){return {seats:[],game:null,orders:{},deadline:0,opensAt:0,updated:Date.now()};}
export function seatFor(room,token){return room.seats.findIndex(s=>s?.token===token);}
export function joinRoom(room,token,name,now=Date.now()){
 const existing=seatFor(room,token);if(existing>=0){room.seats[existing].seen=now;return existing;}
 if(room.game)throw Error('Match already started. Rejoin from the browser you used to join.');
 room.seats=room.seats.map(s=>s&&now-s.seen>60000?null:s);
 const slot=room.seats.findIndex(s=>!s),index=slot<0?room.seats.length:slot;
 if(index>=4)throw Error('This room already has four players.');
 room.seats[index]={token,name,ready:false,seen:now};return index;
}
export function startRoom(room,slot,now=Date.now()){
 const host=room.seats.findIndex(Boolean);
 if(slot!==host)throw Error('Only the host can start a match.');
 if(room.seats.filter(Boolean).length!==4||room.seats.some(s=>!s?.ready||now-s.seen>15000))throw Error('Four connected, ready players are required.');
 if(room.game&&!room.game.over)throw Error('A match is already running.');
 room.game=createGame();room.game.players.forEach((p,i)=>p.name=room.seats[i].name);room.orders={};room.opensAt=now;room.deadline=now+12000;
}
export function submitMove(room,slot,round,target,now=Date.now()){
 const g=room.game,p=g?.players[slot];
 if(!g||g.over||!p||p.hp<=0)throw Error('You cannot move right now.');
 if(round!==g.round||now<room.opensAt||now>=room.deadline)throw Error('That turn has closed.');
 if(!target||!Number.isInteger(target.x)||!Number.isInteger(target.y)||!moves(p).some(m=>m.x===target.x&&m.y===target.y))throw Error('Choose a key within your jump range.');
 room.orders[slot]={x:target.x,y:target.y};
}
export function advanceRoom(room,now=Date.now()){
 const g=room.game;if(!g||g.over)return false;
 const alive=g.players.map((p,i)=>p.hp>0?i:-1).filter(i=>i>=0);
 if(now<room.deadline&&!alive.every(i=>room.orders[i]))return false;
 const orders=g.players.map((p,i)=>room.orders[i]||{x:p.x,y:p.y});
 resolve(g,orders[0],'medium',Math.random,orders);if(g.over)room.seats.forEach(s=>{if(s)s.ready=false;});room.orders={};room.opensAt=now+2600;room.deadline=room.opensAt+12000;return true;
}
export function snapshot(room,slot,now=Date.now()){
 const game=room.game?structuredClone(room.game):null;
 if(game){const hidden=game.players.filter((p,i)=>i!==slot&&p.invisible&&p.hp>0).map(p=>({x:p.x,y:p.y}));game.effects=game.effects?.filter(e=>!hidden.some(p=>p.x===e.x&&p.y===e.y));game.players.forEach((p,i)=>{if(i!==slot&&p.invisible&&p.hp>0){p.x=-1;p.y=-1;if(game.landings)game.landings[i]={x:-1,y:-1};}});}
 return {slot,host:room.seats.findIndex(Boolean),seats:room.seats.map(s=>s?{name:s.name,ready:s.ready,connected:now-s.seen<15000}:null),game,submitted:Object.keys(room.orders).map(Number),ownMove:room.orders[slot]||null,opensAt:room.opensAt,deadline:room.deadline,serverTime:now};
}
