import {DurableObject} from 'cloudflare:workers';
import {newRoom,seatFor,joinRoom,startRoom,submitMove,advanceRoom,snapshot} from './room.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function body(request){const reader=request.body?.getReader();if(!reader)return {};let size=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2048){await reader.cancel();throw Error('Request too large.');}parts.push(value);}const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}return JSON.parse(new TextDecoder().decode(bytes));}
export class BattleRoom extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS room (id INTEGER PRIMARY KEY, data TEXT NOT NULL)');}
 read(){const row=this.ctx.storage.sql.exec('SELECT data FROM room WHERE id=1').toArray()[0];return row?JSON.parse(row.data):newRoom();}
 save(room){room.updated=Date.now();this.ctx.storage.sql.exec('INSERT OR REPLACE INTO room (id,data) VALUES (1,?)',JSON.stringify(room));}
 async fetch(request){
  try{
   const url=new URL(request.url),action=url.pathname.split('/').at(-1),token=request.headers.get('Authorization')?.replace(/^Bearer /,'');
   if(!/^[a-f0-9-]{36}$/.test(token||''))return json({error:'Invalid player session.'},401);
   const data=request.method==='POST'?await body(request):{};
   const room=this.read();if(Date.now()-room.updated>86400000){if(action!=='join')return json({error:'This room has expired.'},410);Object.assign(room,newRoom());}
   let slot=seatFor(room,token);
   if(action==='join'&&request.method==='POST'){
    const name=String(data.name||'Jelly').trim();if(!/^[\p{L}\p{N} _-]{1,16}$/u.test(name))throw Error('Use 1–16 letters, numbers, spaces, underscores or hyphens.');
    slot=joinRoom(room,token,name);
   }else if(slot<0)return json({error:'Join this room first.'},401);
   room.seats[slot].seen=Date.now();
   advanceRoom(room);
   if(request.method==='POST'){
    if(action==='ready'){if(room.game&&!room.game.over)throw Error('Match already started.');room.seats[slot].ready=!!data.ready;}
    else if(action==='start')startRoom(room,slot);
    else if(action==='move'){submitMove(room,slot,data.round,data.target);advanceRoom(room);}
    else if(action==='leave'){if(room.game&&!room.game.over)throw Error('You can rejoin the running match; missing moves hold your position.');room.seats[slot]=null;}
    else if(action!=='join')throw Error('Unknown room action.');
   }else if(action!=='state')return json({error:'Unknown endpoint.'},404);
   this.save(room);if(room.game&&!room.game.over)await this.ctx.storage.setAlarm(room.deadline);
   return json(snapshot(room,slot));
  }catch(error){return json({error:error.message||'Room request failed.'},400);}
 }
 async alarm(){const room=this.read();if(room.game&&!room.game.over&&room.seats.every(s=>!s||Date.now()-s.seen>90000)){room.game.over=true;room.game.winner=null;room.game.events=['Room closed after all players disconnected.'];this.save(room);return;}if(advanceRoom(room))this.save(room);if(room.game&&!room.game.over)await this.ctx.storage.setAlarm(room.deadline);}
}
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname.startsWith('/api/')){
  if(request.method!=='POST'&&request.method!=='GET')return json({error:'Method not allowed.'},405);
  if(request.headers.get('Origin')&&request.headers.get('Origin')!==url.origin)return json({error:'Origin not allowed.'},403);
  if(url.pathname==='/api/rooms/create'&&request.method==='POST')return json({code:crypto.randomUUID().replaceAll('-','').slice(0,12)});
  const match=url.pathname.match(/^\/api\/rooms\/([a-f0-9]{12})\/(join|state|ready|start|move|leave)$/);if(!match)return json({error:'Unknown room.'},404);
  return env.ROOMS.getByName(match[1]).fetch(request);
 }
 return env.ASSETS.fetch(request);
}};
