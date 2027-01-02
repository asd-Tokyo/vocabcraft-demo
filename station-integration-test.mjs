// HD map integration regression: run from either edition or pass its directory.
// Does not connect to Firebase. Seeded sampling makes reward tests reproducible.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const base=process.argv[2]||path.dirname(new URL(import.meta.url).pathname);
const load=name=>import(pathToFileURL(path.resolve(base,name)).href);
const c=await load('arena-core.mjs');
const m=await load('arena-map-select.mjs');
let n=0;const ok=(v,message)=>{assert.ok(v,message);n++};
const eq=(actual,expected,message)=>{assert.deepEqual(actual,expected,message);n++};
function rng(seed){return()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296}
const now=100000,roster=Object.fromEntries(Array.from({length:40},(_,i)=>['p'+i,{name:'P'+i,joined:i}]));
const settings={minutes:10,exploreMs:0,worldVersion:2,expansion:true,encounters:true,manualReturn:true};
for(const id of ['normal','castle','akiba','akibaStation']){
 const world={worldVersion:2,mapId:id};
 const b=c.worldLimits(world);
 eq(b,{min:id==='akibaStation'?-175:-80,max:id==='akibaStation'?174:79,maxY:48,maxPosY:50},id+' limits');
 eq(m.mapId(world),id);
 for(const x of [b.min+1,b.max-1]){ok(c.bounds(x,48,0,world),'boundary build');ok(c.terrainBounds(x,-6,0,world),'boundary dig')}
 for(const x of [b.min,b.max]){ok(!c.bounds(x,0,0,world),'perimeter no build');ok(!c.terrainBounds(x,-6,0,world),'perimeter no dig')}
 ok(c.positionOk({x:b.min+.2,y:-8,z:b.max+.8},world),'position boundary');
 ok(!c.positionOk({x:b.min+.1,y:0,z:0},world),'outside');
}
const old={worldVersion:2};eq(m.mapId(old),'normal');ok(m.sameMap(old,{}),'older normal client');
const g=c.initialGame(roster,now,{...settings,mapId:'akibaStation'}),field=m.mapField(g),model=m.mapDefinition(g);
eq(g.mapId,'akibaStation');eq(field,{mapId:'akibaStation'});ok(!m.sameMap(g,{}),'old client denied in HD');
eq(Object.keys(g.players).length,40);eq(c.availablePads(g).length,16);eq(c.trampolines(g).length,12);
const used=new Set();
for(const [uid,p] of Object.entries(g.players)){
 const o=c.plotOrigin(p.plot,g);
 for(let dx=0;dx<4;dx++)for(let dz=0;dz<4;dz++){
  const x=o.x+dx,z=o.z+dz,k=x+','+z;
  ok(!used.has(k)&&c.worldTerrainSolid(g,x,-1,z)&&!c.worldSolid(g,x,0,z)&&!c.worldSolid(g,x,1,z),'plot clear/disjoint '+uid);
  used.add(k);ok(c.canBuild(g,p,x,0,z),'own plot');
 }
 for(const [other,q] of Object.entries(g.players))if(other!==uid){
  const v=c.plotOrigin(q.plot,g);ok(!c.canBuild(g,p,v.x,0,v.z),'other plot protected');
 }
}
function coinsCheck(coins,label){
 const cs=Object.values(coins);eq(cs.length,100,label+' count');
 eq(['gold','silver','copper'].map(k=>cs.filter(v=>v.kind===k).length),[20,30,50],label+' proportions');
 const cells=new Set();
 for(const a of cs){
  const x=Math.floor(a.x),y=Math.floor(a.y),z=Math.floor(a.z),k=x+'_'+y+'_'+z;
  ok(!cells.has(k)&&c.worldSolid(g,x,y-1,z)&&!c.worldSolid(g,x,y,z)&&!c.worldSolid(g,x,y+1,z),label+' clear supported coin '+k);cells.add(k)
 }
 const mall=c.landmarks(g).find(a=>a.id==='akiba-mall');
 for(let y=0;y<=40;y+=5)ok(cs.some(p=>Math.floor(p.y)===y&&p.x>=mall.xmin&&p.x<mall.xmax+1&&p.z>=mall.zmin&&p.z<mall.zmax+1),label+' mall floor '+y);
}
coinsCheck(g.coins,'initial');
for(let i=0;i<10;i++)coinsCheck(c.spawnCoins(i+1,g.blocks,rng(i+101),g.holes,g),'seed '+(i+101));
const p=g.players.p0,o=c.plotOrigin(p.plot,g),deck=[{type:'choice',question:'Q',options:['a','b','c','d'],answer:'1',seconds:20}],s={};
let t=now;const act=(data,foot={x:o.x+2.5,y:0,z:o.z+2.5},dt=250)=>{t+=dt;const pos={...foot,at:t,...field};return c.applyAction(g,s,deck,'p0',{seq:p.ack+1,at:t,px:foot.x,py:foot.y,pz:foot.z,...field,...data},pos,t,rng(t),{p0:pos})};
p.coins=99;const build={x:o.x,y:0,z:o.z};
act({op:'place',...build,type:'wood'});ok(g.blocks[c.blockKey(build.x,0,build.z)],'placed in remote HD plot');
act({op:'remove',...build});ok(!g.blocks[c.blockKey(build.x,0,build.z)],'removed own block');
act({op:'place',...build,type:'wood',mapId:'akiba'});ok(!g.blocks[c.blockKey(build.x,0,build.z)]&&/位置の同期/.test(p.feedback),'wrong map rejected');
act({op:'remove',x:o.x,y:-1,z:o.z});ok(g.holes[c.blockKey(o.x,-1,o.z)],'HD terrain dig');
const portals=c.availablePads(g).filter(q=>q.kind==='portal');eq(portals.length,2);
ok(Math.hypot(portals[0].x-portals[1].x,portals[0].z-portals[1].z)>250,'city-wide portal span');
for(let i=0;i<2;i++){act({op:'pick',id:'pad:'+portals[i].id},portals[i],4000);const d=portals[1-i];eq([p.warp?.x,p.warp?.y,p.warp?.z],[d.x,d.y,d.z],'portal '+i)}
const trampoline=c.trampolines(g)[0];act({op:'pick',id:'pad:'+trampoline.id+':90'},trampoline,4000);ok(p.launch&&Number.isFinite(p.launch.vx),'trampoline launch');
act({op:'next',id:'start:b1'},undefined,10000);eq(s.p0?.phase,'question','quiz starts in HD');
act({op:'answer',id:s.p0.id,answer:'1'});ok(s.p0?.ok,'quiz graded');
act({op:'next',id:s.p0.id,answer:'world'});eq(s.p0,null,'return to HD exploration');
t=now+90000;const positions=Object.fromEntries(Object.entries(g.players).map(([id,q])=>{const o=c.plotOrigin(q.plot,g);return[id,{x:o.x+2.5,y:0,z:o.z+2.5,at:t,...field}]}));
c.stepClock(g,s,deck,t,positions);const monsters=Object.values(g.encounter.monsters);eq(monsters.length,2,'enemy wave');
for(const monster of monsters)ok(c.positionOk(monster,g),'HD monster within map');
const checkRespawn=(x,z)=>{const dst=c.safeRespawn(g.holes,g.blocks,x,z,g);ok(c.positionOk(dst,g)&&c.worldTerrainSolid(g,Math.floor(dst.x),-1,Math.floor(dst.z))&&!c.worldSolid(g,Math.floor(dst.x),0,Math.floor(dst.z)),'safe dry recovery')};
checkRespawn(o.x+.5,o.z+.5);checkRespawn(-174.5,-174.5);checkRespawn(174.5,174.5);
const data=JSON.stringify(g);ok(data.length<60000&&!data.includes('"landmarks"')&&!data.includes('"coinSpots"'),'geometry not serialized to game state');
const ruleFile=fs.existsSync(path.join(base,'arena-rules.json'))?'arena-rules.json':'database.rules.json';
const d=JSON.parse(fs.readFileSync(path.join(base,ruleFile),'utf8')),r=d.rules?.arenaRooms?.$code||d.$code;
ok(r.game['.validate'].includes("'akibaStation'"),'HD enum');
ok(r.game['.validate'].includes("newData.child('mapId').val() === data.child('mapId').val()"),'immutable map id');
for(const k of ['positions','requests']){const v=r[k].$uid['.validate'];ok(v.includes("'akibaStation'")&&v.includes('175'),'HD only larger coordinate bounds');ok(v.includes("newData.child('mapId').val() === root.child('arenaRooms/'+$code+'/game/mapId').val()"),'map sync required')}
console.log(n+' station integration regression assertions passed');
