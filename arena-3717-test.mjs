import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {initialGame,applyAction,GROUND_DEPTH,FALL_LIMIT,MIN_POSITION_Y,terrainBounds,worldTerrainSolid,worldSolid,blockKey,positionOk,safeRespawn,worldLimits} from './arena-core.mjs';
import {stepTrampoline} from './arena-world.mjs';
import {steerFlight} from './arena-flight.mjs';
import {mapField,mapDefinition,mapWaterDepth} from './arena-map-select.mjs';
let n=0;const ok=(v,m)=>{assert.ok(v,m);n++};
const game=initialGame({a:{name:'TestA',joined:0},b:{name:'TestB',joined:1}},100000,{minutes:10,exploreMs:0,worldVersion:2,expansion:true,encounters:true}),s={},deck=[{type:'choice',question:'Q',options:['a','b','c','d'],answer:'1',seconds:20}];
function act(y,at,foot,uid='a'){return applyAction(game,s,deck,uid,{op:'remove',seq:game.players[uid].ack+1,at,x:0,y,z:0,px:foot.x,py:foot.y,pz:foot.z},{...foot,at},at)}
ok(GROUND_DEPTH===6&&FALL_LIMIT===-7.2&&MIN_POSITION_Y===-8,'constants');
for(let y=-1;y>=-6;y--)ok(terrainBounds(0,y,0,game)&&worldTerrainSolid(game,0,y,0),'six solid blocks '+y);
ok(!terrainBounds(0,-7,0,game)&&!worldTerrainSolid(game,0,-7,0),'seventh unavailable');
act(-3,100200,{x:.5,y:0,z:.5});ok(!game.holes[blockKey(0,-3,0)],'buried block not remotely dug');
for(let y=-1;y>=-6;y--){act(y,100500+(-y)*300,{x:.5,y:y+1,z:.5,crouched:true});ok(!worldTerrainSolid(game,0,y,0)&&game.holes[blockKey(0,y,0)],'actual shared dig layer '+y)}
act(-7,103000,{x:.5,y:-6,z:.5,crouched:true});ok(!game.holes[blockKey(0,-7,0)]&&Object.keys(game.holes).length===6,'reject below sixth layer');
ok(positionOk({x:0,y:-8,z:0},game)&&!positionOk({x:0,y:-8.01,z:0},game),'-8 synchronization limit');
const recover=safeRespawn(game.holes,game.blocks,.5,.5,game);ok(recover.y===6&&worldTerrainSolid(game,Math.floor(recover.x),-1,Math.floor(recover.z))&&(recover.x!==.5||recover.z!==.5),'intact sky recovery not same hole');
// Actual HTML function bodies execute with explicit fake DOM, world geometry, and input state.
const html=fs.readFileSync(new URL('./arena.html',import.meta.url),'utf8');
const state={x:5.5,y:0,z:5.5,yaw:0,pitch:0,crouched:false,keys:new Set(),started:true,finished:false,flight:null,lookWanted:true};
const controls={right:0,forward:0,crouchId:null},net={game,world:{a:{}},uid:'a',shopClosing:false};
const occupied=new Set(),button={hidden:true,setAttribute(){},classList:{toggle(){}}};let recovered=0,landed=0;
const solid=(x,y,z)=>occupied.has([x,y,z].join(','))||worldSolid(game,x,y,z);
const events={};
const ctx=vm.createContext({state,controls,net,solid,worldLimits,mapField,mapDefinition,mapWaterDepth,FALL_LIMIT,MIN_POSITION_Y,steerFlight,stepTrampoline,$:()=>button,clamp:(v,l,h)=>Math.max(l,Math.min(h,v)),helpOpen:()=>false,audioPanelOpen:()=>false,liftOpen:()=>false,encounterBlocked:()=>false,explorationOver:()=>false,active:()=>false,serverNow:()=>100000,performance:{now:()=>0},recoverFall:()=>{recovered++;Object.assign(state,recover,{flight:null,vy:0,crouched:false})},audio:{play(){landed++}},toast(){},document:{pointerLockElement:null},cv:{addEventListener:(k,fn)=>events[k]=fn,getBoundingClientRect:()=>({left:0,top:0,right:1120,bottom:720,width:1120,height:720})},touchMode:()=>false,lookCanTurn:()=>true,endDrag(){},console});
const section=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)};
vm.runInContext(section('const STANDING_HEIGHT=','const colors=')+section('function updateCrouch()','// A web page cannot warp')+section('function lookLocked()','function lookCaptureFn()')+section('function hoverLook(e)','function syncLookUI()')+section("cv.addEventListener('pointermove'","cv.addEventListener('pointerdown'")+section('function pos(){','async function sendAction('),ctx);
function exec(s){return vm.runInContext(s,ctx)}
ok(exec('eyeHeight()')===1.62,'standing view');
occupied.add('5,1,5');ok(exec('collide(state.x,state.y,state.z)'),'1-block tunnel rejects standing');
state.keys.add('KeyC');exec('updateCrouch()');ok(state.crouched&&exec('eyeHeight()')===.76&&!exec('collide(state.x,state.y,state.z)'),'crouched camera/body fits tunnel');
state.keys.delete('KeyC');exec('updateCrouch()');ok(state.crouched,'release blocked by ceiling');
state.x=6.5;exec('updateCrouch()');ok(!state.crouched&&exec('eyeHeight()')===1.62,'stands when clear');
controls.crouchId=12;exec('updateCrouch()');ok(state.crouched,'touch crouch same body state');controls.crouchId=null;exec('updateCrouch()');ok(!state.crouched,'touch release');
state.y=-6;state.crouched=true;ok(exec('pos()').y===-6&&exec('pos()').crouched===true,'sync feet position and optional visual posture');state.crouched=false;state.y=-9;ok(exec('pos()').y===-8&&!('crouched'in exec('pos()')),'clamp only position sync and legacy standing form');
Object.assign(state,{x:.5,y:-7.19,z:.5,vy:-3,grounded:false,respawning:false});exec('movement(.05)');ok(recovered===1,'actual movement fall triggers recovery');
Object.assign(state,{x:20.5,y:3,z:15.5,yaw:0,pitch:0,flight:{vx:0,vz:-20,vy:4,gravity:15},mouseDrag:null,flightPointer:null,lookPointer:{x:40,y:100}});
events.pointermove({pointerId:1,pointerType:'mouse',buttons:0,clientX:200,clientY:100,movementX:160,movementY:0});
ok(state.flight.vx>7&&state.flight.vz<0&&Math.abs(Math.hypot(state.flight.vx,state.flight.vz)-20)<1e-6&&state.flight.vy===4,'unlocked unpressed mouse steers heading, speed/vertical unchanged');
const vx=state.flight.vx;state.mouseDrag={id:1,x:200,y:100,touch:false,travel:0};events.pointermove({pointerId:1,pointerType:'mouse',buttons:1,clientX:240,clientY:100});ok(state.flight.vx>vx,'drag still steers same flight');
state.flight=null;state.mouseDrag=null;let yaw=state.yaw;events.pointermove({pointerId:1,pointerType:'mouse',buttons:0,clientX:280,clientY:100,movementX:40,movementY:0});ok(state.yaw>yaw,'unpressed mouse turns during ground walking');
const rule=JSON.parse(fs.readFileSync(new URL(fs.existsSync(new URL('./arena-rules.json',import.meta.url))?'./arena-rules.json':'./database.rules.json',import.meta.url),'utf8'));const arena=rule.rules?rule.rules.arenaRooms:rule;
const rr=arena.$code;ok(rr.positions.$uid['.validate'].includes("child('y').val() >= -8")&&rr.positions.$uid.crouched['.validate']==='newData.isBoolean()','strict optional crouch and y rules');
ok(rr.requests.$uid['.validate'].includes("child('py').val() >= -8")&&rr.requests.$uid['.validate'].includes("'remove' ? -6 : 0"),'narrow request limits');
ok(html.includes('<details class="rules"><summary>ルール</summary>')&&html.includes('地面も6層掘れます')&&!html.includes('WebGL・ソフトウェア3Dの両方式に対応'),'lobby rules disclosure and removed caption');
console.log(n+' v3.7.17 actual core/HTML input/collision/dig/return/sync assertions passed');
