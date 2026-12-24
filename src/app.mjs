import {createGame,moves,resolve,preview,tiles,tileCategory,tileDetails,turnSeconds,rankFor} from './engine.mjs';
const $=s=>document.querySelector(s),colors=['#54d5ed','#d98ee4','#ffad43','#cedc58'];
const escapeHtml=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function jelly(i){const c=colors[i];return `<svg viewBox="0 0 80 100" aria-hidden="true"><defs><radialGradient id="j${i}"><stop stop-color="#ffffff" stop-opacity=".8"/><stop offset=".3" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".65"/></radialGradient></defs><ellipse cx="40" cy="91" rx="25" ry="5" fill="#000" opacity=".22"/><path d="M25 39 Q14 19 29 12 Q44 4 53 19 Q60 29 53 39 Q61 42 67 36 Q78 30 77 40 Q75 48 62 53 Q61 68 54 75 L57 85 Q57 94 48 90 L40 78 L33 89 Q25 94 24 84 L26 73 Q18 67 18 54 Q3 54 4 44 Q6 37 14 43Z" fill="url(#j${i})" stroke="${c}" stroke-width="2"/><ellipse cx="32" cy="23" rx="7" ry="4" fill="white" opacity=".3"/><ellipse cx="35" cy="32" rx="2" ry="3" fill="#163630"/><ellipse cx="47" cy="32" rx="2" ry="3" fill="#163630"/><path d="M37 39 Q42 43 47 38" fill="none" stroke="#163630" stroke-width="2"/></svg>`;}
let g=createGame(),running=false,paused=false,busy=false,selection=null,time=turnSeconds($('#difficulty').value),sound=false,audio;
let online=null,onlineRequest=false,onlinePoll=null,onlineQueue=[];
const localSlot=()=>online?.slot??0;
const classFor=tileCategory;
const handbagIcon=`<svg class="tile-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M11 13V10.2C11 7.3 13.2 5 16 5s5 2.3 5 5.2V13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6.2 13.2h19.6l-1.5 13.1c-.2 1.7-1.6 3-3.3 3H11c-1.7 0-3.1-1.3-3.3-3L6.2 13.2z" fill="currentColor"/><path d="M8.2 16.4h15.6" fill="none" stroke="#2a1524" stroke-width="1.3" opacity=".45"/><rect x="14.1" y="17.6" width="3.8" height="2.6" rx=".7" fill="#2a1524"/></svg>`;
const blastIcon=`<svg class="tile-icon" viewBox="0 0 32 32" aria-hidden="true"><circle cx="13.6" cy="19.4" r="8.4" fill="currentColor"/><path d="M18.2 12.4c.8-2 2.4-3.1 4.5-3.2.2-1.8 1.6-3.1 3.5-3.1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path fill="currentColor" d="M25.1 4.1 26.6 1.6l.8 2.7 2.7-.7-1.6 2.2 2 1.8-2.7-.1-.5 2.6-1.5-2.3-2.5.9 1.4-2.3-1.3-2.3z"/></svg>`;
const dropIcon=`<svg class="tile-icon" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M20.6 5.4h6.2c1 0 1.8.8 1.8 1.8v8.2c0 1-.8 1.8-1.8 1.8h-6.2V5.4z"/><path fill="currentColor" d="M19.8 8.2h2.2v12.6h-3.4l-1.2 5.2c-.3 1.2-1.5 1.9-2.7 1.6-1.2-.3-1.9-1.5-1.6-2.7l1-4.3H8.8c-1.4 0-2.5-1.1-2.5-2.5 0-1.4 1.1-2.5 2.5-2.5h5.4l-2.8-3.2c-.8-.9-.7-2.3.3-3.1.9-.8 2.3-.7 3.1.3l3.4 4h1.6V8.2z"/><path fill="currentColor" d="M3.4 14.6h8.8c.8 0 1.5.7 1.5 1.5s-.7 1.5-1.5 1.5H3.4c-.8 0-1.5-.7-1.5-1.5s.7-1.5 1.5-1.5z"/></svg>`;
const invisibleIcon=`<svg class="tile-icon" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M1.4 11.2h3.4c.4-1.5 1.5-2.3 3.2-2.3h4.1c1.7 0 2.8.9 3.2 2.3h1.4c.4-1.4 1.5-2.3 3.2-2.3h4.1c1.7 0 2.8.8 3.2 2.3h3.4v2.6h-2.2c-.3 3.2-2 4.9-4.9 4.9h-3.4c-2.2 0-3.6-1.3-4-3.8h-1.2c-.4 2.5-1.8 3.8-4 3.8H7.5c-2.9 0-4.6-1.7-4.9-4.9H1.4v-2.6z"/></svg>`;
const shieldIcon=`<svg class="tile-icon" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 4.2c5.6 0 9.8 3.8 10.2 9.1H28c.8 0 1.4.6 1.4 1.4s-.6 1.4-1.4 1.4H4c-.8 0-1.4-.6-1.4-1.4S3.2 13.3 4 13.3h1.8C6.2 8 10.4 4.2 16 4.2z"/><path fill="currentColor" d="M7.4 17.5h17.2v2.1c0 3.4-2.6 6.1-6.4 6.8h-4.4c-3.8-.7-6.4-3.4-6.4-6.8v-2.1z"/><path fill="currentColor" d="M14.2 17.5h3.6v4.2h-3.6z"/></svg>`;
const rageIcon=`<svg class="tile-icon" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M16 2.8a5.9 5.9 0 1 1 0 11.8 5.9 5.9 0 1 1 0-11.8zm0 2.8a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2zM9 14.4a5.9 5.9 0 1 1 0 11.8 5.9 5.9 0 1 1 0-11.8zm0 2.8a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2zM23 14.4a5.9 5.9 0 1 1 0 11.8 5.9 5.9 0 1 1 0-11.8zm0 2.8a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2zM16 12.6a3.4 3.4 0 1 1 0 6.8 3.4 3.4 0 1 1 0-6.8zm0 1.8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z"/></svg>`;
const drawnIcons={handbag:handbagIcon,blast:blastIcon,drop:dropIcon,invisible:invisibleIcon,shield:shieldIcon,rage:rageIcon};
const tileIcon=t=>drawnIcons[t]||tiles[t][0];
function updateRank(){let points=0;try{points=Math.max(0,Number(localStorage.getItem('jelly-points'))||0);}catch{}const badge=$('#rank');if(badge)badge.textContent=`${rankFor(points)} · ${points} pts`;}
updateRank();
function render(){const focusedKey=document.activeElement?.closest('#board .key'),allowed=moves(g.players[localSlot()]);$('#board').innerHTML=g.board.map((row,y)=>row.map((t,x)=>{const p=g.players.findIndex(p=>p.hp>0&&p.x===x&&p.y===y),ok=g.players[localSlot()].hp>0&&allowed.some(m=>m.x===x&&m.y===y);return `<button class="key ${classFor(t)} ${running&&ok?'reachable':''} ${selection?.x===x&&selection?.y===y?'selected':''}" data-x="${x}" data-y="${y}" aria-label="Column ${x+1}, row ${y+1}: ${tiles[t][1]}. Landing: ${tiles[preview(g,{x,y})]?.[1]||'new random tile'}" ${!running||!ok||busy||paused?'disabled':''}><span class="symbol">${tileIcon(t)}</span>${p>=0?`<span class="jelly ${p===localSlot()?'you':''} ${g.players[p].invisible?'invisible':''} ${g.players[p].frozen?'frozen':''} ${g.players[p].shield?'shielded':''} ${g.players[p].rage?'enraged':''} ${g.players[p].jump?'boosted':''}">${jelly(p)}</span>`:''}</button>`;}).join('')).join('');
$('#players').innerHTML=g.players.map((p,i)=>`<div class="player ${p.hp<=0?'dead':''}" style="--color:${colors[i]}"><div class="avatar">${jelly(i)}</div><div class="name"><span style="color:${colors[i]}">${escapeHtml(p.name)}</span><small>${online?'PLAYER 0'+(i+1):i===0?'PLAYER 01':'CPU 0'+i}</small></div><div class="health"><i style="width:${p.hp}%"></i></div><div class="hp">${p.hp} / 100 ${p.shield?' · SHIELD':''}${p.rage?' · RAGE':''}${p.jump?' · JUMP':''}${p.invisible?' · INVISIBLE':''}${p.frozen?' · FROZEN':''}${p.handbag?' · HANDBAG':''}</div></div>`).join('');$('#round').textContent=`ROUND ${String(g.round).padStart(2,'0')}`;
if(focusedKey){const {x,y}=selection||focusedKey.dataset;$('#board').querySelector(`[data-x="${x}"][data-y="${y}"]:not(:disabled)`)?.focus({preventScroll:true});}}
function beep(f=440){if(!sound)return;audio??=new AudioContext();audio.resume();const o=audio.createOscillator(),v=audio.createGain();o.connect(v);v.connect(audio.destination);o.frequency.value=f;v.gain.setValueAtTime(.06,audio.currentTime);v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.15);o.start();o.stop(audio.currentTime+.15);}
function start(){g=createGame();running=true;paused=false;busy=false;selection=null;time=turnSeconds($('#difficulty').value);$('#overlay').hidden=true;$('#pause').disabled=false;$('#pause').textContent='Ⅱ';$('#difficulty').disabled=true;$('#hint').textContent='Select a key · Space to jump early';$('#status').textContent=`Choose your landing · ${Math.ceil(time)}s`;$('#timebar').style.width='100%';render();beep();}
function finish(){if(online){running=false;const closed=g.events?.includes('Room closed after all players disconnected.');$('#overlay').innerHTML=`<div class="splash"><p class="eyebrow">ONLINE BATTLE COMPLETE</p><h2>${closed?'Room closed.':g.winner?escapeHtml(g.winner)+' wins!':'A draw!'}</h2><p>${closed?'Everyone disconnected, so the match ended.':'Return to the lobby for a rematch.'}</p><button id="online-rematch" class="primary">OPEN LOBBY</button></div>`;$('#overlay').hidden=false;$('#online-rematch').onclick=()=>$('#networkdialog').showModal();render();return;}let points=0;try{points=Number(localStorage.getItem('jelly-points'))||0;if(g.winner==='You'){points+=100;localStorage.setItem('jelly-points',String(points));}}catch{}updateRank();$('#hint').textContent=`${rankFor(points)} · ${points} local points (+100 per win)`;running=false;$('#pause').disabled=true;$('#difficulty').disabled=false;$('#overlay').innerHTML=`<div class="splash"><div class="splash-jellies">${jelly(g.winner==='You'?0:1)}</div><p class="eyebrow">BATTLE COMPLETE · ${g.round-1} ROUNDS</p><h2>${g.winner==='You'?'You’re the <em>last jelly!</em>':g.winner===null?'A squishy <em>stalemate.</em>':'You’ve been <em>outbounced.</em>'}</h2><p>${g.winner==='You'?'A little strategy goes a long way.':'Try again. Keep an eye on the row above your landing.'}</p><button id="again" class="primary">PLAY AGAIN ↗</button></div>`;$('#overlay').hidden=false;$('#again').onclick=start;render();}
async function animateActions(effects){
 if(!effects?.length)return;
 const board=$('#board'),layer=document.createElement('div');
 layer.className='action-layer';layer.setAttribute('aria-hidden','true');board.append(layer);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const animations=[],teleportSprites=[];let phase=0;
 for(const effect of effects||[]){
  const key=board.querySelector(`[data-x="${effect.x}"][data-y="${effect.y}"]`);if(!key)continue;
  if(effect.type!=='hit')phase++;
  const x=key.offsetLeft+key.offsetWidth/2,y=key.offsetTop+key.offsetHeight/2;
  const node=document.createElement('div');node.className=`action-effect action-${effect.type}`;
  node.style.setProperty('--cx',`${x}px`);node.style.setProperty('--cy',`${y}px`);
  node.style.setProperty('--reach-x',`${key.offsetWidth*1.5+7}px`);node.style.setProperty('--reach-y',`${key.offsetHeight*1.5+7}px`);
  if(effect.type==='teleport'){
   const destination=board.querySelector(`[data-x="${effect.toX}"][data-y="${effect.toY}"]`);
   const dx=destination.offsetLeft-key.offsetLeft,dy=destination.offsetTop-key.offsetTop;
   node.style.setProperty('--tx',`${dx}px`);node.style.setProperty('--ty',`${dy}px`);
   node.innerHTML=`<i class="portal departure"></i><i class="portal arrival"></i><i class="portal-traveler">${jelly(effect.player)}</i>`;
   const sprite=destination.querySelector('.jelly');if(sprite){sprite.style.visibility='hidden';teleportSprites.push(sprite);}
  }
  else if(effect.type==='laser')node.innerHTML='<i class="beam horizontal"></i><i class="beam vertical"></i>';
  else if(effect.type==='handbag')node.innerHTML=`<i class="swing-trail"></i><i class="swing-arm">${handbagIcon}</i>`;
  else if(['heal','super'].includes(effect.type))node.innerHTML=`<i class="buff-ring"></i><b class="buff-label">${effect.type==='super'?'♥ SUPER JELLY':`✚ +${effect.amount} HP`}</b><i class="healing-sparks">✚ · ✚</i>`;
  else if(effect.type==='shield')node.innerHTML=`<i class="buff-ring shield-bubble">${shieldIcon}</i><b class="buff-label">SHIELD</b>`;
  else if(effect.type==='rage')node.innerHTML=`<i class="buff-ring rage-aura">${rageIcon}</i><b class="buff-label">RAGE ×2</b>`;
  else if(effect.type==='jump')node.innerHTML='<i class="buff-ring">⇈</i><b class="buff-label">TRIPLE JUMP</b>';
  else if(effect.type==='invisible')node.innerHTML=`<i class="buff-ring vanish">${invisibleIcon}</i><b class="buff-label">INVISIBLE</b>`;
  else if(effect.type==='cleanse')node.innerHTML='<i class="buff-ring cleanse-wave">×</i><b class="buff-label">DE-BONUS</b>';
  else if(effect.type==='equip')node.innerHTML=`<i class="buff-ring">${handbagIcon}</i><b class="buff-label">HANDBAG READY</b>`;
  else if(effect.type==='freeze')node.textContent='❄ FROZEN';
  else if(effect.type==='hit')node.textContent=effect.blocked?'BLOCK':`−${effect.damage}`;
  else if(effect.type==='plane')node.textContent='✈';
  else if(effect.type==='drop'){
   const drawings=['<path d="M4 18h52l-12 10H30v9h12v7H14v-7h8V28H12Z"/>','<path d="M8 14h40v32H8Z"/><text x="28" y="35">1t</text>','<path d="M5 14h48v29H5Z"/><path d="M10 43v8m38-8v8"/><path class="piano-keys" d="M9 30h40v9H9Z"/><path d="M16 30v6m8-6v6m8-6v6m8-6v6"/>'];
   node.innerHTML=`<svg viewBox="0 0 60 60" aria-label="${['Anvil','Ton of metal','Piano'][effect.object]}">${drawings[effect.object]}</svg>`;
  }
  layer.append(node);
  const delay=reduced?0:Math.min(phase*95,1200),duration=reduced?150:effect.type==='teleport'?900:800;
  const frames=effect.type==='hit'?[{opacity:0,transform:'translateY(0)'},{opacity:1,offset:.2},{opacity:0,transform:'translateY(-45px)'}]:[{opacity:0},{opacity:1,offset:.15},{opacity:1,offset:.65},{opacity:0}];
  animations.push(node.animate(frames,{delay,duration,fill:'both'}).finished);
  if(!reduced){
   if(effect.type==='plane')animations.push(node.animate([{transform:'translateX(-100px)',opacity:0},{opacity:1,offset:.15},{transform:`translateX(${board.offsetWidth}px)`,opacity:0}],{delay,duration:1100,fill:'both'}).finished);
   if(effect.type==='drop')animations.push(node.animate([{transform:'translateY(-100px) scale(.6)',opacity:0},{opacity:1,offset:.15},{transform:'translateY(0) scale(1)',offset:.7},{transform:'translateY(0) scale(1.1,.8)',opacity:0}],{delay,duration:800,fill:'both'}).finished);
   const ring=node.querySelector('.buff-ring');if(ring)animations.push(ring.animate([{transform:'translate(-50%,-50%) scale(.3)',opacity:0},{transform:'translate(-50%,-50%) scale(1.15)',opacity:1,offset:.45},{transform:'translate(-50%,-50%) scale(1.6)',opacity:0}],{delay,duration,fill:'both'}).finished);
   if(effect.type==='teleport')animations.push(node.querySelector('.portal-traveler').animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate(0,0) scale(.1)',opacity:0,offset:.3},{transform:`translate(${node.style.getPropertyValue('--tx')},${node.style.getPropertyValue('--ty')}) scale(.1)`,opacity:0,offset:.6},{transform:`translate(${node.style.getPropertyValue('--tx')},${node.style.getPropertyValue('--ty')}) scale(1)`,opacity:1}],{delay,duration,fill:'both'}).finished);
  }
  if(effect.type==='handbag'&&!reduced)animations.push(node.querySelector('.swing-arm').animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{delay,duration:600,fill:'both',easing:'linear'}).finished);
 }
 await Promise.all(animations);for(const sprite of teleportSprites)sprite.style.visibility='';layer.remove();
}
function jump(received=null){
  if(!running||paused||busy)return;
  if(online&&!received){submitOnlineMove();return;}
  busy=true;
  $('#status').textContent='Everybody jump!';
  // Resolve once on a separate state so AI choices and collision destinations
  // are identical in the animation and the committed turn.
  const next=received||structuredClone(g);
  if(!received)resolve(next,selection||{x:g.players[0].x,y:g.players[0].y},$('#difficulty').value);
  render();
  const board=$('#board');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration=reduced?0:650;
  g.players.forEach((p,i)=>{
    if(p.hp<=0||p.frozen)return;
    const destination=next.landings[i];if(destination.x<0||destination.x>=15||destination.y<0||destination.y>=5)return;
    const source=board.querySelector(`[data-x="${p.x}"][data-y="${p.y}"]`);
    const target=board.querySelector(`[data-x="${destination.x}"][data-y="${destination.y}"]`);
    if(!source||!target)return;
    const sprite=source.querySelector('.jelly');if(!sprite)return;
    source.classList.add('departing');
    sprite.style.setProperty('--jump-x',`${target.offsetLeft-source.offsetLeft}px`);
    sprite.style.setProperty('--jump-y',`${target.offsetTop-source.offsetTop}px`);
    sprite.style.setProperty('--jump-height',`${Math.max(30,source.offsetHeight*.9)}px`);
  });
  board.classList.add('jumping');
  beep(620);
  setTimeout(()=>{
    // Move the icons while the jellies are airborne without replacing sprites.
    board.querySelectorAll('.key').forEach(key=>{
      const t=next.board[+key.dataset.y][+key.dataset.x];
      key.classList.remove('empty','attack','heal','mine','shield','buff','teleport');
      key.classList.add(classFor(t));
      key.querySelector('.symbol').innerHTML=tileIcon(t);
    });
  },duration/2);
  setTimeout(async()=>{
    g=next;selection=null;board.classList.remove('jumping');time=turnSeconds($('#difficulty').value);
    $('#hint').textContent=g.events.join(' · ');$('#hint').title=g.events.join('\n');
    render();
    $('#status').textContent='Actions resolving…';
    await animateActions(g.effects);busy=false;render();
    const pending=onlineQueue.shift();
    if(pending){if(pending.round>g.round){jump(pending);return;}if(pending.over){g=pending;finish();return;}}
    if(g.over)finish();else $('#status').textContent=paused?'Paused — take your time':`Choose your landing · ${Math.ceil(time)}s`;
  },duration);
}
$('#board').addEventListener('click',e=>{const b=e.target.closest('.key');if(!b||b.disabled)return;selection={x:+b.dataset.x,y:+b.dataset.y};const t=preview(g,selection);$('#hint').textContent=`Landing on: ${tiles[t]?.[1]||'a new random tile'} · Press Space to jump`;beep(320);render();});
$('#start').onclick=start;$('#restart').onclick=()=>{if(online){$('#networkdialog').showModal();return;}if(busy)return;start();};$('#pause').onclick=()=>{if(online||!running)return;paused=!paused;$('#pause').textContent=paused?'▶':'Ⅱ';$('#pause').setAttribute('aria-label',paused?'Resume game':'Pause game');$('#status').textContent=paused?'Paused — take your time':'Choose your landing';if(!busy)render();};
$('#sound').onclick=()=>{sound=!sound;$('#sound').textContent=sound?'Sound on ♫':'Sound off ♫';$('#sound').setAttribute('aria-label',sound?'Disable sound':'Enable sound');beep();};$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('.arena').requestFullscreen();}catch{$('#hint').textContent='Fullscreen is unavailable in this browser.';}};
let resumeAfterHelp=false;$('#help').onclick=()=>{resumeAfterHelp=!online&&running&&!paused;if(resumeAfterHelp)$('#pause').click();$('#helpdialog').showModal();};function closeHelp(){$('#helpdialog').close();}$('.close').onclick=closeHelp;$('.close-help').onclick=closeHelp;$('#helpdialog').addEventListener('close',()=>{if(resumeAfterHelp&&paused)$('#pause').click();});
$('#tileguide').innerHTML=Object.entries(tiles).filter(([k])=>k!=='empty').map(([k,v])=>`<div class="tile-entry ${classFor(k)}"><span>${tileIcon(k)}</span><b>${v[1]}</b><small>${tileDetails[k]}</small></div>`).join('');$('#mascots').innerHTML=[1,0,2,3].map(jelly).join('');
document.addEventListener('keydown',e=>{
 const focused=document.activeElement,boardKey=focused?.closest('#board .key');
 if(!running||paused||busy||$('#networkdialog')?.open||$('#helpdialog').open||(['SELECT','BUTTON','INPUT','TEXTAREA'].includes(focused?.tagName)||focused?.isContentEditable)&&!boardKey)return;
 const landing=boardKey?{x:+boardKey.dataset.x,y:+boardKey.dataset.y}:selection||g.players[localSlot()];
 if(e.code==='Space'){e.preventDefault();selection=landing;jump();}
 if(e.key.startsWith('Arrow')){e.preventDefault();const n={x:landing.x+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0),y:landing.y+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)};if(moves(g.players[localSlot()]).some(m=>m.x===n.x&&m.y===n.y)){selection=n;render();}}
});
document.addEventListener('visibilitychange',()=>{if(!online&&document.hidden&&running&&!paused&&!busy)$('#pause').click();});setInterval(()=>{if(!running||paused||busy)return;if(online){const seconds=Math.max(0,(online.deadline-Date.now()+online.clockOffset)/1000);$('#timebar').style.width=`${Math.min(100,seconds/12*100)}%`;$('#status').textContent=g.players[localSlot()].hp<=0?'Eliminated — watching the battle':`${online.submitted?.includes(localSlot())?'Jump locked':'Choose a key · Lock jump'} · ${Math.ceil(seconds)}s`;return;}time=Math.max(0,time-.1);$('#timebar').style.width=`${time/turnSeconds($('#difficulty').value)*100}%`;$('#status').textContent=`${selection?'Landing selected':'Choose your landing'} · ${Math.ceil(time)}s`;if(time<=0)jump();},100);render();

async function roomCall(action,data,code=online?.code){
 const response=await fetch(`/api/rooms/${code}/${action}`,{method:data===undefined?'GET':'POST',headers:{'Authorization':`Bearer ${online.token}`,...(data!==undefined?{'Content-Type':'application/json'}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});
 const result=await response.json();if(!response.ok)throw Error(result.error||'Room request failed.');return result;
}
function showRoom(state){
 const rankBadge=$('#rank');if(rankBadge)rankBadge.hidden=true;
 const modeLabel=$('.mode label');if(modeLabel)modeLabel.textContent='ONLINE · FOUR HUMAN PLAYERS';
 online.slot=state.slot;online.deadline=state.deadline;online.opensAt=state.opensAt;online.clockOffset=Date.now()-state.serverTime;online.submitted=state.submitted;
 $('#room-seats').innerHTML=Array.from({length:4},(_,i)=>{const s=state.seats[i];return `<div style="color:${colors[i]}"><b>${s?escapeHtml(s.name):'Waiting for a friend…'}</b><span>${s?`${i===state.host?'HOST · ':''}${s.connected?(s.ready?'READY':'NOT READY'):'RECONNECTING'}`:'EMPTY SEAT'}</span></div>`;}).join('');
 $('#start-room').hidden=state.slot!==state.host;$('#start-room').disabled=state.seats.filter(s=>s?.ready&&s.connected).length!==4||!!(state.game&&!state.game.over);
 $('#ready-room').disabled=!!(state.game&&!state.game.over);$('#ready-room').textContent=state.seats[state.slot]?.ready?'CANCEL READY':'READY';
 $('#room-status').textContent=state.game&&!state.game.over?`Round ${state.game.round} · ${state.submitted.length} jumps locked`:'Waiting for four ready players.';
 if(!state.game){
  running=false;$('#overlay').innerHTML='<div class="splash"><p class="eyebrow">ONLINE ROOM</p><h2>Waiting for friends.</h2><p>Four players must ready up before the host starts.</p><button id="online-waiting" class="primary">OPEN LOBBY</button></div>';$('#overlay').hidden=false;$('#online-waiting').onclick=()=>$('#networkdialog').showModal();return;
 }
 const info=$('.under');if(info)info.firstElementChild.textContent=`YOU ARE ${['BLUE','VIOLET','AMBER','LIME'][state.slot]} · ${state.game.players[state.slot].name} · Choose a key and lock your jump.`;
 const turns=state.turns?.length?state.turns:[state.game];
 if(!running&&!state.game.over||!online.started){online.started=true;onlineQueue=[];g=state.game;running=!g.over;paused=false;busy=false;selection=null;$('#overlay').hidden=true;$('#pause').disabled=true;$('#difficulty').disabled=true;$('#lock-move').hidden=false;$('#hint').textContent='Online · Choose a key, then lock your jump';$('#networkdialog').close();render();if(g.over)finish();}
 else{
  const pending=turns.filter(turn=>turn.round>g.round);
  if(busy){for(const turn of pending)if(!onlineQueue.some(queued=>queued.round===turn.round))onlineQueue.push(turn);if(state.game.over&&state.game.round===g.round&&!onlineQueue.some(queued=>queued.over&&queued.round===g.round))onlineQueue.push(state.game);}
  else if(pending.length){onlineQueue=pending.slice(1);if(state.game.over&&state.game.round>pending.at(-1).round)onlineQueue.push(state.game);jump(pending[0]);}
  else if(state.game.over&&running){g=state.game;finish();}
 }
 $('#lock-move').disabled=busy||!running||g.players[localSlot()].hp<=0||online.submitted?.includes(localSlot())||Date.now()+(-online.clockOffset)<state.opensAt;
}
async function joinOnline(create){
 if(onlineRequest)return;if(busy){$('#online-error').textContent='Wait for the current action to finish before joining a room.';return;}onlineRequest=true;$('#online-error').textContent='';
 try{
  let code=$('#room-code').value.trim().toLowerCase();
  if(create){const response=await fetch('/api/rooms/create',{method:'POST'});if(!response.ok)throw Error('Online rooms require the Cloudflare server. Use npm run dev:online locally.');code=(await response.json()).code;}
  if(!/^[a-f0-9]{12}$/.test(code))throw Error('Enter a valid 12-character room code.');
  let token=sessionStorage.getItem(`jelly-room-${code}`);if(!token){token=crypto.randomUUID();sessionStorage.setItem(`jelly-room-${code}`,token);}
  const previous=online;online={code,token,slot:0,started:false};
  try{showRoom(await roomCall('join',{name:$('#online-name').value}));}catch(error){online=previous;throw error;}
  $('#join-controls').hidden=true;$('#room-controls').hidden=false;$('#room-link').value=`${location.origin}/#room=${code}`;history.replaceState(null,'',`#room=${code}`);
  clearTimeout(onlinePoll);pollOnline();
 }catch(error){$('#online-error').textContent=error.message;}finally{onlineRequest=false;}
}
async function pollOnline(){
 if(!online)return;
 try{showRoom(await roomCall('state'));$('#online-error').textContent='';}
 catch(error){$('#online-error').textContent=`Connection interrupted: ${error.message} Retrying…`;$('#status').textContent='Reconnecting to room…';}
 finally{if(online)onlinePoll=setTimeout(pollOnline,900);}
}
async function submitOnlineMove(){if(onlineRequest||!online||online.submitted?.includes(localSlot()))return;if(Date.now()-online.clockOffset<online.opensAt)return;onlineRequest=true;try{const p=g.players[localSlot()];showRoom(await roomCall('move',{round:g.round,target:selection||{x:p.x,y:p.y}}));$('#hint').textContent='Jump locked. Waiting for the other players.';}catch(error){$('#hint').textContent=error.message;}finally{onlineRequest=false;}}
if($('#online-open')){
 $('#online-open').onclick=()=>$('#networkdialog').showModal();$('#online-close').onclick=()=>$('#networkdialog').close();
 $('#create-room').onclick=()=>joinOnline(true);$('#join-room').onclick=()=>joinOnline(false);$('#lock-move').onclick=()=>submitOnlineMove();
 $('#ready-room').onclick=async()=>{try{showRoom(await roomCall('ready',{ready:$('#ready-room').textContent==='READY'}));}catch(e){$('#online-error').textContent=e.message;}};
 $('#start-room').onclick=async()=>{try{showRoom(await roomCall('start',{}));}catch(e){$('#online-error').textContent=e.message;}};
 $('#copy-room').onclick=async()=>{try{await navigator.clipboard.writeText($('#room-link').value);$('#room-status').textContent='Invite link copied.';}catch{$('#room-link').select();}};
 $('#leave-room').onclick=async()=>{try{await roomCall('leave',{});clearTimeout(onlinePoll);online=null;history.replaceState(null,'',location.pathname);location.reload();}catch(e){$('#online-error').textContent=e.message;}};
 const invited=location.hash.match(/^#room=([a-f0-9]{12})$/);if(invited){$('#room-code').value=invited[1];$('#networkdialog').showModal();try{if(sessionStorage.getItem(`jelly-room-${invited[1]}`))joinOnline(false);}catch{}}
}
