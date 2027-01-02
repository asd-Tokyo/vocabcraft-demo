import {mapExtraSpots} from './arena-map-select.mjs?v=36station';
import {flightActive,KNOCKBACK_MS} from './arena-motion.mjs?v=31';
// Arena 3.7 — host-authoritative encounter events. No additional Firebase paths
// or client-writable game state. Existing pick/answer request channels are reused.
export const RULES=Object.freeze({freezeMs:5000,freezeCooldown:30000,shopGuardMs:8000,shopGuardCooldown:30000,monsterInterval:90000,monsterMs:15000,monsterHP:3,monsterReward:15,monsterPenalty:5,monsterSpeed:3.4,redSpeed:4.1,monsterMax:4,monsterTick:250,monsterScale:2,chaseMs:3000,approachMs:5000,nearRange:5.5,restMs:1200,lastTargetMs:4000,escapeRange:23,catchRange:1.55,turnRate:1.9,ballRange:12,ballMax:3,duelMs:15000,offerMs:8000,duelWin:15,duelOther:3,duelCooldown:30000,pairCooldown:60000,resultMs:4000,encounterCap:30});
const WORDS=['a glass of water','I like English','take a picture','go to school','read a book','play the piano','a beautiful day','see you tomorrow','my favorite food','a new idea','open the window','in the morning','have a good time','a walk in the park','listen to music','learn a new word'];
const SPOTS=[[-23,0],[-16,-17],[-9,4],[-3,-12],[4,7],[12,-17],[21,-2],[24,15],[-23,20],[-8,17],[6,20],[18,17],[-16,-23],[0,-23],[17,-23],[25,-25],[-24,-6],[24,4]];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function headingOf(g,uid,pos){if(Number.isFinite(pos?.hx)&&Number.isFinite(pos?.hz)&&Math.hypot(pos.hx,pos.hz)>.1){const n=Math.hypot(pos.hx,pos.hz);return {x:pos.hx/n,z:pos.hz/n}}return {x:g.players[uid]?.plot%2?-1:1,z:0}}
export function turnToward(current,target,maxTurn){if(!Number.isFinite(current))return target;let diff=Math.atan2(Math.sin(target-current),Math.cos(target-current));return current+Math.max(-maxTurn,Math.min(maxTurn,diff))}

const norm=s=>String(s??'').trim().toLowerCase().replace(/\s+/g,' ');
export const duelFor=(g,uid)=>Object.values(g?.encounter?.duels||{}).find(d=>(d.a===uid||d.b===uid)&&d.phase!=='done');
export const duelActive=(g,uid)=>duelFor(g,uid)?.phase==='active';
const canExplore=(g,s,uid,now,buffer=0)=>!!g.players[uid]&&!flightActive(g.players[uid],now)&&!s[uid]&&!duelActive(g,uid)&&g.players[uid].nextAt>now+buffer;
const frozen=(p,now)=>(p?.effects?.freeze||0)>now;
export const shopGuardActive=(p,now,pos)=>!!p?.shopGuard&&p.shopGuard.until>now&&!!pos&&Math.hypot(pos.x-p.shopGuard.x,pos.y-p.shopGuard.y,pos.z-p.shopGuard.z)<=.85;
export function clearShopGuard(p){if(p?.shopGuard?.until){p.shopGuard.until=0;return true}return false}

const pair=(a,b)=>[a,b].sort().join('|');
const recent=(pos,now)=>pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)&&Number.isFinite(pos.z)&&Math.abs(now-pos.at)<=5000;
function say(e,now,text){e.serial=(e.serial||0)+1;e.notice={seq:e.serial,text,until:now+4200}}
const count=(v,fallback)=>Number.isInteger(v)?Math.max(0,Math.min(3,v)):fallback;
export function monsterCounts(settings={}){const blue=count(settings.blueCount,1),red=Math.min(count(settings.redCount,1),RULES.monsterMax-blue);return {blue,red}}
export const activeMonsters=g=>Object.values(g?.encounter?.monsters||{});
export function monsterInterval(settings={}){return [45000,60000,90000,120000,150000].includes(settings.monsterInterval)?settings.monsterInterval:RULES.monsterInterval}
export function encountersInitial(now,settings){
 if(!settings.encounters)return null;
 const {blue,red}=monsterCounts(settings);
 return {freezeEnabled:settings.freezeEnabled!==false,monsterEnabled:settings.monsterEnabled!==false&&blue+red>0,blueCount:blue,redCount:red,duelEnabled:settings.duelEnabled!==false,nextItemAt:now,monsterInterval:monsterInterval(settings),nextMonsterAt:now+monsterInterval(settings),freezeReadyAt:0,serial:0,wave:0,duelSerial:0,items:{},duels:{},pairCooldown:{},monsters:{},caught:{}}
}
function spawnItems(g,e,now,walkable){
 const items=e.items??={};for(const [id,item] of Object.entries(items))if(item.until<=now)delete items[id];
 const existing=Object.values(items),types=[];
 if(e.freezeEnabled&&!existing.some(i=>i.kind==='freeze'))types.push('freeze');
 if(e.monsterEnabled)for(let i=existing.filter(v=>v.kind==='ball').length;i<Math.min(14,6+2*((e.blueCount||0)+(e.redCount||0)));i++)types.push('ball');
 let used=new Set(existing.map(i=>Math.floor(i.x)+','+Math.floor(i.z)));
 const spots=mapExtraSpots(g)?.points||SPOTS,start=Math.floor(now/1000)%spots.length;
 for(const kind of types){for(let i=0;i<spots.length;i++){const [x,z]=spots[(start+i)%spots.length],k=x+','+z;if(used.has(k)||!walkable(g,x,z))continue;used.add(k);e.serial++;items['i'+e.serial]={x:x+.5,y:.82,z:z+.5,kind,until:now+45000};break}}
 e.nextItemAt=now+12000;
}
function spawnMonster(g,s,e,now,positions,walkable,random=Math.random){
 e.nextMonsterAt=now+monsterInterval(e);if(!e.monsterEnabled)return;
 const candidates=Object.entries(positions).filter(([uid,p])=>recent(p,now)&&canExplore(g,s,uid,now)&&!frozen(g.players[uid],now)&&!shopGuardActive(g.players[uid],now,p));
 if(!candidates.length){e.nextMonsterAt=now+2000;return;}
 e.wave=(e.wave||0)+1;e.monsters={};e.caught={};
 const colors=[...Array(e.blueCount||0).fill('blue'),...Array(e.redCount||0).fill('red')];
 // Randomize the anchor order in every wave. Prefer participants not already
 // assigned a ghost, then select a different sector around that participant.
 const order=candidates.slice();for(let j=order.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[order[j],order[k]]=[order[k],order[j]]}
 const usedAnchors=new Set(),placed=[],previous=new Set(e.lastSpawnCells||[]);
 const spacing=(x,z)=>{let d=Infinity;for(const v of placed)d=Math.min(d,Math.hypot(x-v.x,z-v.z));return d};
 const nearest=(x,z)=>{let d=Infinity;for(const [,p] of candidates){d=Math.min(d,Math.hypot(x-p.x,z-p.z));if(d<8)break}return d};
 for(let i=0;i<colors.length;i++){
  const anchors=order.slice().sort((a,b)=>Number(usedAnchors.has(a[0]))-Number(usedAnchors.has(b[0])));
  let loc=null,best=null;
  // For each anchor, sample a randomized annulus (12–19 blocks). A minimum
  // 25-block separation is preferred; choose the widest safe alternate when
  // dense buildings or the map boundary make that distance impossible.
  for(const [anchorId,anchor] of anchors){
   const phase=random()*Math.PI*2;
   for(let n=0;n<36;n++){
    const a=phase+n*Math.PI*2/12,r=n<12?17+random()*3:n<24?14+random()*3:11+random()*3;
    const x=Math.floor(anchor.x+Math.cos(a)*r)+.5,z=Math.floor(anchor.z+Math.sin(a)*r)+.5;
    if(previous.has(x+','+z))continue;const sep=spacing(x,z);if(sep<8)continue;const d=nearest(x,z);
    if(d<8||d>RULES.escapeRange||!walkable(g,Math.floor(x),Math.floor(z)))continue;
    const v={x,z,anchor,anchorId,sep};
    if(sep>=25){loc=v;break}
    if(!best||sep>best.sep)best=v;
   }
   if(loc)break;
  }
  // In a dense area a valid fallback must still be near a participant,
  // on solid terrain, and separated from every previously placed ghost.
  if(!loc)loc=best;
  if(!loc)continue;
  const {x,z,anchor,anchorId}=loc;usedAnchors.add(anchorId);placed.push({x,z});
  const front=headingOf(g,anchorId,anchor),heading=Math.atan2(anchor.z-z,anchor.x-x);
  const id='m'+e.wave+'_'+i,color=colors[i];e.monsters[id]={x,z,y:0,id,color,start:now,until:Math.min(now+RULES.monsterMs,g.end),lastTick:now,hp:RULES.monsterHP,heading,target:"",targetUntil:0,nearSince:0,restUntil:0,roamHeading:Math.atan2(front.z,front.x)+Math.PI,roamUntil:now+1000,phase:i+e.wave*1.618};
 }
 const ms=Object.values(e.monsters),blue=ms.filter(m=>m.color==='blue').length,red=ms.length-blue;
 if(!ms.length){e.nextMonsterAt=now+2000;return}
 e.lastSpawnCells=placed.map(v=>v.x+','+v.z);
 if(ms.length)say(e,now,'鬼が出現！ 青鬼 '+blue+'体・赤鬼 '+red+'体！ 逃げるか、ボールで撃退！');
}
function award(p,n){const v=Math.max(0,Math.min(n,RULES.encounterCap-(p.encounterRound||0)));p.encounterRound=(p.encounterRound||0)+v;p.coins+=v;p.earned+=v;p.fieldEarned=(p.fieldEarned||0)+v;return v}
function endDuel(g,e,d,now){
 const a=d.answers?.[d.a],b=d.answers?.[d.b];let winner='',tie=false;
 if(a&&b){if(a.at===b.at)tie=true;else winner=a.at<b.at?d.a:d.b}else if(a)winner=d.a;else if(b)winner=d.b;
 d.rewards={};const earn=(id,n)=>{const p=g.players[id],v=award(p,n);d.rewards[id]=v;p.duelEarned=(p.duelEarned||0)+v};
 if(tie){earn(d.a,8);earn(d.b,8)}else if(winner){earn(winner,RULES.duelWin);const other=winner===d.a?d.b:d.a;if(d.answers?.[other])earn(other,RULES.duelOther)}
 d.phase='done';d.winner=winner;d.tie=tie;d.until=now+RULES.resultMs;
 for(const id of [d.a,d.b])g.players[id].duelReadyAt=now+RULES.duelCooldown;
 (e.pairCooldown??={})[pair(d.a,d.b)]=now+RULES.pairCooldown;
 say(e,now,winner?g.players[winner].name+' さんがタイピング対戦に勝利！':tie?'タイピング対戦は引き分け！':'タイピング対戦終了');
}
export function tickEncounters(g,s,now,positions={},ctx={}){
 const e=g.encounter;if(!e)return false;
 const walkable=ctx.walkable||(()=>true),monsterWalkable=ctx.monsterWalkable||walkable,safe=ctx.safe||((x,z)=>({x,y:6,z}));let dirty=false;
 e.items??={};e.duels??={};e.pairCooldown??={};
 // Protection stays active only at the stationary shop position, with fresh shared coordinates.
 // A stale position, movement, quiz/duel or expiry ends it without resetting cooldown.
 for(const [uid,p] of Object.entries(g.players))if(p.shopGuard?.until&&(!recent(positions[uid],now)||!canExplore(g,s,uid,now)||!shopGuardActive(p,now,positions[uid])))dirty=clearShopGuard(p)||dirty;
 for(const [id,until] of Object.entries(e.pairCooldown))if(until<=now){delete e.pairCooldown[id];dirty=true}
 if(now>=e.nextItemAt){spawnItems(g,e,now,walkable);dirty=true}
 for(const [id,d] of Object.entries(e.duels)){
  if(d.phase==='offer'&&(now>=d.until||!canExplore(g,s,d.a,now)||!canExplore(g,s,d.b,now))){delete e.duels[id];e.pairCooldown[pair(d.a,d.b)]=now+5000;dirty=true}
  else if(d.phase==='active'&&now>=d.deadline){endDuel(g,e,d,now);dirty=true}
  else if(d.phase==='done'&&now>=d.until){delete e.duels[id];dirty=true}
 }
 if(e.notice&&now>=e.notice.until){delete e.notice;dirty=true}
 if(now>=e.nextMonsterAt){spawnMonster(g,s,e,now,positions,monsterWalkable,ctx.random);dirty=true}
 const claimed=new Set();e.monsters??={};e.caught??={};
 for(const [mid,m] of Object.entries(e.monsters)){
  if(now>=m.until){delete e.monsters[mid];dirty=true;continue}
  if(m.hp<=0||now-m.lastTick<RULES.monsterTick)continue;
  const dt=Math.min(.6,Math.max(0,(now-m.lastTick)/1000));m.lastTick=now;
  const targets=Object.entries(positions).filter(([id,p])=>recent(p,now)&&canExplore(g,s,id,now)&&!frozen(g.players[id],now)&&!e.caught[id]&&!shopGuardActive(g.players[id],now,p)&&Math.abs(p.y-m.y)<2.5).sort((a,b)=>dist(a[1],m)-dist(b[1],m));
  if(dt>0){
   let selected=targets.find(([id,p])=>id===m.target&&dist(p,m)<=RULES.escapeRange);
   // Start the three-second parallel pursuit clock only after closing in.
   if(selected&&dist(selected[1],m)<=RULES.nearRange&&!m.nearSince)m.nearSince=now;
   if(m.target&&(!selected||(m.nearSince?now>=m.nearSince+RULES.chaseMs:now>=m.targetUntil))){
    m.lastTarget=m.target;m.avoidUntil=now+RULES.lastTargetMs;m.target='';m.nearSince=0;m.restUntil=now+RULES.restMs;selected=null
   }
   const eligible=([id,p])=>dist(p,m)<=RULES.escapeRange&&(id!==m.lastTarget||now>=(m.avoidUntil||0));
   if(!selected){
    // Prefer a different nearby student immediately. Avoid clustering all four
    // monsters on the same student, but do not stop moving when alone.
    const other=targets.filter(eligible);
    if(now>=m.restUntil||other.some(([id])=>id!==m.lastTarget)){
     selected=other.find(([id])=>!claimed.has(id)&&!Object.values(e.monsters).some(o=>o!==m&&o.target===id))||other.find(([id])=>!claimed.has(id))||other[0];
     if(selected){m.target=selected[0];m.targetUntil=now+RULES.approachMs;m.nearSince=dist(selected[1],m)<=RULES.nearRange?now:0}
    }
   }
   let want,speed=m.color==='red'?RULES.redSpeed:RULES.monsterSpeed;
   if(selected){
    const [uid,tar]=selected;claimed.add(uid);
    const h=headingOf(g,uid,tar),lead=Math.min(1.4,dist(tar,m)*.15);
    // Small continuous wavering produces an organic curved approach; no teleport.
    const tx=tar.x+h.x*lead,tz=tar.z+h.z*lead;
    want=Math.atan2(tz-m.z,tx-m.x)+Math.sin(now/650+(m.phase||0))*.22;
   }else{
    if(!Number.isFinite(m.roamHeading)||now>=(m.roamUntil||0)){
     const bend=Math.sin(now*.0013+(m.phase||0)*2.7)*1.35;
     m.roamHeading=(Number.isFinite(m.heading)?m.heading:0)+bend;m.roamUntil=now+1700+Math.round(500*Math.sin(now*.001+(m.phase||0)));
    }
    want=m.roamHeading+Math.sin(now/850+(m.phase||0))*.27;
    speed*=.84;
   }
   if(now<(m.steerUntil||0))want=m.steerHeading;
   const angle=turnToward(m.heading,want,RULES.turnRate*dt*(m.color==='red'?1.12:1));
   m.heading=angle;const step=speed*dt;
   // Only move along headings allowed by the turn bound; if blocked, steer
   // smoothly around the obstacle and continue roaming instead of snapping.
   const nx=m.x+step*Math.cos(angle),nz=m.z+step*Math.sin(angle);
   if(monsterWalkable(g,Math.floor(nx),Math.floor(nz))){m.x=nx;m.z=nz}
   else{
    const left=angle+Math.PI/2,right=angle-Math.PI/2;
    const clear=a=>monsterWalkable(g,Math.floor(m.x+Math.cos(a)*1.6),Math.floor(m.z+Math.sin(a)*1.6));
    const escape=clear(left)?left:clear(right)?right:angle+Math.PI;
    if(now>=(m.steerUntil||0)){m.steerHeading=escape;m.steerUntil=now+1000;}
    m.roamHeading=escape;m.roamUntil=now+1800;
   }
   for(const [id,p] of targets){if(e.caught[id]||!canExplore(g,s,id,now,KNOCKBACK_MS+1000)||g.end<=now+KNOCKBACK_MS+1000||dist(p,m)>RULES.catchRange||Math.abs(p.y-m.y)>2.1)continue;e.caught[id]=true;if(m.target===id){m.lastTarget=id;m.avoidUntil=now+RULES.lastTargetMs;m.target='';m.nearSince=0;m.restUntil=now+RULES.restMs}const pl=g.players[id],lost=Math.min(RULES.monsterPenalty,pl.coins);pl.coins-=lost;
    const dst=ctx.knockback?.(p,m);if(dst)pl.warp={seq:'caught'+m.id+id,...dst,flight:true,at:now,ms:KNOCKBACK_MS};else{const v=safe(p.x+(p.x>=m.x?5:-5),p.z+5);pl.warp={seq:'caught'+m.id+id,x:v.x,y:v.y,z:v.z}};const name=m.color==='red'?'赤鬼':'青鬼';pl.feedback=name+'に捕まった！ −'+lost+'コイン';say(e,now,pl.name+' さんが'+name+'に捕まった！')}
  }dirty=true
 }
 return dirty
}
export function encounterAction(g,s,uid,req,rp,now,positions={},fail){
 const e=g.encounter;if(!e)return fail('イベントは無効です');const p=g.players[uid];e.duels??={};e.items??={};e.pairCooldown??={};const parts=String(req.id||'').split(':'),kind=parts[0],cmd=parts[1],target=parts[2];
 if(kind==='duel'&&cmd==='type'){
  const d=e.duels[target];if(!e.duelEnabled||!d||d.phase!=='active'||(d.a!==uid&&d.b!==uid)||req.at<d.start||req.at>d.deadline||d.answers?.[uid])return fail('対戦は終了しました');
  if(norm(req.answer)!==norm(d.text))return fail('もう一度、正確に入力！');
  (d.answers??={})[uid]={at:req.at};p.feedback='タイピング完了！';if(d.answers[d.a]&&d.answers[d.b])endDuel(g,e,d,now);return true;
 }
 if(!canExplore(g,s,uid,now)||frozen(p,now))return fail('探索中に使えます');
 if(kind==='power'&&cmd==='item'){
  const item=e.items[target];if(!item||item.until<=now||dist(rp,item)>1.05||Math.abs(rp.y+.82-item.y)>.7)return fail('アイテムがありません');
  p.power??={};if(item.kind==='freeze'){if(!e.freezeEnabled||p.power.freeze)return fail('フリーズは1個まで');p.power.freeze=1;p.feedback='フリーズ獲得！ Xキーまたはボタンで使える'}else{if(!e.monsterEnabled||(p.power.balls||0)>=RULES.ballMax)return fail('ボールは3個まで');p.power.balls=(p.power.balls||0)+1;p.feedback='ボール獲得！'}delete e.items[target];return true
 }
 if(kind==='power'&&cmd==='freeze'){
  if(!e.freezeEnabled||!p.power?.freeze)return fail('フリーズを拾ってください');if(e.freezeReadyAt>now)return fail('フリーズ再使用まで待ってください');
  const ids=Object.keys(g.players).filter(id=>id!==uid&&canExplore(g,s,id,now)&&!frozen(g.players[id],now));if(!ids.length)return fail('凍結できる相手がいません');
  for(const id of ids){const q=g.players[id];q.effects??={};q.effects.freeze=now+RULES.freezeMs}
  p.power.freeze=0;e.freezeReadyAt=now+RULES.freezeCooldown;say(e,now,p.name+' さんが全員を凍結させた！！');return true
 }
 if(kind==='power'&&cmd==='throw'){
  const m=e.monsters?.[target];if(!e.monsterEnabled||!m||m.id!==target||m.hp<=0||now>=m.until)return fail('モンスターがいません');
  if(!p.power?.balls)return fail('ボールを拾ってください');if(dist(rp,m)>RULES.ballRange||Math.abs(rp.y-m.y)>4)return fail('モンスターに近づいて投げよう');
  if((p.lastThrowAt||0)+650>now)return fail('少し待ってください');p.lastThrowAt=now;p.power.balls--;m.hp--;m.shot={seq:++e.serial,at:now,x:rp.x,y:rp.y+1.4,z:rp.z,tx:m.x,ty:m.y+1.2,tz:m.z};
  if(m.hp===0){m.until=now+800;const awarded=award(p,RULES.monsterReward);p.monsterWins=(p.monsterWins||0)+1;say(e,now,p.name+' さんが'+(m.color==='red'?'赤鬼':'青鬼')+'を撃退！ +'+awarded+'コイン')}else p.feedback='命中！ 残り '+m.hp+' 回';return true
 }
 if(kind==='duel'&&cmd==='invite'){
  const other=g.players[target],pos=positions[target];if(!e.duelEnabled||target===uid||!other||!canExplore(g,s,uid,now,20000)||!canExplore(g,s,target,now,20000)||frozen(other,now)||!recent(pos,now)||dist(rp,pos)>3.1||Math.abs(rp.y-pos.y)>2)return fail('近くの仲間に近づいて対戦しよう');
  if(duelFor(g,uid)||duelFor(g,target)||(p.duelReadyAt||0)>now||(other.duelReadyAt||0)>now||(e.pairCooldown[pair(uid,target)]||0)>now)return fail('相手が対戦中、または再戦待ちです');
  const id='d'+(++e.duelSerial);e.duels[id]={id,a:uid,b:target,phase:'offer',until:now+RULES.offerMs};p.feedback='対戦を申し込みました';return true
 }
 if(kind==='duel'&&cmd==='cancel'){const d=e.duels[target];if(!d||d.phase!=='offer'||d.a!==uid)return fail('対戦の誘いは終了しました');delete e.duels[target];e.pairCooldown[pair(d.a,d.b)]=now+5000;p.feedback='対戦申込を取り消しました';return true}
 if(kind==='duel'&&(cmd==='accept'||cmd==='decline')){
  const d=e.duels[target];if(!e.duelEnabled||!d||d.phase!=='offer'||d.b!==uid||now>=d.until)return fail('対戦の誘いは終了しました');
  if(cmd==='decline'){delete e.duels[target];g.players[d.a].duelReadyAt=now+5000;e.pairCooldown[pair(d.a,d.b)]=now+5000;return true}
  const pos=positions[d.a];if(!canExplore(g,s,d.a,now,18000)||!canExplore(g,s,uid,now,18000)||frozen(g.players[d.a],now)||!recent(pos,now)||dist(rp,pos)>4||Math.abs(rp.y-pos.y)>2){delete e.duels[target];return fail('対戦相手が離れたか、クイズが近づきました')}
  d.phase='active';d.start=now+1200;d.deadline=Math.min(d.start+RULES.duelMs,g.end);d.text=WORDS[(e.duelSerial+Math.floor(now/1000))%WORDS.length];d.answers={};delete d.until;return true
 }
 return fail('イベント操作を確認してください')
}
