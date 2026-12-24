export const CREATE_LIMIT=8,CREATE_WINDOW_MS=3600000,CODE_TTL_MS=86400000;
export function newRegistry(){return {codes:{},creates:{}};}
export function pruneRegistry(registry,now=Date.now()){
 for(const [code,created] of Object.entries(registry.codes))if(now-created>CODE_TTL_MS)delete registry.codes[code];
 for(const [ip,stamps] of Object.entries(registry.creates)){
  registry.creates[ip]=stamps.filter(stamp=>now-stamp<CREATE_WINDOW_MS);
  if(!registry.creates[ip].length)delete registry.creates[ip];
 }
 return registry;
}
export function hasCode(registry,code,now=Date.now()){pruneRegistry(registry,now);return Boolean(registry.codes[code]);}
export function registerCode(registry,ip,code,now=Date.now()){
 pruneRegistry(registry,now);
 if((registry.creates[ip]||[]).length>=CREATE_LIMIT)throw Error('Too many rooms created. Try again later.');
 if(registry.codes[code])throw Error('Room code already exists.');
 (registry.creates[ip]??=[]).push(now);registry.codes[code]=now;return code;
}
