import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';
import * as core from './arena-core.mjs';import {validNickname} from './arena-expansion.mjs';
const html=fs.readFileSync(new URL('./arena-host.html',import.meta.url),'utf8'),src=fs.readFileSync(new URL('./arena-host.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,''),csv=fs.readFileSync(new URL('./arena-sample.csv',import.meta.url),'utf8'),pub=html.includes('00000'),name=pub?'BlueFox':'0129ren';
const options=[...html.match(/<select id="minutes">([\s\S]*?)<\/select>/)[1].matchAll(/<option([^>]*)>(\d+)<\/option>/g)];assert.deepEqual(options.map(m=>+m[2]),[5,7,10,15,20,25]);assert.equal(options.find(m=>m[1].includes('selected'))[2],'10');let n=2;
function ok(v,m){assert.ok(v,m);n++}
async function setup(){
 const els={},node=()=>({textContent:'',value:'',files:[],hidden:false,disabled:false,classList:{toggle(){}},replaceChildren(...v){this.children=v},append(){},addEventListener(){},focus(){},click(){}});
 const get=id=>els[id]??=node();
 for(const [id,v] of Object.entries({minutes:'10',batch:'5',explore:'60',customExplore:'',returnMode:'auto',quizStartMode:'auto',rankMode:'score',blueCount:'1',redCount:'1',monsterEnabled:'on',freezeEnabled:'on',duelEnabled:'on',shopEnabled:'on',eventsEnabled:'on',sabotage:'on'}))get(id).value=v;
 const watchers={},state={members:{},update:null,onDisconnect:false};
 const r={set:async(p,v)=>{state[p]=v},get:async p=>p.startsWith('members/')?state.members[p.split('/')[1]]??null:state[p],update:async v=>{state.update=v},watch:(p,cb)=>{watchers[p]=cb;cb(state[p]??{});return()=>{}},ref:()=>({}),remove:async p=>{if(p.startsWith("members/")){delete state.members[p.split("/")[1]];watchers.members(state.members)}}};
 const f={uid:'teacher',now:()=>100000,d:{onDisconnect:()=>({remove:async()=>{state.onDisconnect=true},cancel:async()=>{}})}};
 const context=vm.createContext({...core,validNickname,document:{getElementById:get,createElement:node},window:{addEventListener(){}},fetch:async()=>({ok:true,text:async()=>csv}),firebase:async()=>f,access:()=>r,roomCode:()=> 'ABCDEFGHJKLM',grantTeacher:async()=>{},revokeTeacher:async()=>{},setInterval:()=>1,clearInterval:()=>{},confirm:()=>state.confirm!==false,console});
 await vm.runInContext('(async()=>{'+src+'})()',context);
 return{get,state,watchers};
}

const {get,state,watchers}=await setup();
ok(html.indexOf('id="start"')<html.indexOf('大会設定')&&html.indexOf('id="count"')<html.indexOf('大会設定'),'lobby placement');
ok(html.includes('現在ログインした人数')&&html.includes('ログイン名'),'lobby labels');
get('teacherPassword').value='12345';await get('teacherLogin').onsubmit({preventDefault(){}});await get('create').onclick();
const second=pub?'RedFox':'0130taka',corrected=pub?'GreenFox':'0129Ken';
state.members={a:{name,joined:1},b:{name:second,joined:2}};watchers.members(state.members);
ok(get('count').textContent===2&&get('roster').children.length===2,'2 participant count/names');
state.confirm=false;await get('roster').children[0].onclick();ok(Object.keys(state.members).length===2,'cancel unchanged');
state.confirm=true;await get('roster').children[0].onclick();ok(!state.members.a&&state.members.b.name===second&&get('count').textContent===1&&!get('start').disabled,'eject a only');
await get('roster').children[0].onclick();ok(!state.members.b&&get('count').textContent===0&&get('start').disabled,'eject b only, start disabled');
state.members.a={name:corrected,joined:3};watchers.members(state.members);ok(get('roster').children[0].textContent===corrected&&!get('start').disabled,'rejoin corrected');
await get('start').onclick();ok(get('roster').children[0].disabled&&state.update.game.players.a.name===corrected,'start corrected, active eject disabled');
await get('roster').children[0].onclick();ok(!!state.members.a,'direct active click blocked');

const playerHTML=fs.readFileSync(new URL('./arena.html',import.meta.url),'utf8');
const code=playerHTML.slice(playerHTML.indexOf('let fb=null,r=null;'),playerHTML.indexOf('const CHUNK=16'));
const db={meta:{owner:'teacher',open:true,expires:200000}},subs={},form={},elems={};
const el=id=>elems[id]??={value:'',textContent:'',disabled:false,replaceChildren(...v){this.children=v},focus(){this.focused=true}};
const room='ABCDEFGHJKLM',uid='a';
const playerNet={online:false,demo:false,joining:false,subs:[]};
let resets=0;
const service={uid,now:()=>100000,d:{ref:()=>({}),onValue:()=>()=>{},onDisconnect:()=>({cancel:async()=>{},remove:async()=>{}})}};
const ref={get:async p=>db[p],set:async(p,v)=>{db[p]=v},watch:(p,cb)=>{subs[p]=cb;return()=>{}},remove:async p=>{delete db[p]},ref:()=>({})};
const pc=vm.createContext({audio:{reset(){}},soundButtons(){},net:playerNet,$:el,initSound(){},cleanCode:s=>s,cleanNickname:s=>s,validNickname,firebase:async()=>service,access:()=>ref,Date,monsterVisual:{clear(){}},peerVisual:{clear(){}},stopPositionHeartbeat(){},toast(){},syncGame(){},syncQuiz(){},endClass(){},reset(){resets++;vm.runInContext('leaveOnline()',pc);},console});
vm.runInContext(code,pc);
el('room3d').value=room;el('nick3d').value=name;await vm.runInContext('joinClass({preventDefault(){}})',pc);
ok(playerNet.online&&db['members/a'].name===name&&el('joinStatus').textContent.includes('参加済み'),'participant real join handler');
const stale=subs['members/a'];delete db['members/a'];stale(null);
ok(!playerNet.online&&!el('join3d').disabled&&el('nick3d').value===''&&el('room3d').value===room&&el('joinStatus').textContent.includes('参加登録が解除')&&resets===1,'membership deletion returns to login');
el('nick3d').value=corrected;await vm.runInContext('joinClass({preventDefault(){}})',pc);
ok(playerNet.online&&db['members/a'].name===corrected,'corrected rejoin');
stale(null);ok(playerNet.online&&resets===1,'stale watch cannot evict new join');
subs['members/a']({name:'different',joined:100001});
ok(!playerNet.online&&resets===2,'changed membership returns to login');
const rules=JSON.parse(fs.readFileSync(new URL('./arena-rules.json',import.meta.url),'utf8')),rule=rules.$code.members.$uid['.write'];
ok(rule.includes("meta/owner').val() === auth.uid")&&rule.includes("!root.child('arenaRooms/'+$code+'/game').exists()")&&rule.includes('data.exists() && !newData.exists()')&&rule.includes('auth.uid === $uid && !data.exists() && newData.exists()'),'limited rules branch');
if(pub){const full=JSON.parse(fs.readFileSync(new URL('./database.rules.json',import.meta.url),'utf8'));ok(full.rules.arenaRooms.$code.members.$uid['.write']===rule,'public deployed rule matches snippet')}
console.log(n+' v3.7.4 host/participant assertions passed (actual entry handlers, mock Firebase)');
