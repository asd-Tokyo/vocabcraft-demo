import {elevatorAction} from './arena-elevator.mjs?v=36station';
import {mapId,isAkibaWide,mapDefinition,mapPlot,mapExtraSpots,mapWaterDepth,mapCoinSpots,mapApproaches,validMapId,mapField,sameMap} from './arena-map-select.mjs?v=36station';
import {chooseKnockback,flightActive} from './arena-motion.mjs?v=31';
import {encountersInitial,tickEncounters,encounterAction,duelActive,duelFor,RULES,shopGuardActive,clearShopGuard} from './arena-encounters.mjs?v=36station';
import {parseCSV,csvRows,grade,normalize,shuffle,escapeCSV} from './engine.mjs?v=31';
import {SHOP,PADS,FIELD_CAP,active,distance,mineKind,expansionInitial,spawnLoot,tickExpansion,fieldAward,resetField,awardQuiz,lootPosition} from './arena-expansion.mjs?v=36station';
import {WORLD_VERSION,isNewWorld,isLargeWorld,worldLimits,landmarkBlocks,landmarks,trampolines,worldArea,LANDMARK_BLOCKS,baseLandmark,riverCell,TRAMPOLINES,trampolineCell,trampolineLaunch} from './arena-world.mjs?v=36station';
export {WORLD_VERSION,isNewWorld,isLargeWorld,worldLimits,landmarkBlocks,landmarks,trampolines,worldArea,LANDMARK_BLOCKS,baseLandmark,riverCell,TRAMPOLINES,trampolineCell};
export const availablePads=g=>isNewWorld(g)?[...(mapExtraSpots(g)?.pads||PADS),...trampolines(g)]:PADS;
export {duelActive,duelFor};
export {escapeCSV,shuffle,SHOP,PADS,FIELD_CAP,active,mineKind,lootPosition};
export const COIN_VALUE={gold:10,silver:5,copper:1}, MATERIAL_COST={wood:1,stone:2,gem:3}, REMOVE_COST=20, MAX=40, EXPLORE_MS=60000, FEEDBACK_MS=650, WRONG_FEEDBACK_MS=1500, WORLD_RETURN_GRACE_MS=5000, ATTACK_COOLDOWN_MS=8000, DEFENSE_COOLDOWN_MS=8000, BUILD_BONUS_CAP=30;
export const GROUND_DEPTH=6, FALL_LIMIT=-7.2, MIN_POSITION_Y=-8, MAX_EXCAVATED=1600;
export const bounds=(x,y,z,g)=>{const l=worldLimits(g);return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(z)&&x>=l.min+1&&x<=l.max-1&&z>=l.min+1&&z<=l.max-1&&y>=0&&y<=l.maxY};
export const blockKey=(x,y,z)=>x+'_'+y+'_'+z;
export const plotOrigin=(p,g)=>mapPlot(g,p)||({x:-24+(p%8)*6,z:-14+Math.floor(p/8)*6});
export const own=(p,x,z,g)=>{const o=plotOrigin(p,g);return x>=o.x&&x<o.x+4&&z>=o.z&&z<o.z+4};
export const positionOk=(p,g)=>{const l=worldLimits(g);return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&p.x>=l.min+.2&&p.x<=l.max+.8&&p.z>=l.min+.2&&p.z<=l.max+.8&&p.y>=MIN_POSITION_Y&&p.y<=l.maxPosY};
export function parseArenaCSV(s){
 const rows=csvRows(s);if(!rows.length)throw Error('CSVが空です。見出しと問題を入力してください。');const h=rows[0].map(normalize),c=h.indexOf('time_seconds');if(c<0)throw Error('time_seconds 列が必要です（10 / 20 / 30）');
 const original=parseCSV(s);if(original.length!==rows.length-1)throw Error('問題行を確認してください');
 return original.map((q,i)=>{const sec=Number(rows[i+1][c]);if(![10,20,30].includes(sec))throw Error(rows[i+1].line+'行目：time_seconds は10・20・30のいずれかです。');return {...q,seconds:sec}})
}
export const buildBonus=p=>p?.expanded?Math.min(20,Math.floor(Math.max(0,p.buildValue||0)*.5)):Math.min(BUILD_BONUS_CAP,Math.max(0,p?.buildValue||0));
export const totalScore=p=>p?.expanded?((p.quizEarned||0)+Math.floor((p.fieldEarned||0)*.4)+buildBonus(p)):((p?.earned||0)+buildBonus(p));
export const canBuild=(g,p,x,y,z)=>{
 if(trampolineCell(g,x,z))return false;
 if(own(p.plot,x,z,g))return true;
 // Alternate map development districts are reserved for their assigned plot owner.
 if(mapDefinition(g)?.plots.some((_,i)=>own(i,x,z,g)))return false;
 const shared=!mapDefinition(g)&&z>=14&&z<=17&&x>=-22&&x<=22&&y<=3,land=isNewWorld(g)&&worldArea(x,z,g);
 if(!g.expansion||(!shared&&!land))return false;
 const cap=isLargeWorld(g)?160:isNewWorld(g)?40:20;
 return Object.values(g.blocks||{}).filter(b=>b.owner===p.uid&&(!mapDefinition(g)&&b.z>=14&&b.z<=17||isNewWorld(g)&&worldArea(b.x,b.z,g))).length<cap;
};
export function rankingValue(p,mode='score'){return mode==='earned'?p.earned||0:mode==='correct'?p.correct||0:totalScore(p)}
export function sortedPlayers(players,mode='score'){return Object.entries(players||{}).sort((a,b)=>rankingValue(b[1],mode)-rankingValue(a[1],mode)||b[1].correct-a[1].correct||b[1].earned-a[1].earned||a[1].plot-b[1].plot)}
export const explorationMs=g=>g.exploreMs??EXPLORE_MS;
export const freeExploration=g=>g?.exploreMs===0;
export const nextExplorationAt=(g,now)=>freeExploration(g)?g.end+1:now+explorationMs(g);
export function returnToExploration(g,sessions,uid,at){const p=g.players[uid];sessions[uid]=null;p.exploreStartedAt=at;p.nextAt=nextExplorationAt(g,at);if(g.expansion)resetField(p)}
export function explorationRemaining(g,uid,now){const p=g?.players?.[uid],total=explorationMs(g||{});return total===0?null:!p||!Number.isFinite(p.nextAt)||p.nextAt<=0?null:Math.max(0,Math.min(total,p.nextAt-now))}
export const feedbackDelay=(g,ok)=>g?.manualReturn?1250:ok?FEEDBACK_MS:WRONG_FEEDBACK_MS;
export function reward(start,deadline,answeredAt,type='choice'){if(type==='text')return 30;const duration=Math.max(1,deadline-start),remain=Math.max(0,Math.min(1,(deadline-answeredAt)/duration));return 30+Math.floor(5*remain)}
// Parkour practice platforms: low, separate from all 40 plots. Each is one block high.
export const platforms=[];for(let i=0;i<10;i++){const x=-21+(i%5)*10,z=i<5?-21:19;for(let dx=0;dx<2;dx++)for(let dz=0;dz<2;dz++)platforms.push({x:x+dx,y:0,z:z+dz})}
const platformKeys=new Set(platforms.map(p=>blockKey(p.x,p.y,p.z)));
export const worldPlatforms=g=>mapDefinition(g)?[]:platforms;
export const fixed=(x,y,z,g)=>!mapDefinition(g)&&platformKeys.has(blockKey(x,y,z));
export const terrainBounds=(x,y,z,g)=>{const l=worldLimits(g);return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(z)&&x>=l.min+1&&x<=l.max-1&&z>=l.min+1&&z<=l.max-1&&y>=-GROUND_DEPTH&&y<=-1};
export function terrainSolid(holes,x,y,z,g){const l=worldLimits(g);return x>=l.min&&x<=l.max&&z>=l.min&&z<=l.max&&y>=-GROUND_DEPTH&&y<=-1&&!holes?.[blockKey(x,y,z)]}
export const worldTerrainSolid=(g,x,y,z)=>terrainSolid(g?.holes,x,y,z,g)&&!(mapDefinition(g)?y>=-mapWaterDepth(g,x,z):isNewWorld(g)&&y===-1&&riverCell(x,z,g));
export const worldSolid=(g,x,y,z)=>y<0?worldTerrainSolid(g,x,y,z):!!(fixed(x,y,z,g)||g?.blocks?.[blockKey(x,y,z)]||baseLandmark(g,x,y,z)||g?.barriers?.[blockKey(x,y,z)]);
export function safeRespawn(holes,blocks,x,z,game=null){
 // Prefer intact, unobstructed nearby ground. An unmineable perimeter guarantees a fallback.
 const g=game||{holes,blocks},l=worldLimits(g);
 const ok=(xx,zz)=>worldTerrainSolid(g,xx,-1,zz)&&!trampolineCell(g,xx,zz)&&![0,1,2,3,4,5,6,7,8].some(y=>worldSolid(g,xx,y,zz))&&(xx===l.min||xx===l.max||zz===l.min||zz===l.max||[[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dz])=>worldTerrainSolid(g,xx+dx,-1,zz+dz)));
 const xx=Math.max(l.min,Math.min(l.max,Math.floor(x))),zz=Math.max(l.min,Math.min(l.max,Math.floor(z)));
 for(let r=0;r<=l.max-l.min;r++){let best=null,dist=Infinity;const low=Math.max(l.min,zz-r),high=Math.min(l.max,zz+r);const check=(a,b)=>{if(!ok(a,b))return;const d=(a+.5-x)**2+(b+.5-z)**2;if(d<dist){dist=d;best={x:a+.5,y:6,z:b+.5}}};for(let a=Math.max(l.min,xx-r);a<=Math.min(l.max,xx+r);a++){if(Math.abs(a-xx)===r){for(let b=low;b<=high;b++)check(a,b)}else{if(zz-r>=l.min)check(a,zz-r);if(r>0&&zz+r<=l.max)check(a,zz+r)}}if(best)return best}
 return {x:l.min+.5,y:6,z:l.min+.5};
}
export function spawnCoins(generation,blocks={},random=Math.random,holes={},game=null){
 // 15 on jump platforms, remaining coins distributed in the open or atop
 // one-block-high player structures. Exactly 20 gold / 30 silver / 50 copper.
 const g=game||{blocks,holes},alt=mapDefinition(g),hd=isAkibaWide(g);
 let slots=[],used=new Set();const slotKey=(x,y,z)=>alt?x+'_'+Math.floor(y)+'_'+z:x+'_'+z;const add=(x,y,z)=>{let k=slotKey(x,y,z);if(used.has(k))return false;used.add(k);slots.push({x,y,z});return true};
 // Supplied landmark/floor coins are only used if their support remains and room is clear.
 if(alt){
  const possible=mapCoinSpots(g).filter(c=>{const x=Math.floor(c.x),z=Math.floor(c.z),y=Math.floor(c.y);return worldSolid(g,x,y-1,z)&&!worldSolid(g,x,y,z)&&!worldSolid(g,x,y+1,z)&&!trampolineCell(g,x,z)});
  // Reserve one reachable reward at every distinct height before random scatter.
  if(hd){const mall=landmarks(g).find(a=>a.id==='akiba-mall');if(mall)for(let y=0;y<=40;y+=5){const v=possible.filter(c=>Math.floor(c.y)===y&&c.x>=mall.xmin&&c.x<mall.xmax+1&&c.z>=mall.zmin&&c.z<mall.zmax+1);if(v.length){const c=v[Math.min(v.length-1,Math.floor(random()*v.length))];add(c.x,c.y,c.z)}}}
  const buckets=new Map();for(const c of possible){const y=Math.floor(c.y);if(!buckets.has(y))buckets.set(y,[]);buckets.get(y).push(c)}
  for(const c of [...buckets.values()].map(b=>b[Math.min(b.length-1,Math.floor(random()*b.length))]))if(slots.length<(hd?100:42))add(c.x,c.y,c.z);
  if(hd){const areas=new Map();for(const c of possible){const a=worldArea(Math.floor(c.x),Math.floor(c.z),g);if(a){if(!areas.has(a.id))areas.set(a.id,[]);areas.get(a.id).push(c)}}for(const list of areas.values()){if(slots.length>=75)break;const c=list[Math.min(list.length-1,Math.floor(random()*list.length))];add(c.x,c.y,c.z)}}
  for(let i=possible.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[possible[i],possible[j]]=[possible[j],possible[i]]}
  for(const c of possible){if(slots.length>=(hd?100:42))break;add(c.x,c.y,c.z)}
 }
 for(let i=0;!alt&&i<20;i++){let p=platforms[i*2];if(!worldSolid(g,p.x,1,p.z)&&!worldSolid(g,p.x,2,p.z))add(p.x+.5,1.75,p.z+.5)}
 if(!alt&&isNewWorld(g)){let n=0;for(const b of landmarkBlocks(g)){if(n>=12)break;if((b.area==='mountain'||b.area==='bridge')&&baseLandmark(g,b.x,b.y,b.z)&&!worldSolid(g,b.x,b.y+1,b.z)&&!worldSolid(g,b.x,b.y+2,b.z)&&add(b.x+.5,b.y+1.75,b.z+.5))n++}}
 for(const b of Object.values(blocks))if(b.y===0&&!worldSolid(g,b.x,1,b.z)&&!worldSolid(g,b.x,2,b.z)&&slots.length<35)add(b.x+.5,1.75,b.z+.5);
 const pool=[],outer=[],l=worldLimits(g);
 const groundCoin=(x,z)=>x>=l.min+2&&x<=l.max-1&&z>=l.min+2&&z<=l.max-1&&!used.has(slotKey(x+.5,.82,z+.5))&&!worldSolid(g,x,0,z)&&!worldSolid(g,x,1,z)&&!trampolineCell(g,x,z)&&worldTerrainSolid(g,x,-1,z);
 if(hd&&slots.length<100){const spots=[...mapApproaches(g),...(mapExtraSpots(g)?.points||[])];for(let i=0;i<2400&&spots.length&&slots.length<100;i++){const [cx,cz]=spots[i%spots.length],x=Math.floor(cx)+Math.floor(random()*21)-10,z=Math.floor(cz)+Math.floor(random()*21)-10;if(groundCoin(x,z))add(x+.5,.82,z+.5)}}
 // Old maps maintain their former spawn distribution; HD avoids a city-wide scan in normal play. A rare last-resort scan handles renovation of nearly all candidate cells.
 if(!hd||slots.length<100)for(let x=l.min+2;x<=l.max-1;x++)for(let z=l.min+2;z<=l.max-1;z++)if(!used.has(slotKey(x+.5,.82,z+.5))&&!worldSolid(g,x,0,z)&&!worldSolid(g,x,1,z)&&!trampolineCell(g,x,z)&&worldTerrainSolid(g,x,-1,z))(Math.abs(x)<25&&Math.abs(z)<25?pool:outer).push([x,z]);
 const mix=p=>{for(let i=p.length-1;i>0;i--){let j=Math.min(i,Math.floor(random()*(i+1)));[p[i],p[j]]=[p[j],p[i]]}};
 mix(pool);mix(outer);
 // Keep most coins within the shared town, and reserve small clusters beside
 // landmark approaches. The whole landscape stays editable and explorable.
 if(isLargeWorld(g)){
  const approaches=alt?mapApproaches(g):[[-25,-23],[-15,-23],[16,-28],[25,-26],[-26,4],[-18,33],[-7,32],[31,24],[31,-24]];
  for(const [cx,cz] of approaches){let count=0;for(const [x,z] of outer){if(count>=2||slots.length>=49)break;if(Math.abs(x-cx)<=5&&Math.abs(z-cz)<=5&&add(x+.5,.82,z+.5))count++}}
  for(const [x,z] of outer){if(slots.length>=52)break;if(Math.abs(x)<=45&&Math.abs(z)<=40)add(x+.5,.82,z+.5)}
 }
 for(const [x,z] of [...pool,...outer]){if(slots.length>=100)break;add(x+.5, .82,z+.5)}
 if(slots.length!==100)throw Error(' coin spawn capacity');
 let kinds=Array.from({length:100},(_,i)=>i<20?'gold':i<50?'silver':'copper');
 for(let i=kinds.length-1;i>0;i--){let j=Math.min(i,Math.floor(random()*(i+1)));[kinds[i],kinds[j]]=[kinds[j],kinds[i]]}
 return Object.fromEntries(slots.map((p,i)=>['g'+generation+'c'+i,{...p,kind:kinds[i]}]))
}
export function initialGame(members,now,settings){
 const minutes=Number.isInteger(settings.minutes)&&(settings.minutes===1||settings.minutes>=3&&settings.minutes<=30)?settings.minutes:10;
 const batchSize=Number.isInteger(settings.batchSize)&&settings.batchSize>=3&&settings.batchSize<=7?settings.batchSize:5;
 const configured=Number.isInteger(settings.exploreMs)&&settings.exploreMs>=0&&settings.exploreMs<=300000&&(settings.exploreMs===0||settings.exploreMs>=10000)?settings.exploreMs:EXPLORE_MS;
 const exploreMs=configured===0?0:Math.min(configured,minutes===1?25000:minutes*60000-25000),manualReturn=!!settings.manualReturn,quizStartMode=settings.quizStartMode==='key'?'key':'auto',rankMode=['score','earned','correct'].includes(settings.rankMode)?settings.rankMode:'score';
 let players={};Object.entries(members).sort((a,b)=>a[1].joined-b[1].joined||a[0].localeCompare(b[0])).forEach(([id,m],i)=>players[id]={name:m.name,plot:i,coins:0,earned:0,correct:0,attempts:0,built:0,buildValue:0,picked:0,removed:0,quizEarned:0,fieldEarned:0,ack:0,feedback:'',batch:0,cursor:0,exploreStartedAt:now,nextAt:exploreMs===0?now+minutes*60000+1:now+exploreMs});
 if(settings.expansion)for(const [uid,p] of Object.entries(players))Object.assign(p,{uid,expanded:true,fieldRound:0,streak:0,batchCorrect:0,questionCount:0,reviewQueue:[],effects:{}});
 if(settings.mapId!=null&&!validMapId(settings.mapId))throw Error('不明なマップ');
 const mapSettings={...settings,...(settings.mapId&&settings.mapId!=='normal'?{worldVersion:WORLD_VERSION}:{})};
 const game={...(settings.expansion?expansionInitial(now,mapSettings):{}),...([1,WORLD_VERSION].includes(mapSettings.worldVersion)?{worldVersion:mapSettings.worldVersion}:{}),...mapField(mapSettings),...(isAkibaWide(mapSettings)?{liftEnabled:true}:{}),effectsEnabled:settings.effectsEnabled!==false,bgmEnabled:settings.bgmEnabled!==false,status:'playing',start:now,end:now+minutes*60000,batchSize,exploreMs,manualReturn,quizStartMode,rankMode,players,coins:{},generation:0,terrainRevision:0,blocks:{},holes:{}};game.coins=spawnCoins(0,game.blocks,Math.random,game.holes,game);const encounter=encountersInitial(now,settings);if(encounter)game.encounter=encounter;return game
}
const validId=s=>typeof s==='string'&&s.length>0&&s.length<=50;
export function beginQuestion(game,uid,deck,at,step=1,previous=null){
 const p=game.players[uid],batch=previous?.batch??(p.batch+1);let index=Number.isInteger(p.cursor)?p.cursor%deck.length:((batch-1)*game.batchSize+step-1)%deck.length,review=false;
 if(p.resumeQuestion){({index,review}=p.resumeQuestion);delete p.resumeQuestion;if(game.expansion&&step===1)p.batchCorrect=0}
 else{if(game.expansion){if(step===1)p.batchCorrect=0;p.questionCount=(p.questionCount||0)+1;const queue=p.reviewQueue||[];let k=queue.findIndex(v=>v.due<=p.questionCount&&v.index!==p.lastQuestion);if(k>=0){index=queue[k].index;queue.splice(k,1);review=true}p.reviewQueue=queue;p.lastQuestion=index}if(!review)p.cursor=(index+1)%deck.length}
 const q=deck[index];
 const start=at,deadline=Math.min(game.end,at+q.seconds*1000);
 clearShopGuard(p);p.batch=batch;p.nextAt=0;p.exploreStartedAt=0;
 return {phase:'question',id:'b'+batch+'q'+step,batch,step,total:game.batchSize,index,review,start,deadline,seconds:q.seconds,type:q.type,question:q.question,...(previous?.phase==='feedback'?{previousFeedbackId:previous.id}:{}),...(q.type==='choice'?{options:q.options}:{})}
}
export function finishQuestion(game,uid,s,deck,at,answer,timeout=false){
 const p=game.players[uid],q=deck[s.index];p.lastCompletedQuiz=s.id;const ok=!timeout&&at>=s.start&&at<=s.deadline&&grade(q,answer),value=ok?reward(s.start,game.expansion?s.start+s.seconds*1000:s.deadline,at,q.type):0;
 if(!timeout||game.expansion)p.attempts++;if(ok){p.correct++;p.coins+=value;p.earned+=value;p.quizEarned=(p.quizEarned||0)+value}
 if(game.expansion){p.reviewQueue=(p.reviewQueue||[]).filter(v=>v.index!==s.index);if(!ok)p.reviewQueue.push({index:s.index,due:(p.questionCount||0)+3});p.reviewQueue=p.reviewQueue.slice(-12)}
 const extra=awardQuiz(p,game,s,ok,value,at);
 return {...s,phase:'feedback',ok,reward:value+extra.bonus+extra.reviewBonus,...extra,answer:timeout?'':String(answer),correctAnswer:q.type==='choice'?q.answer:q.accepted.join(' / '),correctText:q.type==='choice'?q.options[Number(q.answer)-1]:q.accepted.join(' / '),timedOut:timeout,advanceAt:at+feedbackDelay(game,ok)}
}
export function stepClock(game,sessions,deck,now,positions={}){
 if(game.status!=='playing')return false;
 if(now>=game.end){game.status='finished';for(const uid of Object.keys(sessions))sessions[uid]=null;return true}
 let changed=tickExpansion(game,now);
 if(game.encounter){
  // Terrain cannot change during encounter processing; discard caches before the next tick.
  const useCache=Object.keys(positions).length>=8,columns=new Map(),solids=new Map(),ground=new Map();
  const cached=(cache,key,fn)=>{if(!useCache)return fn();if(cache.has(key))return cache.get(key);const v=fn();cache.set(key,v);return v};
  const terrain=useCache?(g,x,y,z)=>cached(ground,blockKey(x,y,z),()=>worldTerrainSolid(g,x,y,z)):worldTerrainSolid;
  const solid=useCache?(g,x,y,z)=>cached(solids,blockKey(x,y,z),()=>worldSolid(g,x,y,z)):worldSolid;
  const clearColumn=(g,x,z)=>terrainBounds(x,-1,z,g)&&terrain(g,x,-1,z)&&![0,1,2,3].some(y=>solid(g,x,y,z));
  const column=useCache?(g,x,z)=>cached(columns,x+','+z,()=>clearColumn(g,x,z)):clearColumn;
  changed=tickEncounters(game,sessions,now,positions,{walkable:(g,x,z)=>terrainBounds(x,-1,z,g)&&terrain(g,x,-1,z)&&!solid(g,x,0,z)&&!solid(g,x,1,z),monsterWalkable:(g,x,z)=>{for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if(!column(g,x+dx,z+dz))return false;return true},safe:(x,z)=>safeRespawn(game.holes,game.blocks,x,z,game),knockback:(p,m)=>chooseKnockback(game,p,m,solid,terrain,worldLimits,trampolineCell)})||changed;
 }
 for(const [uid,p] of Object.entries(game.players)){let s=sessions[uid];if(duelActive(game,uid))continue;
  if(s?.phase==='question'&&now>s.deadline+300){sessions[uid]=finishQuestion(game,uid,s,deck,now,'',true);changed=true;continue}
  if(s?.phase==='feedback'&&now>=s.advanceAt){if(game.manualReturn)continue;if(s.step<s.total){sessions[uid]=beginQuestion(game,uid,deck,now,s.step+1,s)}else{returnToExploration(game,sessions,uid,Math.min(now,s.advanceAt))}changed=true;continue}
  if(!s&&!freeExploration(game)&&p.nextAt>0&&now>=p.nextAt){
   if(game.quizStartMode==='key'){sessions[uid]={phase:'ready',id:'ready'+(p.batch+1),readyAt:p.nextAt};clearShopGuard(p);p.nextAt=0;p.exploreStartedAt=0}
   else sessions[uid]=beginQuestion(game,uid,deck,now);
   changed=true
  }
 }return changed
}
function nearCoin(pos,c){return Math.hypot(pos.x-c.x,pos.z-c.z)<=.86&&Math.abs(pos.y+.82-c.y)<=.60}
function nearBlock(pos,b){return Math.hypot(pos.x-(b.x+.5),pos.y+(pos.crouched===true?.76:1.62)-(b.y+.5),pos.z-(b.z+.5))<=7.6}
function overlap(pos,b){return Math.abs(pos.x-(b.x+.5))<.79&&Math.abs(pos.z-(b.z+.5))<.79&&pos.y<b.y+1&&pos.y+1.70>b.y}
export function applyAction(game,sessions,deck,uid,req,pos,now,random=Math.random,positions={}){
 const p=game.players[uid];if(!p||!req||!Number.isInteger(req.seq)||req.seq!==p.ack+1)return false;
 p.ack=req.seq;p.feedback='';const fail=m=>{p.feedback=m;return true};
 if(game.status!=='playing'||req.at>game.end||req.at>now+1000)return fail('大会終了');
 const s=sessions[uid];
 // The close command is accepted on its own even if a quiz starts concurrently.
 // All other actions terminate protection; a shopper cannot fight, collect or build while protected.
 if(req.op==='pick'&&req.id==='shop:guard-close'){clearShopGuard(p);return true}
 if(!(req.op==='pick'&&req.id==='shop:guard-open'))clearShopGuard(p);
 if(req.op==='answer'&&typeof req.id==='string'&&req.id.startsWith('duel:type:'))return encounterAction(game,sessions,uid,req,null,now,positions,fail);
 if(duelActive(game,uid))return fail('タイピング対戦中です');
 if(req.op==='answer'){
  if(!s||s.phase!=='question'||s.id!==req.id||typeof req.answer!=='string'||!req.answer.trim())return fail('この問題は終了しています');
  const received=req.at;if(received<s.start||received>s.deadline)return fail('制限時間を過ぎました');
  sessions[uid]=finishQuestion(game,uid,s,deck,received,req.answer); // feedback begins at actual receive time, capped by host update
  // Preserve the individual answer time, while retaining readable feedback if delivery was delayed.
  sessions[uid].advanceAt=Math.max(received+feedbackDelay(game,sessions[uid].ok),now+(sessions[uid].ok?300:1000));
  return true
 }
 if(req.op==='next'){
  // Set-specific explicit T request is accepted once in any exploration mode.
  if(req.id==='start:b'+(p.batch+1)&&(!s||s.phase==='ready')&&!flightActive(p,now)&&now<game.end&&p.nextAt>=0){sessions[uid]=beginQuestion(game,uid,deck,now);return true}
  if(!s&&freeExploration(game)&&req.id==='free'&&!flightActive(p,now)&&now<game.end){sessions[uid]=beginQuestion(game,uid,deck,now);return true}
  if(s?.phase==='ready'&&s.id===req.id&&game.quizStartMode==='key'&&req.at>=s.readyAt&&now<game.end){sessions[uid]=beginQuestion(game,uid,deck,now);return true}
  if(s?.phase==='feedback'&&s.id===req.id){if(req.answer==='world'||s.step>=s.total){returnToExploration(game,sessions,uid,now)}else sessions[uid]=beginQuestion(game,uid,deck,now,s.step+1,s);return true}
  // Return is a set-level choice after the first graded question. An already
  // submitted click remains valid even if the host has advanced or timed out
  // another question in that same set. Never apply to a newer set.
  if(req.answer==='world'){
   const match=/^b(\d+)q(\d+)$/.exec(req.id||'');
   const batch=match?Number(match[1]):0,step=match?Number(match[2]):0;
   if(s&&batch===s.batch&&step>=1&&step<s.step){
    if(s.phase==='question')p.resumeQuestion={index:s.index,review:!!s.review};
    if(s.phase==='question'||s.phase==='feedback'){returnToExploration(game,sessions,uid,now);return true}
   }
   if(!s&&batch===p.batch&&step>=1&&step<=game.batchSize&&p.lastCompletedQuiz?.startsWith('b'+batch+'q'))return true;
  }
  return fail('次の問題に進めません')
 }
 if(flightActive(p,now))return fail('吹き飛ばされている間は操作できません');
 if(active(p,'freeze',now))return fail('凍結中です');
 if(s||p.nextAt>0&&(req.at>=p.nextAt||game.expansion&&now>=p.nextAt))return fail('探索時間が終了しました');
 // Positions are written by the authenticated student, not scores. A collision claim
 // is checked against the recent shared position and the claimed location.
 const rp={x:req.px,y:req.py,z:req.pz,crouched:pos?.crouched===true};if(!sameMap(game,req)||!sameMap(game,pos)||!positionOk(rp,game)||!positionOk(pos,game)||Math.abs(req.at-pos.at)>5000||Math.hypot(rp.x-pos.x,rp.y-pos.y,rp.z-pos.z)>2.5)return fail('位置の同期を待ってください');
 if(req.op==='pick'){
  if(typeof req.id==='string'&&req.id.startsWith('lift:'))return fail(game.liftEnabled===true?elevatorAction(game,uid,req,rp,pos,now,positions,worldSolid):'教員画面を更新して新しい大会を開始してください');
  if(req.id==='shop:guard-open'){
   if(!game.shopEnabled||!game.encounter?.monsterEnabled)return fail('鬼からのショップ保護は無効です');
   if((p.shopGuard?.readyAt||0)>now)return fail('ショップ保護は再使用待ちです');
   p.shopGuard={until:now+RULES.shopGuardMs,readyAt:now+RULES.shopGuardCooldown,x:rp.x,y:rp.y,z:rp.z};
   p.feedback='ショップ保護：最大8秒';return true;
  }
  if(game.encounter&&typeof req.id==='string'&&/^(power:|duel:)/.test(req.id))return encounterAction(game,sessions,uid,req,rp,now,{...positions,[uid]:pos},fail);
  if(game.expansion&&typeof req.id==='string'&&/^(shop:|pad:|loot:)/.test(req.id))return expansionAction(game,sessions,uid,req,rp,now,positions,fail);
  let c=game.coins?.[req.id];if(!validId(req.id)||!c||!(nearCoin(rp,c)||(game.expansion&&active(p,'magnet',req.at)&&distance(rp,c)<=3&&Math.abs(rp.y+.82-c.y)<=.85)))return fail('コインはすでに取得済みか、離れています');
  if(p.lastPick&&req.at-p.lastPick<350)return fail('少し待ってください');
  let value=COIN_VALUE[c.kind];if(game.expansion){if((p.fieldRound||0)>=FIELD_CAP)return fail('探索報酬上限：次のクイズへ');if(active(p,'double',req.at)||game.event?.kind==='DOUBLE TIME'&&game.event.end>req.at)value*=2;if(game.event?.kind==='GOLD RUSH'&&game.event.end>req.at&&c.kind==='gold')value+=2;value=fieldAward(p,value)}else{p.coins+=value;p.earned+=value;p.fieldEarned=(p.fieldEarned||0)+value}delete game.coins[req.id];p.lastPick=req.at;p.picked++;p.feedback=(c.kind==='gold'?'金':c.kind==='silver'?'銀':'銅')+'コイン +'+value;
  if(!Object.keys(game.coins).length){game.generation++;game.coins=spawnCoins(game.generation,game.blocks,random,game.holes,game);p.feedback+=' · 100枚復活！'}return true
 }
 if(req.op==='place'){
  const b={x:req.x,y:req.y,z:req.z,owner:uid,type:req.type},k=blockKey(b.x,b.y,b.z);
  if(!bounds(b.x,b.y,b.z,game)||!canBuild(game,p,b.x,b.y,b.z)||!MATERIAL_COST[b.type]||worldSolid(game,b.x,b.y,b.z)||!nearBlock(rp,b)||overlap(rp,b))return fail('設置できない位置です');
  if(Object.entries(positions).some(([other,v])=>other!==uid&&game.players[other]&&positionOk(v,game)&&Number.isFinite(v.at)&&Math.abs(now-v.at)<=5000&&overlap(v,b)))return fail('仲間がいる場所には置けません');
  if(![[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]].some(([dx,dy,dz])=>worldSolid(game,b.x+dx,b.y+dy,b.z+dz)))return fail('隣接ブロックが必要です');
  // Prevent sealing an uncollected floating coin inside a block.
  if(Object.values(game.coins||{}).some(c=>Math.floor(c.x)===b.x&&Math.floor(c.y)===b.y&&Math.floor(c.z)===b.z))return fail('コインのある場所には置けません');
  if(p.coins<MATERIAL_COST[b.type])return fail('コインが足りません');
  p.coins-=MATERIAL_COST[b.type];p.built++;p.buildValue=(p.buildValue||0)+MATERIAL_COST[b.type];game.blocks??={};game.blocks[k]=b;game.terrainRevision=(game.terrainRevision||0)+1;p.feedback='ブロック設置';
  if(game.expansion&&p.built>=8&&!p.beacon&&Object.values(game.blocks).some(v=>v.owner===uid&&v.y>=2)){p.beacon=true;p.feedback+=' · ビーコン完成！ +'+fieldAward(p,6)}
  if(game.expansion&&game.event?.kind==='BUILD CHALLENGE'&&game.event.end>req.at){if(p.buildEvent!==game.event.id){p.buildEvent=game.event.id;p.buildEvents=[]}p.buildEvents??=[];if(!p.buildEvents.includes(k))p.buildEvents.push(k);if(p.buildEvents.length===3&&!p.buildClaim?.[game.event.id]){p.buildClaim={[game.event.id]:true};p.feedback+=' · 建築ミッション +'+fieldAward(p,5)}}return true
 }
 if(req.op==='remove'){
  // Terrain is shared, and removal is validated by the authoritative host.
  if(terrainBounds(req.x,req.y,req.z,game)){
   const b={x:req.x,y:req.y,z:req.z},k=blockKey(b.x,b.y,b.z);game.holes??={};
   if(!worldTerrainSolid(game,b.x,b.y,b.z)||trampolineCell(game,b.x,b.z)||worldSolid(game,b.x,0,b.z)||!nearBlock(rp,b))return fail('この地面は掘れません');
   if(Object.keys(game.holes).length>=MAX_EXCAVATED)return fail('掘削上限に達しました');
   if(p.lastDig!=null&&req.at-p.lastDig<180)return fail('少し待ってください');
   // Require an exposed face so buried layers cannot be removed remotely.
   if(![[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].some(([dx,dy,dz])=>b.y+dy>=0||((b.y+dy)>=-GROUND_DEPTH&&!worldTerrainSolid(game,b.x+dx,b.y+dy,b.z+dz))))return fail('先に表面を掘ってください');
   game.holes[k]=b;game.terrainRevision=(game.terrainRevision||0)+1;p.lastDig=req.at;p.feedback='地面を掘削';if(game.expansion){const mineral=mineKind(b.x,b.y,b.z,game.mineSalt);if(mineral){const value=fieldAward(p,mineral==='gem'?5:3);p.feedback+=' · '+(mineral==='gem'?'宝石':'金鉱')+' +'+value;p.mined=(p.mined||0)+1}}return true;
  }
  const k=blockKey(req.x,req.y,req.z),b=game.blocks?.[k];
  if(!b&&bounds(req.x,req.y,req.z,game)&&isNewWorld(game)){
   const base=baseLandmark(game,req.x,req.y,req.z);
   if(base){
    if(!nearBlock(rp,base)||![[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]].some(([dx,dy,dz])=>!worldSolid(game,base.x+dx,base.y+dy,base.z+dz)))return fail('露出した建造物のブロックを狙ってください');
    game.holes??={};if(Object.keys(game.holes).length>=MAX_EXCAVATED)return fail('撤去上限に達しました');
    if(p.lastDig!=null&&req.at-p.lastDig<180)return fail('少し待ってください');
    game.holes[k]={x:base.x,y:base.y,z:base.z};game.terrainRevision=(game.terrainRevision||0)+1;p.lastDig=req.at;p.feedback='共有建造物を撤去';
    // Bring a coin supported by the removed cube down to the next solid surface.
    for(const c of Object.values(game.coins||{}))if(Math.floor(c.x)===base.x&&Math.floor(c.z)===base.z&&Math.floor(c.y)===base.y+1){let y=base.y-1;while(y>=-GROUND_DEPTH&&!worldSolid(game,base.x,y,base.z))y--;if(y>=-GROUND_DEPTH)c.y=y+1.75;}
    return true
   }
  }
  if(!b||!nearBlock(rp,b))return fail('撤去できません');
  const cost=b.owner===uid?0:REMOVE_COST;if(p.coins<cost)return fail('相手のブロック撤去には20コイン必要です');
  const victim=game.players[b.owner];
  if(cost&&game.expansion){if(!game.sabotage)return fail('妨害は無効です');if(sessions[b.owner]||victim?.nextAt<=now)return fail('クイズ中の相手は保護されています');if(active(victim,'shield',now))return fail('シールドで保護されています');if((p.lastAttackAt||0)&&req.at-p.lastAttackAt<15000||victim?.lastHitAt!=null&&req.at-victim.lastHitAt<15000)return fail('15秒間の妨害保護中です')}
  if(cost&&p.lastAttackAt!=null&&req.at-p.lastAttackAt<ATTACK_COOLDOWN_MS)return fail('相手ブロックの撤去は8秒間隔です');
  if(cost&&victim?.lastHitAt!=null&&req.at-victim.lastHitAt<DEFENSE_COOLDOWN_MS)return fail('相手は8秒間の建築保護中です');
  p.coins-=cost;if(cost){p.removed++;p.lastAttackAt=req.at;if(victim)victim.lastHitAt=req.at}
  if(victim){victim.built=Math.max(0,victim.built-1);victim.buildValue=Math.max(0,(victim.buildValue||0)-(MATERIAL_COST[b.type]||0))}
  if(cost&&game.expansion&&victim)victim.repairBlock=b;delete game.blocks[k];game.terrainRevision=(game.terrainRevision||0)+1;p.feedback=cost?'相手ブロックを撤去 −20コイン':'自分のブロックを撤去';return true
 }
 return fail('不明な操作')
}

function expansionAction(g,sessions,uid,req,rp,now,positions,fail){
 const p=g.players[uid],id=req.id,at=req.at;
 if(id.startsWith('loot:')){
  const k=id.slice(5),c=g.loot?.[k];if(!c||c.until&&c.until<=now||!nearCoin(rp,lootPosition(c,req.at)))return fail('宝箱に近づいてください');
  if((p.fieldRound||0)>=FIELD_CAP)return fail('探索報酬上限：次のクイズへ');const value=fieldAward(p,c.value);delete g.loot[k];p.treasures=(p.treasures||0)+1;p.feedback=(c.kind==='gold'||c.kind==='moving'?'イベントコイン！ +':'宝箱発見！ +')+value;return true;
 }
 if(id.startsWith('pad:')){
  const [,padId,headingText]=id.split(':');const q=availablePads(g).find(p=>p.id===padId);if(!q||distance(q,rp)>.9||Math.abs(q.y-rp.y)>.6)return fail('台に乗ってください');if(p.padAt!=null&&at-p.padAt<3500)return fail('台は充電中です');
  p.padAt=at;if(q.kind==='trampoline'){
   const observed=positions[uid],fresh=observed&&Number.isFinite(observed.headingAt)&&Math.abs(at-observed.headingAt)<=650&&Math.hypot(observed.hx,observed.hz)>.1;
   const deg=headingText!==undefined&&/^\d{1,3}$/.test(headingText)?Number(headingText):NaN,a=deg*Math.PI/180;
   const direction=fresh?{x:observed.hx,z:observed.hz}:Number.isFinite(deg)&&deg<360?{x:Math.sin(a),z:-Math.cos(a)}:null;
   p.launch=trampolineLaunch(q,req.seq,at,direction,!isLargeWorld(g))
  }else if(q.kind==='jump')p.launch={seq:req.seq,at};else{const d=availablePads(g).find(v=>v.kind==='portal'&&v.id!==q.id);p.warp={seq:req.seq,x:d.x,y:d.y,z:d.z}}p.feedback=q.kind==='trampoline'?'トランポリン！ 約60ブロックジャンプ':q.kind==='jump'?'ジャンプ台！':'ポータル移動';return true
 }
 if(!g.shopEnabled)return fail('ショップは無効です');
 const parts=id.split(':'),name=parts[1],item=Object.hasOwn(SHOP,name)?SHOP[name]:null;if(!item)return fail('不明なアイテム');if(item.attack&&!g.sabotage)return fail('妨害は無効です');if(p.shopAt!=null&&at-p.shopAt<1500)return fail('アイテムは1.5秒間隔です');if(active(p,name,now))return fail('使用中です');
 let cost=p.voucher===name?0:item.cost;if(p.coins<cost)return fail('コインが足りません');
 let target=null,barrier=null,repair=null;
 if(['slow','smoke','ice'].includes(name)){
  if(p.lastAttackAt!=null&&at-p.lastAttackAt<15000)return fail('妨害は15秒間隔です');
  target=Object.entries(positions).filter(([id,v])=>id!==uid&&g.players[id]&&positionOk(v,g)&&now-v.at<5000&&!sessions[id]&&g.players[id].nextAt>now&&distance(v,rp)<=6&&Math.abs(v.y-rp.y)<3&&!active(g.players[id],'shield',now)&&(g.players[id].lastHitAt==null||at-g.players[id].lastHitAt>=15000)).sort((a,b)=>distance(a[1],rp)-distance(b[1],rp))[0];
  if(!target)return fail('6m以内に妨害可能な相手がいません');
 }
 if(name==='barrier'){
  if(p.lastAttackAt!=null&&at-p.lastAttackAt<15000)return fail('妨害は15秒間隔です');
  const [x,y,z]=parts.slice(2).map(Number);barrier={x,y,z,owner:uid,until:now+item.ms};const k=blockKey(x,y,z);
  if(!bounds(x,y,z,g)||y!==0||!nearBlock(rp,barrier)||overlap(rp,barrier)||!worldTerrainSolid(g,x,-1,z)||worldSolid(g,x,y,z)||trampolineCell(g,x,z)||Object.values(g.players).some(v=>own(v.plot,x,z,g))||Object.values(positions).some(v=>positionOk(v,g)&&overlap(v,barrier))||Object.values(g.coins||{}).some(c=>Math.floor(c.x)===x&&Math.floor(c.z)===z))return fail('共有エリアの空いた地面を狙ってください');
 }
 if(name==='repair'){repair=p.repairBlock;const k=repair&&blockKey(repair.x,repair.y,repair.z);if(!repair||g.blocks?.[k]||g.barriers?.[k]||!nearBlock(rp,repair)||overlap(rp,repair)||Object.values(positions).some(v=>positionOk(v,g)&&overlap(v,repair)))return fail('修復可能なブロックに近づいてください');if(![[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]].some(([dx,dy,dz])=>worldSolid(g,repair.x+dx,repair.y+dy,repair.z+dz)))return fail('修復には足場が必要です')}
 p.coins-=cost;if(cost===0)p.voucher=null;p.shopAt=at;p.feedback=item.name+(cost?' −'+cost+'コイン':' 無料券');
 if(target){const v=g.players[target[0]];v.effects??={};v.effects[name]=now+item.ms;v.lastHitAt=at;p.lastAttackAt=at;p.feedback+=' → '+v.name}
 else if(barrier){g.barriers??={};g.barriers[blockKey(barrier.x,barrier.y,barrier.z)]=barrier;g.terrainRevision=(g.terrainRevision||0)+1;p.lastAttackAt=at}
 else if(repair){g.blocks[blockKey(repair.x,repair.y,repair.z)]=repair;g.terrainRevision=(g.terrainRevision||0)+1;p.built++;p.buildValue+=MATERIAL_COST[repair.type];p.repairBlock=null}
 else{p.effects??={};p.effects[name]=now+item.ms}return true;
}

// Circular touch stick with a small dead zone and proportional speed.
export function stickVector(dx,dy,radius=45,dead=.12){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||radius<=0)return {right:0,forward:0,knobX:0,knobY:0};
 const len=Math.hypot(dx,dy),m=Math.min(1,len/radius),knobScale=len?Math.min(1,radius/len):0;
 const strength=m<=dead?0:(m-dead)/(1-dead),scale=len?strength/len:0;
 return {right:dx*scale,forward:-dy*scale,knobX:dx*knobScale,knobY:dy*knobScale};
}
