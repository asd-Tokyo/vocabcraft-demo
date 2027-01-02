import assert from 'node:assert/strict';import fs from 'node:fs';import * as c from './arena-core.mjs';import {mapDefinition,mapId,mapField,mapWaterDepth} from './arena-map-select.mjs';import {tickExpansion} from './arena-expansion.mjs';
let n=0;const ok=(b,m)=>{assert.ok(b,m);n++},eq=(a,b,m)=>{assert.equal(a,b,m);n++};
const roster=Object.fromEntries(Array.from({length:40},(_,i)=>['p'+i,{name:'P'+i,joined:i}]));
const now=100000,settings={minutes:10,exploreMs:0,worldVersion:2,encounters:true,expansion:true},deck=[{type:'choice',question:'Q',options:['a','b','c','d'],answer:'1',seconds:20}];
for(const id of ['normal','castle','akiba']){
 const g=c.initialGame(roster,now,{...settings,mapId:id}),alt=mapDefinition(g);eq(mapId(g),id);eq(Object.keys(g.coins).length,100);eq(c.availablePads(g).length,16);eq(c.trampolines(g).length,12);eq(Object.values(g.coins).filter(v=>v.kind==='gold').length,20);eq(Object.values(g.coins).filter(v=>v.kind==='silver').length,30);if(alt)eq(g.mapId,id);else ok(!('mapId'in g));
 for(const [uid,p] of Object.entries(g.players)){
  const o=c.plotOrigin(p.plot,g);
  for(const [j,q] of Object.entries(g.players)){if(uid===j)continue;const v=c.plotOrigin(q.plot,g);ok(!c.canBuild(g,p,v.x,0,v.z),'other plot build blocked')}
  for(let dx=0;dx<4;dx++)for(let dz=0;dz<4;dz++){const x=o.x+dx,z=o.z+dz;ok(!c.worldSolid(g,x,0,z)&&!c.worldSolid(g,x,1,z)&&c.worldTerrainSolid(g,x,-1,z),'plot clear')}
  ok(c.canBuild(g,p,o.x,0,o.z));
 }
 for(const point of Object.values(g.coins)){const x=Math.floor(point.x),y=Math.floor(point.y),z=Math.floor(point.z);ok(c.worldSolid(g,x,y-1,z)&&!c.worldSolid(g,x,y,z)&&!c.worldSolid(g,x,y+1,z),'coin standable')}
 if(id==='akiba')for(const floor of [5,10,15,20,25,30,35,40])ok(Object.values(g.coins).some(v=>Math.floor(v.y)===floor),'coin on floor '+floor);
 if(alt){let wet=0;for(let x=-80;x<=79;x++)for(let z=-80;z<=79;z++){let d=mapWaterDepth(g,x,z);if(!d)continue;wet++;ok(d<=5&&c.worldTerrainSolid(g,x,-d-1,z));for(let y=-d;y<=-1;y++)ok(!c.worldTerrainSolid(g,x,y,z))}ok(wet>0);let p=g.players.p0,o=c.plotOrigin(0,g);p.coins=99;const req={op:'place',seq:1,at:now+100,x:o.x,y:0,z:o.z,px:o.x+2,py:0,pz:o.z+2,type:'wood',...mapField(g)},pos={x:req.px,y:0,z:req.pz,at:req.at,...mapField(g)},s={};ok(c.applyAction(g,s,deck,'p0',req,pos,req.at));ok(g.blocks[c.blockKey(req.x,0,req.z)]);let bad={...req,seq:2,at:now+200,x:o.x+1,mapId:id==='castle'?'akiba':'castle'};ok(c.applyAction(g,s,deck,'p0',bad,{...pos,at:bad.at},bad.at));ok(!g.blocks[c.blockKey(bad.x,0,bad.z)]);ok(/位置の同期/.test(p.feedback))}
 const ps=Object.fromEntries(Object.entries(g.players).map(([uid,p])=>{let o=c.plotOrigin(p.plot,g);return[uid,{x:o.x+2,y:0,z:o.z+2,at:now,...mapField(g)}]}));
 c.stepClock(g,{},deck,now,ps);eq(Object.keys(g.encounter.items).length,11);tickExpansion(g,now+30001);eq(Object.values(g.loot).filter(x=>x.kind==='chest').length,4);console.log(id,'PASS',n,'cumulative checks');
}
const f=fs.existsSync(new URL('./arena-rules.json',import.meta.url))?'./arena-rules.json':'./database.rules.json';const d=JSON.parse(fs.readFileSync(new URL(f,import.meta.url),'utf8')),r=d.rules?.arenaRooms?.$code||d.$code;ok(r.game['.validate'].includes("newData.child('mapId').val() === data.child('mapId').val()"));for(const k of ['positions','requests']){ok(r[k].$uid['.validate'].includes("newData.child('mapId').val() === root.child('arenaRooms/'+$code+'/game/mapId').val()"));eq(r[k].$uid['$other']['.validate'],false);ok(r[k].$uid.mapId['.validate'].includes("'castle'"));ok(r[k].$uid.mapId['.validate'].includes("'akiba'"))}console.log('TOTAL',n);
