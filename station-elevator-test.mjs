import * as c from './arena-core.mjs';
import assert from 'node:assert/strict';
import {LIFT,liftY,liftFloor,elevatorAction} from './arena-elevator.mjs';
const g={worldVersion:2,mapId:'akibaStation',status:'playing',players:{a:{},b:{}}};
const p=(f,x=LIFT.x,z=LIFT.z)=>({x,y:liftY(f),z,mapId:'akibaStation',at:100000});
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++};
let seq=0,now=100000;
function ask(from,to,foot=p(from),seen=foot,positions={}){now+=2000;return elevatorAction(g,'a',{id:'lift:'+from+':'+to,seq:++seq},foot,seen,now,positions,c.worldSolid)}
for(let f=1;f<=9;f++)for(let t=1;t<=9;t++){eq(liftFloor(g,p(f)),f);eq(liftFloor(g,{...p(f),y:liftY(f)-.002}),f);if(f===t){eq(ask(f,t),'現在の階です');continue}eq(ask(f,t),'エレベーター：'+f+'F → '+t+'F');eq(g.players.a.warp,{seq,x:LIFT.x,y:liftY(t),z:LIFT.z})}
for(const q of [{...p(1),x:LIFT.x+1.6},{...p(1),y:1},{...p(1),y:-.5},{...p(1),y:45},{...p(1),x:NaN}])eq(liftFloor(g,q),null);
eq(ask(1,9,p(1),p(2)),'中央エレベーターの前に立ってください');
eq(ask(1,9,p(1),{...p(1),z:40}),'中央エレベーターの前に立ってください');
const snapshot={...g.players.a.warp};eq(elevatorAction(g,'a',{id:'lift:0:9',seq:99},p(1),p(1),now,{},c.worldSolid),'このエレベーターは利用できません');eq(g.players.a.warp,snapshot);
eq(elevatorAction(g,'a',{id:'lift:1:9',seq:99},p(1),p(1),g.players.a.liftAt+1,{},c.worldSolid),'エレベーターをお待ちください');
g.holes={'103_29_43':{x:103,y:29,z:43}};eq(ask(1,7),'エレベーター：1F → 7F');eq(g.players.a.warp.x,104.5);g.holes={};
g.blocks={'103_30_43':{x:103,y:30,z:43}};eq(ask(1,7),'エレベーター：1F → 7F');eq(g.players.a.warp.x,104.5);g.blocks={};
g.blocks=Object.fromEntries([[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>[(103+dx)+'_30_'+(43+dz),{x:103+dx,y:30,z:43+dz}]));
eq(ask(1,7),'到着階の床や通路が塞がっています');g.blocks={};
eq(ask(1,7,p(1),p(1),{b:{...p(7),at:now+2000}}),'エレベーター：1F → 7F');eq(g.players.a.warp.x,104.5);
for(const mapId of ['normal','castle','akiba'])eq(liftFloor({...g,mapId},p(1)),null);
const game=c.initialGame({a:{name:'A',joined:0}},100000,{worldVersion:2,mapId:'akibaStation',minutes:10,expansion:true,exploreMs:0,encounters:true}),player=game.players.a,sessions={},deck=[{type:'choice',question:'Q',options:['a','b','c','d'],answer:'1',seconds:20}];
let hostNow=100000;
function request(id,from=1,over={},seen={}){hostNow+=2000;const pos={x:103.5,y:(from-1)*5,z:43.5,mapId:'akibaStation',at:hostNow,...seen};const req={op:'pick',id,seq:player.ack+1,at:hostNow,px:103.5,py:(from-1)*5,pz:43.5,mapId:'akibaStation',...over};return [c.applyAction(game,sessions,deck,'a',req,pos,hostNow),req]}
let [success,req]=request('lift:1:9');eq(success,true);eq(player.ack,1);eq(player.warp,{seq:1,x:103.5,y:40,z:43.5});
eq(c.applyAction(game,sessions,deck,'a',req,{x:103.5,y:0,z:43.5,mapId:'akibaStation',at:hostNow},hostNow),false);eq(player.ack,1);
let prev=player.warp;
for(const [id,from,over,seen] of [['lift:9:1',9,{mapId:'akiba'},{}],['lift:9:1',9,{}, {mapId:'akiba'}],['lift:9:1',9,{px:82},{}],['lift:9:1',9,{}, {x:90}],['lift:9:1',8,{}, {}],['lift:9:0',9,{}, {}]]){eq(request(id,from,over,seen)[0],true);eq(player.warp,prev)}
player.effects.freeze=hostNow+3000;request('lift:9:1',9);eq(player.warp,prev);eq(player.feedback,'凍結中です');
player.effects.freeze=0;sessions.a={phase:'question'};request('lift:9:1',9);eq(player.warp,prev);eq(player.feedback,'探索時間が終了しました');sessions.a=null;
player.launch={seq:42,at:hostNow,vx:1};request('lift:9:1',9);eq(player.launch,undefined);eq(player.warp.y,0);
eq(game.liftEnabled,true);delete game.liftEnabled;prev=player.warp;request('lift:1:9',1);eq(player.warp,prev);eq(player.feedback,'教員画面を更新して新しい大会を開始してください');
console.log(n+' station elevator assertions PASS');
