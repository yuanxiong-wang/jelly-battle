import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as engine from './engine.mjs';

const source=(await readFile(new URL('./app.mjs',import.meta.url),'utf8'))
 .replace(/^import .*;\n/,'').replace('export function jelly','function jelly');

function app(){
 const elements=new Map(),listeners={},timeouts=[],intervals=[];
 const document={createElement:()=>element('DIV'),activeElement:null,querySelector:s=>elements.get(s),addEventListener:(name,fn)=>listeners[name]=fn};
 function element(tagName='BUTTON',dataset={},isKey=false){
  const handlers={};
  return {tagName,dataset,isKey,style:{setProperty(k,v){this[k]=v;},getPropertyValue(k){return this[k];}},offsetLeft:0,offsetTop:0,offsetWidth:40,offsetHeight:35,append(){},remove(){},animate(){return {finished:Promise.resolve()};},classList:{add(){},remove(){}},
   closest(){return isKey?this:null;},
   addEventListener:(name,fn)=>handlers[name]=fn,setAttribute(){},
   click(){this.onclick?.();},focus(){document.activeElement=this;},
   showModal(){this.open=true;},close(){this.open=false;handlers.close?.();},
   querySelector(){return element('SPAN');}
  };
 }
 for(const selector of ['#board','#players','#round','#difficulty','#overlay','#pause','#hint','#status','#timebar','#start','#restart','#sound','#fullscreen','#help','#helpdialog','.close','.close-help','#tileguide','#mascots'])elements.set(selector,element());
 elements.get('#difficulty').tagName='SELECT';
 const board=elements.get('#board');board.keys=[];board.querySelectorAll=()=>board.keys;
 Object.defineProperty(board,'innerHTML',{set(html){
  if(document.activeElement?.isKey)document.activeElement=null;
  board.keys=[...html.matchAll(/<button class="[^"]*" data-x="(\d+)" data-y="(\d+)"([^>]*)>/g)]
   .map(([,x,y,attrs])=>Object.assign(element('BUTTON',{x,y},true),{disabled:attrs.includes(' disabled')}));
 }});
 board.querySelector=selector=>{
  const [,x,y]=selector.match(/data-x="(\d+)"\]\[data-y="(\d+)"/)||[];
  return board.keys.find(k=>k.dataset.x===x&&k.dataset.y===y&&(!selector.includes(':not(:disabled)')||!k.disabled));
 };
 const context=vm.createContext({...engine,document,structuredClone,matchMedia:()=>({matches:false}),
  setTimeout:(fn,delay)=>timeouts.push({fn,delay}),setInterval:fn=>intervals.push(fn)});
 const run=code=>vm.runInContext(code,context);
 run(source);
 run('start();g=createGame(()=>0);g.players.forEach(p=>p.frozen=1);render();');
 return {run,e:s=>elements.get(s),tick:()=>intervals[0](),finishJump:async()=>{for(const t of timeouts.splice(0).sort((a,b)=>a.delay-b.delay))await t.fn();},
  key(key,focused){
   document.activeElement=focused;
   const event={key,code:key===' '?'Space':key,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};
   listeners.keydown(event);return event;
  }
 };
}

test('help pauses a jump without replacing its sprites, then resumes on close',async()=>{
 const a=app();a.run('jump()');const sprite=a.e('#board').keys[0];
 a.e('#help').click();assert.equal(a.run('paused'),true);assert.equal(a.e('#board').keys[0],sprite);
 await a.finishJump();const time=a.run('time');a.tick();
 assert.equal(a.run('time'),time);assert.equal(a.e('#status').textContent,'Paused — take your time');
 a.e('#helpdialog').close();a.tick();assert.ok(a.run('time')<time);
});

test('closing help before the jump ends resumes; an already paused match stays paused',async()=>{
 const a=app();a.run('jump()');a.e('#help').click();a.e('#helpdialog').close();await a.finishJump();
 assert.equal(a.run('paused'),false);a.e('#pause').click();
 a.e('#help').click();a.e('#helpdialog').close();assert.equal(a.run('paused'),true);
});

test('Space leaves toolbar buttons and form controls to their native behavior',()=>{
 const a=app();
 for(const selector of ['#pause','#help','#restart','#sound','#fullscreen','#difficulty']){
  const event=a.key(' ',a.e(selector));
  assert.equal(event.defaultPrevented,false,selector);assert.equal(a.run('busy'),false);
 }
});

test('board arrows use the focused key and preserve focus after rendering',()=>{
 const a=app();a.run('g.players[0].frozen=0;render();');
 const event=a.key('ArrowRight',a.e('#board').querySelector('[data-x="3"][data-y="2"]'));
 assert.equal(event.defaultPrevented,true);assert.equal(a.run('selection.x'),4);assert.equal(a.run('selection.y'),2);
 assert.equal(a.run('document.activeElement.dataset.x'),'4');
 a.key('ArrowLeft',a.run('document.activeElement'));assert.equal(a.run('selection.x'),3);
});

test('Space commits the focused board key; background Space still jumps',async()=>{
 const a=app();a.run('g.players[0].frozen=0;render();');
 assert.equal(a.key(' ',a.e('#board').querySelector('[data-x="4"][data-y="2"]')).defaultPrevented,true);
 await a.finishJump();assert.equal(a.run('g.players[0].x'),4);
 assert.equal(a.key(' ',null).defaultPrevented,true);assert.equal(a.run('busy'),true);
});

test('All pickup animation branches finish and restore the teleport sprite',async()=>{const a=app();await a.run("animateActions(['heal','super','shield','rage','jump','invisible','cleanse','equip','freeze','teleport'].map(type=>({type,x:2,y:2,toX:5,toY:2,player:0,amount:10})))");assert.equal(a.run('document.querySelector("#board").keys.length'),75);});

test('Blast, Random Drop, Invisible, Shield, and Jelly Rage use drawn icons',()=>{
 const a=app(),guide=a.e('#tileguide').innerHTML;
 for(const mark of ['blast','drop','invisible','shield','rage','handbag'])assert.match(guide,new RegExp(`tile-icon`));
 assert.match(a.run('tileIcon("blast")'),/<circle /);
 assert.match(a.run('tileIcon("drop")'),/M27\.2 9\.6/);
 assert.match(a.run('tileIcon("invisible")'),/M1\.4 11\.2/);
 assert.match(a.run('tileIcon("shield")'),/M7\.1 17\.6/);
 assert.match(a.run('tileIcon("rage")'),/fill-rule="evenodd"/);
 for(const glyph of ['✸','⇣','◌','⬡','♨'])assert.equal(guide.includes(glyph),false,glyph);
});
