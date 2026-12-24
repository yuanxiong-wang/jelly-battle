export const COLS=15,ROWS=5;
export const turnSeconds=d=>({easy:15,medium:12,hard:8})[d]||12;
export const rankFor=points=>[[50000,"Field Marshall"],[15000,"General"],[7500,"Major"],[4000,"Captain"],[2000,"Sergeant"],[1000,"Corporal"],[0,"Private"]].find(([n])=>points>=n)[1];
export const tiles={empty:['','Empty key'],heal:['✚','Health recovery +25'],super:['♥','Super Jelly — full health'],mine:['✹','Mine −30'],handbag:['▱','Handbags'],blast:['✸','Blast'],laser:['ϟ','Strike'],air:['✈','Air Strike'],drop:['⇣','Random Drop'],nuke:['☢','Nukes'],invisible:['◌','Invisible'],cleanse:['×','De-Bonus'],shield:['⬡','Shield'],freeze:['❄','Freeze'],rage:['♨','Jelly Rage'],jump:['⇈','Triple Jump'],teleport:['◎','Teleport']};
export const tileCategory=t=>['handbag','blast','laser','air','drop','nuke'].includes(t)?'attack':['invisible','cleanse','shield','freeze','rage','jump'].includes(t)?'buff':['heal','super'].includes(t)?'heal':t;
export const tileDetails={heal:'Restore 25 HP.',super:'Restore health to 100 HP.',mine:'Take 30 damage; a shield blocks it.',handbag:'Strike all rivals within one key for 30 damage on each of the next three turns.',blast:'Deal 40 / 30 / 20 damage to rivals at distances 1 / 2 / 3. Your own Blast does not hurt you.',laser:'Deal 25 damage to rivals in your row or column.',air:'Ten bombs fall on random board keys; each hit deals 30 damage. Bombs can miss, and your own bombs do not hurt you.',drop:'Drop an anvil (25), metal (35), or piano (50) on a random opponent.',nuke:'Deal 30 damage to every rival. Your own Nuke does not hurt you.',invisible:'Hide from opponents for this turn and the next two; taking damage ends invisibility.',cleanse:'Remove rivals’ existing Handbag, Shield, Invisible, Rage and Jump bonuses.',shield:'Block all damage, including Jelly Off and mines, for this turn and the next two turns.',freeze:'Freeze one random rival in place for their next jump. They can still collect tiles and attack.',rage:'Double weapon damage for this turn and the next two turns.',jump:'Expand jump range from two to three keys for the next four jumps.',teleport:'Move to a random unoccupied key and activate its icon.'};
const pool=['empty','empty','empty','empty','heal','heal','mine','mine','blast','laser','air','shield','jump','rage','teleport','nuke','cleanse','handbag','drop','invisible','freeze','super'];
export function randomTile(rng=Math.random){return pool[Math.floor(rng()*pool.length)];}
export function createGame(rng=Math.random){return {round:1,over:false,winner:null,board:Array.from({length:ROWS},()=>Array.from({length:COLS},()=>randomTile(rng))),players:['You','Violet','Amber','Lime'].map((name,i)=>({name,x:[2,5,9,12][i],y:2,hp:100,shield:0,jump:0,rage:0,invisible:0,frozen:0,handbag:0})),events:['Pick a landing key. Watch the row above it!']};}
export function moves(p){if(p.frozen)return [{x:p.x,y:p.y}];const a=[],range=p.jump?3:2;for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(Math.abs(x-p.x)<=range&&Math.abs(y-p.y)<=range)a.push({x,y});return a;}
export function preview(g,pos){return pos.y===0?'unknown':g.board[pos.y-1][pos.x];}
export function aiMove(g,i,difficulty='medium',rng=Math.random){const p=g.players[i],choices=moves(p);const score=m=>{const t=preview(g,m);let s=({mine:-50,heal:p.hp<80?35:2,super:p.hp<80?50:2,invisible:18,freeze:24,handbag:25,drop:20,shield:18,air:25,nuke:28,laser:16,blast:14,rage:12,jump:8,teleport:2,unknown:0})[t]||0;if(t==='laser')s+=g.players.filter(q=>q.hp>0&&!q.invisible&&q!==p&&(q.y===m.y||q.x===m.x)).length*12;return s+rng()*(difficulty==='easy'?100:difficulty==='hard'?8:35);};return choices.map(m=>({...m,score:score(m)})).sort((a,b)=>b.score-a.score)[0];}
export function resolve(g,target,difficulty='medium',rng=Math.random,onlineOrders=null){if(g.over||(!onlineOrders&&!moves(g.players[0]).some(m=>m.x===target.x&&m.y===target.y)))return g;

const frozenAtStart=new Set(g.players.filter(p=>p.frozen>0));
const orders=g.players.map((p,i)=>onlineOrders?onlineOrders[i]:i===0?target:aiMove(g,i,difficulty,rng));g.events=[];g.effects=[];

g.board=[Array.from({length:COLS},()=>randomTile(rng)),...g.board.slice(0,-1)];
const occupied=new Map();
const displaced=[];
for(let i=0;i<g.players.length;i++){const p=g.players[i];if(p.hp<=0)continue;const m=orders[i];p.x=m.x;p.y=m.y;const key=m.y*COLS+m.x;if(!occupied.has(key)){occupied.set(key,i);continue;}const j=occupied.get(key),q=g.players[j];let roll=1+Math.floor(rng()*10),other=1+Math.floor(rng()*10);const winner=frozenAtStart.has(p)&&!frozenAtStart.has(q)?i:frozenAtStart.has(q)&&!frozenAtStart.has(p)?j:roll>other?i:roll<other?j:(rng()<.5?i:j),loser=winner===i?j:i;g.events.push(`Jelly Off: ${p.name} ${roll}, ${q.name} ${other}; ${g.players[winner].name} wins.`);if(!g.players[loser].shield){g.players[loser].hp=Math.max(0,g.players[loser].hp-15);g.players[loser].invisible=0;}else g.events.push(`${g.players[loser].name}'s shield blocked Jelly Off damage.`);displaced.push(loser);occupied.set(key,winner);}
for(const i of displaced){const p=g.players[i];if(p.hp<=0)continue;const free=Array.from({length:COLS*ROWS},(_,n)=>({x:n%COLS,y:Math.floor(n/COLS)})).filter(m=>!occupied.has(m.y*COLS+m.x));const nearby=free.filter(m=>Math.max(Math.abs(m.x-p.x),Math.abs(m.y-p.y))===1);const options=nearby.length?nearby:free;const m=options[Math.floor(rng()*options.length)];p.x=m.x;p.y=m.y;occupied.set(p.y*COLS+p.x,i);}
// Preserve physical landing positions before teleport tiles resolve.
g.landings=g.players.map(p=>({x:p.x,y:p.y}));
const hit=(p,n,source)=>{if(p.hp<=0)return;g.effects.push({type:'hit',x:p.x,y:p.y,damage:p.shield?0:Math.min(n,p.hp),blocked:!!p.shield});if(p.shield){g.events.push(`${p.name}'s shield blocked ${source}.`);return;}p.hp=Math.max(0,p.hp-n);p.invisible=0;g.events.push(`${p.name} −${n} HP from ${source}`);};
// Previously collected handbags fire before new landing effects.
const bags=[];
for(const p of g.players){if(p.hp<=0||!p.handbag)continue;g.effects.push({type:'handbag',x:p.x,y:p.y});for(const q of g.players)if(q!==p&&q.hp>0&&Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))<=1)bags.push([q,30*(p.rage?2:1),`${p.name}'s Handbag`]);p.handbag--;}
for(const [q,n,source] of bags)hit(q,n,source);
for(const p of g.players){p.shield=Math.max(0,p.shield-1);p.jump=Math.max(0,p.jump-1);p.rage=Math.max(0,p.rage-1);p.invisible=Math.max(0,p.invisible-1);p.frozen=Math.max(0,p.frozen-1);}
// Teleports resolve before new defensive tiles and queued attacks.
for(const p of g.players.filter(p=>p.hp>0)){if(!frozenAtStart.has(p)&&g.board[p.y][p.x]==='teleport'){const used=new Set(g.players.filter(q=>q!==p&&q.hp>0).map(q=>q.y*COLS+q.x));const free=Array.from({length:75},(_,n)=>n).filter(n=>!used.has(n));const n=free[Math.floor(rng()*free.length)];const from={x:p.x,y:p.y};p.x=n%COLS;p.y=Math.floor(n/COLS);g.effects.push({type:'teleport',...from,toX:p.x,toY:p.y,player:g.players.indexOf(p)});g.events.push(`${p.name} teleported.`);}}
const actions=g.players.filter(p=>p.hp>0).map(p=>({p,t:g.board[p.y][p.x]}));
for(const {p,t} of actions){if(t==='cleanse'){g.effects.push({type:'cleanse',x:p.x,y:p.y});}if(t==='cleanse')g.players.filter(q=>q!==p).forEach(q=>{q.shield=0;q.jump=0;q.rage=0;q.invisible=0;q.handbag=0;});}
for(const {p,t} of actions){if(p.hp<=0)continue;if(['heal','super','invisible','shield','jump','rage'].includes(t))g.effects.push({type:t,x:p.x,y:p.y,amount:Math.min(100-p.hp,t==='super'?100:25)});if(t==='heal'){p.hp=Math.min(100,p.hp+25);g.events.push(`${p.name} recovered 25 HP.`);}if(t==='super'){p.hp=100;g.events.push(`${p.name} became Super Jelly — full health!`);}if(t==='invisible')p.invisible=3;if(t==='freeze'){const rivals=g.players.filter(q=>q!==p&&q.hp>0);if(rivals.length){const rival=rivals[Math.floor(rng()*rivals.length)];rival.frozen=1;g.effects.push({type:'freeze',x:rival.x,y:rival.y});g.events.push(`${p.name} froze ${rival.name} for the next turn.`);}}if(t==='shield')p.shield=3;if(t==='jump')p.jump=4;if(t==='rage')p.rage=3;if(t==='mine'){g.effects.push({type:'mine',x:p.x,y:p.y});hit(p,30,'a mine');}}
const attacks=[];
const priority={handbag:0,blast:1,laser:2,nuke:3,air:4,drop:4};
for(const {p,t} of actions.sort((a,b)=>(priority[a.t]??-1)-(priority[b.t]??-1)||a.p.hp-b.p.hp||b.p.x-a.p.x)){
 if(p.hp<=0)continue;
 const enemies=g.players.filter(q=>q!==p&&q.hp>0),mult=p.rage?2:1;
 const attack=(q,n,source)=>{if(q===p||q.hp<=0)return;attacks.push([q,n*mult,source]);};
 if(t==='handbag'){p.handbag=3;g.effects.push({type:'equip',x:p.x,y:p.y});}
 if(['blast','laser','nuke'].includes(t))g.effects.push({type:t,x:p.x,y:p.y});
 if(t==='blast')for(const q of enemies){const d=Math.max(Math.abs(q.x-p.x),Math.abs(q.y-p.y));if(d<=3)attack(q,[40,40,30,20][d],`${p.name}'s Blast`);}
 if(t==='laser')for(const q of enemies)if(q.y===p.y||q.x===p.x)attack(q,25,`${p.name}'s Strike`);
 if(t==='nuke')for(const q of enemies)attack(q,30,`${p.name}'s Nuke`);
 if(t==='air'){g.effects.push({type:'plane',x:0,y:p.y,player:g.players.indexOf(p)});const visible=enemies;for(let bomb=0;bomb<10;bomb++){const x=Math.floor(rng()*COLS),y=Math.floor(rng()*ROWS);g.effects.push({type:'air',x,y});for(const q of visible)if(q!==p&&q.x===x&&q.y===y)attack(q,30,`${p.name}'s Air Strike`);}g.events.push(`${p.name} called an Air Strike.`);}
 if(t==='drop'){if(!enemies.length)continue;const q=enemies[Math.floor(rng()*enemies.length)];const object=Math.floor(rng()*3);g.effects.push({type:'drop',x:q.x,y:q.y,object});attack(q,[25,35,50][object],`${p.name}'s Random Drop`);g.events.push(`${p.name} dropped ${['an anvil','a ton of metal','a piano'][object]} on ${q.name}.`);}
 // Resolve in weapon priority order; an eliminated attacker cannot fire later.
 while(attacks.length){const [q,n,source]=attacks.shift();hit(q,n,source);}
}
g.round++;const alive=g.players.filter(p=>p.hp>0);if(alive.length<=1||(!onlineOrders&&g.players[0].hp<=0)){g.over=true;g.winner=alive.length===1?alive[0].name:g.players[0].hp<=0?'opponents':null;}
if(!g.events.length)g.events.push('Safe landing. Plan your next jump.');return g;}
