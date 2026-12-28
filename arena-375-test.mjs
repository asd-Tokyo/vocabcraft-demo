import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {initialGame,stepClock,applyAction,explorationRemaining,duelFor} from './arena-core.mjs';import {RULES,activeMonsters} from './arena-encounters.mjs';import {active} from './arena-expansion.mjs';
const html=fs.readFileSync(new URL('./arena.html',import.meta.url),'utf8'),deck=Array.from({length:8},(_,i)=>({type:'choice',question:'Q'+i,options:['a','b','c','d'],answer:'1',seconds:10})),members={a:{name:'Alice',joined:1},b:{name:'Bob',joined:2}},t=100000;
let n=0;const ok=(v,m)=>{assert.ok(v,m);n++};const game=extra=>initialGame(members,t,{minutes:10,batchSize:3,exploreMs:60000,...extra});
function action(g,s,uid,op,id,at,answer,hostAt=at){const p={x:uid==='a'?0:1,y:0,z:0,at:hostAt};return applyAction(g,s,deck,uid,{op,id,at,seq:g.players[uid].ack+1,px:p.x,py:p.y,pz:p.z,...(answer!==undefined?{answer}:{})},p,hostAt,Math.random,{a:{x:0,y:0,z:0,at:hostAt},b:{x:1,y:0,z:0,at:hostAt}})}
for(const manualReturn of [false,true]){
 let g=game({manualReturn}),s={},base=t+60000;stepClock(g,s,deck,base);ok(s.a.id===s.b.id,'initial together');
 const aTime=base+1000,bTime=base+3000;
 action(g,s,'a','answer',s.a.id,aTime,'1');action(g,s,'b','answer',s.b.id,bTime,'2');
 const aId=s.a.id,bId=s.b.id,before=g.players.b.attempts;
 if(!manualReturn){stepClock(g,s,deck,s.a.advanceAt);ok(s.a.phase==='question'&&s.a.previousFeedbackId===aId,'auto advances with grace');}
 action(g,s,'a','next',aId,aTime+2500,'world',aTime+2700);
 ok(!s.a&&s.b&&g.players.a.exploreStartedAt===aTime+2500,'A return timestamp independent and late grace');
 action(g,s,'b','next',bId,bTime+4000,'world',bTime+4100);
 ok(!s.b&&g.players.b.nextAt-g.players.a.nextAt===3500,'B returned later');
 ok(explorationRemaining(g,'b',bTime+4100)-explorationRemaining(g,'a',bTime+4100)===3500,'HUD own remaining clocks differ');
 const aDue=g.players.a.nextAt,bDue=g.players.b.nextAt;
 stepClock(g,s,deck,aDue);ok(s.a?.phase==='question'&&!s.b,'A starts quiz while B explores');
 ok(s.a.index===1&&g.players.a.attempts===1&&g.players.b.attempts===before,'unanswered next question resumed; no duplicate score');
 stepClock(g,s,deck,bDue);ok(s.b?.phase==='question','B starts only at own due');
}
{
 let g=game({}),s={};stepClock(g,s,deck,t+60000);const first=t+61000;
 // Both requests processed in the same 150 ms host tick, still preserving answer timestamps.
 action(g,s,'a','answer',s.a.id,first,'1',first+100);action(g,s,'b','answer',s.b.id,first+80,'1',first+100);
 ok(s.b.advanceAt-s.a.advanceAt===80,'individual feedback clocks same host tick');
 for(let i=0;i<2;i++){const due=Math.max(s.a.advanceAt,s.b.advanceAt);stepClock(g,s,deck,due);action(g,s,'a','answer',s.a.id,due+1000,'1');action(g,s,'b','answer',s.b.id,due+2000,'1')}
 const fa=s.a.advanceAt,fb=s.b.advanceAt;stepClock(g,s,deck,Math.max(fa,fb)+100);
 ok(g.players.a.nextAt===fa+60000&&g.players.b.nextAt===fb+60000,'auto final deadlines not rounded to same tick');
}
{
 let g=game({encounters:true,expansion:true}),s={};
 action(g,s,'a','pick','duel:invite:b',t+100);let d=duelFor(g,'a');ok(d?.phase==='offer','explicit invitation');
 action(g,s,'b','pick','duel:cancel:'+d.id,t+101);ok(!!duelFor(g,'a'),'recipient cannot cancel sender offer');
 action(g,s,'a','pick','duel:cancel:'+d.id,t+102);ok(!duelFor(g,'a'),'sender cancel');
 action(g,s,'a','pick','duel:invite:b',t+103);ok(!duelFor(g,'a'),'cancel cooldown');
 action(g,s,'a','pick','duel:invite:b',t+6000);d=duelFor(g,'a');action(g,s,'b','pick','duel:decline:'+d.id,t+6001);ok(!duelFor(g,'a'),'recipient decline');
 action(g,s,'a','pick','duel:invite:b',t+12000);d=duelFor(g,'a');action(g,s,'b','pick','duel:accept:'+d.id,t+12001);ok(d.phase==='active','recipient accept');
}
const elem={},el=id=>elem[id]??={hidden:false,disabled:false,focus(){},textContent:''};el('shopPanel').hidden=true;
let now=t,sent=[],sound=[],state={started:true,finished:false,show:false,x:0,y:0,z:0},g=game({encounters:true}),net={game:g,world:g.players,uid:'a',positions:{b:{x:1,y:0,z:0,at:now}},pending:0};
const c=vm.createContext({audio:{play(){},setMode(){}},net,state,$:el,serverNow:()=>now,duelFor,activeMonsters,active,RULES,explorationOver:()=>false,encounterBlocked:()=>false,rawPeers:()=>[{id:'b',name:'Bob',...net.positions.b}],clearInputs(){},unlock(){},closeShop(){el('shopPanel').hidden=true},initSound(){},sendAction:(op,extras)=>sent.push([op,extras]),effectsOn:true,audioCtx:null});
const src=html.slice(html.indexOf('function incomingDuel(){'),html.indexOf('function endClass(){'));vm.runInContext(src,c);vm.runInContext('duelSound=k=>notifySound(k)',vm.createContext({...c,notifySound:k=>sound.push(k)})); // overwrite below in original realm
c.notifySound=k=>sound.push(k);vm.runInContext('duelSound=k=>notifySound(k)',c);
const render=()=>{c.now=now;vm.runInContext('renderEncounters(now)',c)};
render();render();ok(!el('duelPrompt').hidden&&sound.join()==='near'&&sent.length===0,'large opt-in prompt and one sound; no auto request');
el('duelCancel').onclick();render();ok(el('duelPrompt').hidden&&sent.length===0,'cancel suppressed while near');
net.positions.b.x=5;render();net.positions.b.x=1;render();ok(!el('duelPrompt').hidden&&sound.join()==='near,near','reenter after leaving');
el('duelNearby').onclick();ok(sent[0][1].id==='duel:invite:b'&&el('duelPrompt').hidden,'explicit large invite');
g.encounter.duels={d1:{id:'d1',a:'b',b:'a',phase:'offer',until:now+8000}};render();render();ok(!el('duelOffer').hidden&&sound.at(-1)==='incoming'&&sound.filter(k=>k==='incoming').length===1&&!el('duelAccept').hidden,'incoming visible and one sound');
el('duelDecline').onclick();ok(sent.at(-1)[1].id==='duel:decline:d1','decline handler');el('duelAccept').onclick();ok(sent.at(-1)[1].id==='duel:accept:d1','accept handler');
state.show=true;render();ok(el('duelPrompt').hidden&&el('duelOffer').hidden,'quiz prevents overlay');
state.show=false;g.encounter.duels={};el('shopPanel').hidden=false;render();ok(el('duelPrompt').hidden,'shop prevents proximity popup');
const returnCode=html.slice(html.indexOf('function returnEligibleId('),html.indexOf('function updateQuizTimer('));vm.runInContext(returnCode,c);
net.quiz={phase:'feedback',id:'b1q1'};net.pending=1;sent=[];vm.runInContext('requestWorldReturn()',c);ok(net.returnIntent==='b1q1'&&sent.length===0,'click queued before ACK');
net.quiz={phase:'question',id:'b1q2',previousFeedbackId:'b1q1',previousFeedbackUntil:now+5000};net.pending=0;vm.runInContext('flushWorldReturn()',c);ok(sent.length===1&&sent[0][1].id==='b1q1'&&sent[0][1].answer==='world','queued click survives auto advance');
vm.runInContext('flushWorldReturn()',c);ok(sent.length===1,'no duplicate world request');
ok(html.includes("else if(e.code==='KeyN'")||html.includes("if(e.code==='KeyN')"),'keyboard available');

const peerSrc=html.slice(html.indexOf('function rawPeers(t)'),html.indexOf('const coinColors'));
const heartbeatSrc=html.slice(html.indexOf('let heartbeatTimer=null;'),html.indexOf('function onlineTick(t)'));
let tickFn,clearCount=0,writes=[],perf=10000,watchScope=[],position={x:0,y:0,z:0};
const hbNet={online:true,demo:false,uid:'a',world:g.players,game:g,positions:{b:{x:1,y:0,z:0,at:now-14000}},lastSent:0,sentAt:0,lastPos:'',pending:0,subs:watchScope};
const hbState={started:true,finished:false};
const hc=vm.createContext({net:hbNet,state:hbState,serverNow:()=>now,explorationOver:()=>false,performance:{now:()=>perf},pos:()=>position,fb:{d:{serverTimestamp:()=>now}},r:{set:async(path,data)=>writes.push({path,data})},document:{addEventListener(){}},setInterval(fn,ms){tickFn=fn;assert.equal(ms,2500);return 1},clearInterval(){clearCount++},toast(){}});
vm.runInContext(peerSrc+'\n'+heartbeatSrc,hc);
ok(vm.runInContext('rawPeers(0).length===1',hc),'14-second stale position still visible');
hbNet.positions.b.at=now-30001;ok(vm.runInContext('rawPeers(0).length===0',hc),'30-second stale position removed');
vm.runInContext('startPositionHeartbeat()',hc);tickFn();ok(writes.length===1&&writes[0].path==='positions/a','background timer publishes independently of render');
perf+=2500;tickFn();ok(writes.length===2,'stationary heartbeat');
hbNet.pending=1;perf+=2500;tickFn();ok(writes.length===2,'pending atomic request position not overwritten');
hbNet.pending=0;perf+=2500;tickFn();ok(writes.length===3,'heartbeat resumes after ACK');
vm.runInContext('stopPositionHeartbeat()',hc);ok(clearCount===1,'interval cleaned up');
const labelSrc=html.slice(html.indexOf('function labelProjection('),html.indexOf('let lastLabels='));
let wall=false;const lc=vm.createContext({gl:null,state:{x:0,y:0,z:0,yaw:0},dir:()=>[0,0,-1],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),raycast:()=>wall?{}:null,clamp:(v,l,h)=>Math.max(l,Math.min(h,v))});vm.runInContext(labelSrc,lc);
ok(vm.runInContext('labelProjection({x:.1,y:0,z:-.1},100,100)?.near',lc),'overlap cue visible when inside camera near-plane');
wall=true;ok(vm.runInContext('labelProjection({x:.1,y:0,z:-.1},100,100)===null',lc),'near cue respects walls');
console.log(n+' v3.7.5 independent clocks, world-return race, duel entry and position heartbeat assertions passed');

