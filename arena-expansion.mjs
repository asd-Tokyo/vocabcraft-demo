import {mapDefinition,mapExtraSpots} from './arena-map-select.mjs?v=36station';
// Arena 3.0: authoritative expansion rules, no client writes to rewards.
export const SHOP={speed:{name:'スピードブーツ',cost:8,ms:8000,icon:'⚡'},jump:{name:'ジャンプブーツ',cost:10,ms:10000,icon:'⬆'},magnet:{name:'コイン磁石',cost:12,ms:8000,icon:'🧲'},radar:{name:'宝箱レーダー',cost:6,ms:10000,icon:'📡'},shield:{name:'シールド',cost:10,ms:15000,icon:'🛡'},double:{name:'ダブルコイン',cost:15,ms:10000,icon:'✦'},slow:{name:'スロー',cost:12,ms:5000,icon:'🐢',attack:true},smoke:{name:'スモーク',cost:14,ms:5000,icon:'☁',attack:true},ice:{name:'アイス',cost:12,ms:5000,icon:'❄',attack:true},barrier:{name:'バリア',cost:12,ms:5000,icon:'▦',attack:true},repair:{name:'リペア',cost:8,ms:0,icon:'🔧',attack:true}};
export const PADS=[{id:'jump0',x:-20.5,y:1,z:-20.5,kind:'jump'},{id:'jump1',x:20.5,y:1,z:19.5,kind:'jump'},{id:'portal0',x:-10.5,y:1,z:-20.5,kind:'portal'},{id:'portal1',x:10.5,y:1,z:19.5,kind:'portal'}];
// Fixed platform-mounted treasure, plus one elevated chest. All positions are public.
export const TREASURE=[{x:-20.5,y:1.65,z:-21.5},{x:-.5,y:1.65,z:-21.5},{x:19.5,y:1.65,z:19.5},{x:9.5,y:1.65,z:19.5}];
export const EVENT_NAMES=['GOLD RUSH','TREASURE HUNT','LOW GRAVITY','DOUBLE TIME','BUILD CHALLENGE'];
export const EVENT_MS=30000, EVENT_LENGTH=12000, FIELD_CAP=40;
export const active=(p,key,now)=>(p?.effects?.[key]||0)>now;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const mineKind=(x,y,z,salt)=>{if(y>=-1)return null;let h=((Math.imul(x+31,73856093)^Math.imul(y+5,19349663)^Math.imul(z+31,83492791)^salt)>>>0)%100;return h<4?'gem':h<12?'gold':null};
export const validNickname=s=>/^[A-Za-z][A-Za-z0-9]{0,17}$/.test(s);
export const cleanNickname=s=>String(s).replace(/[^A-Za-z0-9]/g,'').slice(0,18);
export const cleanCode=s=>String(s).replace(/[^A-Za-z0-9]/g,'').toUpperCase().slice(0,12);
export function lootPosition(c,now){return c.kind==='moving'?{...c,x:(c.trackX??0)+Math.sin((now-c.start)/1700)*(c.trackRange??17),z:c.trackZ??-24.25}:c}
const treasureSpots=g=>mapExtraSpots(g)?.treasures||TREASURE;
export function spawnLoot(wave,g){return Object.fromEntries(treasureSpots(g).map((x,i)=>['chest'+wave+'_'+i,{...x,kind:'chest',value:5}]))}
export function expansionInitial(now,settings){return {expansion:3,shopEnabled:settings.shopEnabled!==false,eventsEnabled:settings.eventsEnabled!==false,sabotage:settings.sabotage!==false,loot:spawnLoot(0,settings),lootWave:0,nextLoot:now+30000,event:null,eventIndex:-1,nextEvent:now+18000,barriers:{},mineSalt:Math.floor(Math.random()*2147483647)}}
export function fieldAward(p,value){let amount=Math.max(0,Math.min(value,FIELD_CAP-(p.fieldRound||0)));p.fieldRound=(p.fieldRound||0)+amount;p.coins+=amount;p.earned+=amount;p.fieldEarned=(p.fieldEarned||0)+amount;return amount}
export function tickExpansion(g,now){if(!g.expansion)return false;let changed=false;
 if(now>=g.nextLoot){g.lootWave++;g.loot={...Object.fromEntries(Object.entries(g.loot||{}).filter(([k,v])=>v.until>now)),...spawnLoot(g.lootWave,g)};g.nextLoot=now+30000;changed=true}
 if(g.eventsEnabled&&now>=g.nextEvent){let i=(g.eventIndex+1)%EVENT_NAMES.length;g.eventIndex=i;g.event={id:i+'_'+now,kind:EVENT_NAMES[i],end:Math.min(now+EVENT_LENGTH,g.end)};g.nextEvent=now+EVENT_MS;g.loot??={};if(i===0){for(let j=0;j<6;j++){const p=treasureSpots(g)[j%4];g.loot['shower'+now+'_'+j]={...p,x:p.x+(j>=4?.65:0),kind:'gold',value:10,until:g.event.end}}{const alt=mapDefinition(g),p=treasureSpots(g)[0];g.loot['moving'+now]=alt?{...p,kind:'gold',value:10,until:g.event.end}:{x:0,y:.82,z:-24.25,kind:'moving',value:10,start:now,until:g.event.end}}}if(i===1){g.loot['rare'+now]={...(mapDefinition(g)?treasureSpots(g)[1]:{x:20.5,y:1.75,z:-20.5}),kind:'rare',value:8,until:g.event.end}}changed=true}
 if(g.event&&now>=g.event.end){g.event=null;changed=true}for(const [id,v] of Object.entries(g.loot||{}))if(v.until&&v.until<=now){delete g.loot[id];changed=true}
 for(const [id,b] of Object.entries(g.barriers||{}))if(b.until<=now){delete g.barriers[id];g.terrainRevision=(g.terrainRevision||0)+1;changed=true}return changed}
export function resetField(p){p.fieldRound=0;p.encounterRound=0}
export function awardQuiz(p,game,s,ok,base,now){let bonus=0,reviewBonus=0,free='';if(!game.expansion)return {bonus,reviewBonus,free};p.streak=ok?(p.streak||0)+1:0;p.batchCorrect=ok?(p.batchCorrect||0)+1:0;
 if(ok){if(p.streak%5===0)bonus=5;else if(p.streak%3===0)bonus=3;if(s.review)reviewBonus=5;if(s.step===s.total&&p.batchCorrect===s.total&&game.shopEnabled){free=['speed','jump','magnet','radar','shield'][((p.batch||1)+(p.plot||0))%5];p.voucher=free}}
 const extra=bonus+reviewBonus;p.coins+=extra;p.earned+=extra;p.quizEarned=(p.quizEarned||0)+extra;return {bonus,reviewBonus,free}}
