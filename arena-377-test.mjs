import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {performance} from 'node:perf_hooks';
import * as core from './arena-core.mjs';import {validNickname} from './arena-expansion.mjs';
const html=fs.readFileSync(new URL('./arena.html',import.meta.url),'utf8'),host=fs.readFileSync(new URL('./arena-host.mjs',import.meta.url),'utf8'),hostHTML=fs.readFileSync(new URL('./arena-host.html',import.meta.url),'utf8'),csv=fs.readFileSync(new URL('./arena-sample.csv',import.meta.url),'utf8'),pub=hostHTML.includes('00000');
const {parseArenaCSV,initialGame,applyAction,stepClock,duelFor,plotOrigin,blockKey,safeRespawn,worldSolid,sortedPlayers,escapeCSV}=core;
let n=0;const ok=(a,b)=>{assert.ok(a,b);n++},throws=(fn,re)=>{assert.throws(fn,re);n++};
const deck=parseArenaCSV(csv),h='type,question,option1,option2,option3,option4,answer,time_seconds\n';
throws(()=>parseArenaCSV(''),/空/);throws(()=>parseArenaCSV(h+'text,abc,, ,,,ab"cd"ef,20'),/引用符/);throws(()=>parseArenaCSV(h+'text,"abc"x,,,,,abc,20'),/引用符/);throws(()=>parseArenaCSV(h+'text,abc,,,,,abc,20,extra'),/列数/);throws(()=>parseArenaCSV(h.replace('option4','answer')+'text,abc,,,,,abc,20'),/重複/);
const q=parseArenaCSV('\ufeff'+h+'text,"Hello, \""world\""\nagain",,,,,ok|OK,20\r\n');ok(q[0].question.includes('Hello, "world"\nagain'),'BOM comma escaped double quotes and multiline');
const members=Object.fromEntries(Array.from({length:15},(_,i)=>['u'+i,{name:pub?'Student'+i:String(100+i).padStart(4,'0')+'test',joined:i}]));
const src=host.replace(/^import .*;$/gm,'');
async function setup(){
 const els={},node=()=>({textContent:'',value:'',files:[],hidden:false,disabled:false,classList:{toggle(){}},replaceChildren(...v){this.children=v},append(...v){(this.children??=[]).push(...v)},addEventListener(){},focus(){},click(){}}),get=id=>els[id]??=node();
 for(const [id,v] of Object.entries({minutes:'5',batch:'5',explore:'60',customExplore:'',returnMode:'auto',quizStartMode:'auto',rankMode:'score',blueCount:'1',redCount:'1',monsterEnabled:'on',freezeEnabled:'on',duelEnabled:'on',shopEnabled:'on',eventsEnabled:'on',sabotage:'on'}))get(id).value=v;
 const watchers={},state={members:{},now:100000,onDisconnect:false,sealInject:null,failFinish:false,failSeal:false,failGame:false,failGameCommitted:false};let tick;
 const r={set:async(p,v)=>{state[p]=v},get:async p=>p.startsWith('members/')?state.members[p.split('/')[1]]??null:state[p]??null,update:async v=>{
  if(v['meta/open']===false&&!v.game){if(state.sealInject){Object.assign(state.members,state.sealInject);state.sealInject=null;watchers.members(state.members)}state.meta.open=false;if(state.failSeal){state.failSeal=false;throw Error('seal timeout')}}
  if(v['game/status']==='finished'&&state.failFinish){state.failFinish=false;throw Error('temporary failure')}
  if(v.game&&state.failGame){state.failGame=false;throw Error('game write failed')}
  if('meta/open' in v)state.meta.open=v['meta/open'];if(v.game){state.game=v.game;state['private/deck']=v['private/deck']}
  if(v['game/status'])state.game.status=v['game/status'];if(v.game&&state.failGameCommitted){state.failGameCommitted=false;throw Error('committed but ack lost')}
  if('lobbyRoster' in v)state.lobbyRoster=v.lobbyRoster;state.update=v
 },watch:(p,cb)=>{watchers[p]=cb;cb(state[p]??{});return()=>{}},ref:()=>({}),remove:async p=>{if(p.startsWith('members/')){delete state.members[p.split('/')[1]];watchers.members(state.members)}}};
 const f={uid:'teacher',now:()=>state.now,d:{onDisconnect:()=>({remove:async()=>{state.onDisconnect=true},cancel:async()=>{}})}};
 const c=vm.createContext({...core,validNickname,document:{getElementById:get,createElement:node},window:{addEventListener(){}},fetch:async()=>({ok:true,text:async()=>csv}),firebase:async()=>f,access:()=>r,roomCode:()=> 'ABCDEFGHJKLM',grantTeacher:async()=>{},revokeTeacher:async()=>{},setInterval:fn=>{tick=fn;return 1},clearInterval:()=>{},confirm:()=>true,console});
 await vm.runInContext('(async()=>{'+src+'})()',c);
 get('teacherPassword').value='12345';await get('teacherLogin').onsubmit({preventDefault(){}});await get('create').onclick();
 return{get,state,watchers,tick:()=>tick()};
}
{
 const {get,state,watchers}=await setup();ok(state.lobbyRoster.count===0&&!state.lobbyRoster.names,'empty lobby name projection');
 state.members={...members};watchers.members(state.members);
 ok(state.lobbyRoster.count===15&&Object.keys(state.lobbyRoster.names).length===15,'15 participants projected');
 ok(Object.values(state.lobbyRoster.names).every((name,i)=>name===members['u'+i].name),'projection sorted by join order');
 ok(Object.keys(state.lobbyRoster).sort().join()==='count,names'&&!JSON.stringify(state.lobbyRoster).includes('joined')&&!JSON.stringify(state.lobbyRoster).includes('"u0"'),'no UID or joined time projected');
 const name=members.u5.name;await get('roster').children[5].onclick();
 ok(state.lobbyRoster.count===14&&!Object.values(state.lobbyRoster.names).includes(name),'targeted eject updates participant roster');
 const corrected=pub?'NewAlias':'0105corrected';state.members.u5={name:corrected,joined:30};watchers.members(state.members);
 ok(state.lobbyRoster.count===15&&Object.values(state.lobbyRoster.names).includes(corrected),'corrected rejoin updates participant roster');
 state.members.dup={name:pub?corrected.toUpperCase():'0105duplicate',joined:31};watchers.members(state.members);ok(get('start').disabled&&get('startStatus').textContent.includes('重複'),'duplicate still blocks start');await get('roster').children.at(-1).onclick();
 await get('start').onclick();ok(state.game.status==='playing'&&state.lobbyRoster===null,'start removes lobby-only data');
}
{
 const playerSrc=html.slice(html.indexOf('let fb=null,r=null;'),html.indexOf('const CHUNK=16'));
 const els={},node=()=>({hidden:true,textContent:'',value:'',disabled:false,children:[],replaceChildren(...v){this.children=v},focus(){}}),get=id=>els[id]??=node();
 const data={meta:{owner:'teacher',open:true,expires:200000}},watchers={},reads=[],writes=[],subscribed=[],unsubscribed=[],uid='student',room='ABCDEFGHJKLM',net={subs:[],online:false,demo:false,joining:false},name=pub?'Tester':'0101test';
 const service={uid,now:()=>100000,d:{ref:()=>({}),onValue:()=>()=>{},onDisconnect:()=>({cancel:async()=>{},remove:async()=>{}})}};
 const ref={get:async p=>{reads.push(p);return data[p]},set:async(p,v)=>{writes.push(p);data[p]=v},watch:(p,cb)=>{subscribed.push(p);watchers[p]=cb;return()=>unsubscribed.push(p)},remove:async p=>delete data[p],ref:()=>({})};
 let resets=0;
 const c=vm.createContext({audio:{reset(){}},soundButtons(){},net,$:get,initSound(){},cleanCode:s=>s,cleanNickname:s=>s,validNickname,firebase:async()=>service,access:()=>ref,Date,monsterVisual:{clear(){}},peerVisual:{clear(){}},stopPositionHeartbeat(){},toast(){},syncGame(v){net.game=v;vm.runInContext('clearLobbyRoster()',c)},syncQuiz(){},endClass(){vm.runInContext('clearLobbyRoster()',c)},reset(){resets++;vm.runInContext('leaveOnline()',c)},document:{createElement:node},console});
 vm.runInContext(playerSrc,c);ok(get('lobbyRoster').hidden&&!subscribed.includes('lobbyRoster'),'before joining no roster read and hidden');
 get('room3d').value=room;get('nick3d').value=name;await vm.runInContext('joinClass({preventDefault(){}})',c);
 ok(writes.includes('members/'+uid)&&subscribed.includes('lobbyRoster')&&!get('lobbyRoster').hidden,'successful join subscribes to names only');
 ok(!subscribed.includes('members')&&!reads.includes('members'),'participant never reads raw members collection');
 let first=watchers.lobbyRoster;const names=Object.fromEntries(Object.values(members).map((m,i)=>['p'+String(i).padStart(2,'0'),m.name]));
 first({count:15,names});ok(get('lobbyRosterCount').textContent==='15'&&get('lobbyRosterNames').children.length===15,'participant shows all 15 names');
 delete names.p05;first({count:14,names});ok(get('lobbyRosterNames').children.length===14,'eject another participant live update');
 watchers['members/'+uid](null);ok(get('lobbyRoster').hidden&&get('lobbyRosterNames').children.length===0&&unsubscribed.includes('lobbyRoster')&&resets===1,'own eject clears and unsubscribes');
 first({count:15,names});ok(get('lobbyRoster').hidden,'stale roster callback cannot revive after eject');
 delete data['members/'+uid];get('nick3d').value=name;await vm.runInContext('joinClass({preventDefault(){}})',c);watchers.lobbyRoster({count:15,names});ok(!get('lobbyRoster').hidden,'rejoin subscribes again');watchers.game({players:{[uid]:{name}}});ok(get('lobbyRoster').hidden&&get('lobbyRosterNames').children.length===0,'game start hides and clears lobby');
}
const rules=JSON.parse(fs.readFileSync(new URL('./arena-rules.json',import.meta.url),'utf8')).$code;
ok(rules.lobbyRoster['.read'].includes("meta/open').val() === true")&&rules.lobbyRoster['.read'].includes("members/'+auth.uid).exists()")&&rules.lobbyRoster['.read'].includes("meta/expires').val() > now"),'authenticated same-room member, lobby and expiry required');
ok(rules.lobbyRoster['.write'].includes("meta/owner').val() === auth.uid")&&rules.lobbyRoster['.write'].includes("!newData.exists()")&&rules.lobbyRoster['$other']['.validate']===false,'only owner writes and only count/names accepted');
ok(!rules.members['.read'].includes("members/'+auth.uid"),'raw member collection owner-only unchanged');
if(pub){const full=JSON.parse(fs.readFileSync(new URL('./database.rules.json',import.meta.url),'utf8'));ok(JSON.stringify(full.rules.arenaRooms.$code.lobbyRoster)===JSON.stringify(rules.lobbyRoster),'public complete rules match isolated branch')}
ok(html.indexOf('id="join3d"')<html.indexOf('id="lobbyRoster"')&&html.indexOf('id="lobbyRoster"')<html.indexOf('id="joinStatus"'),'roster directly below join button');
console.log(n+' v3.7.8 roster, lifecycle and privacy assertions passed');
