import assert from 'node:assert/strict';
import {CASTLE_MAP as M} from './castle-map.mjs';
const P=(x,y,z)=>x+'_'+y+'_'+z;
const solidSet=new Set(M.blocks.map(b=>P(b.x,b.y,b.z)));
const solid=(x,y,z)=>y<0?(y>=-6&&y< -M.riverDepthAt(x,z)):solidSet.has(P(x,y,z));
const valid=(x,y,z)=>x>=-79&&x<=78&&z>=-79&&z<=78&&y>=-5&&y<=48&&solid(x,y-1,z)&&!solid(x,y,z)&&!solid(x,y+1,z);
let checks=0;
for(const b of M.blocks){
 assert(Number.isInteger(b.x)&&b.x>=-80&&b.x<=79);assert(Number.isInteger(b.z)&&b.z>=-80&&b.z<=79);assert(Number.isInteger(b.y)&&b.y>=0&&b.y<=48);assert(b.color.length===3&&b.color.every(c=>Number.isFinite(c)&&c>=0&&c<=1));checks++;
}
assert.equal(solidSet.size,M.blocks.length);
assert.equal(M.trampolines.length,12);
for(const t of M.trampolines){assert(valid(Math.floor(t.x),t.y,Math.floor(t.z)),'blocked trampoline '+t.id);checks++}
assert.equal(M.plots.length,40);
for(const [i,p] of M.plots.entries()){
 for(let dx=0;dx<4;dx++)for(let dz=0;dz<4;dz++){
  for(let y=0;y<3;y++)assert(!solid(p.x+dx,y,p.z+dz),'plot occupied '+i);
  assert.equal(M.riverDepthAt(p.x+dx,p.z+dz),0);
 }
 assert(valid(p.x+2,0,p.z+2),'spawn blocked '+i);assert(valid(p.x+2,0,p.z+5),'south spawn blocked');
 if(i>0)assert(!M.plots.slice(0,i).some(q=>p.x<q.x+4&&q.x<p.x+4&&p.z<q.z+4&&q.z<p.z+4));
 checks++;
}
let wet=0,deep=0;
for(let x=-79;x<=78;x++)for(let z=-79;z<=78;z++){
 const d=M.riverDepthAt(x,z);assert(d>=0&&d<=5);assert.equal(M.riverCell(x,z),d>0);if(d>0)wet++;if(d===5)deep++;
}
assert(deep>wet/2);assert(wet>1400);
// Grid reachability: standing (two voxel headroom), with a jump onto a single
// higher cell and one-block controlled descent. This is a conservative plain
// terrain check; game physics/browser renderer and multiplayer tested separately.
const q=[[0,0,-19]],seen=new Set([P(...q[0])]);
for(let i=0;i<q.length;i++){
 const [x,y,z]=q[i];
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(let dy=-1;dy<=1;dy++){
  const a=x+dx,b=y+dy,c=z+dz,k=P(a,b,c);
  if(seen.has(k)||!valid(a,b,c))continue;
  if(dy>0&&solid(x,y+2,z))continue;
  if(dy<0&&solid(a,y+1,c))continue;
  seen.add(k);q.push([a,b,c]);
 }
}
const reachable=(x,y,z,label)=>assert(seen.has(P(x,y,z)),label+' not reachable '+[x,y,z]);
for(const p of M.plots)reachable(p.x+2,0,p.z+2,'plot');
for(const t of M.trampolines)reachable(Math.floor(t.x),t.y,Math.floor(t.z),'pad');
const spots=[
 [0,3,-29,'main bridge crest'],
 [0,0,-40,'castle gate inside'],
 [0,0,-49,'keep ground floor'],
 [-8,5,-56,'keep second floor landing'],
 [5,10,-53,'keep third floor landing'],
 [-3,15,-56,'keep rooftop landing'],
 [0,15,-56,'keep rooftop centre'],
 [-50,1,-29,'western crossing'],
 [50,1,-29,'eastern crossing'],
 [-31,-5,-31,'river floor stairs'],
 [-11,0,-2,'town alley'],
 [-42,0,4,'town residence']
];
for(const p of spots)reachable(...p);
for(const [x,z] of [[-22,-70],[22,-70],[-22,-42],[22,-42],[-50,-14],[50,-14],[-50,34],[50,34]])reachable(x,7,z,'watchtower terrace');
let n=0;
for(const [xs] of [[-44],[9]])for(const z of [-13,0,13])for(const x of [xs,xs+12,xs+24]){
 if(xs<0?((x===xs+12&&z===0)||(x===xs+24&&z===13)):((x===xs+24&&z===0)||(x===xs&&z===13)))continue;
 reachable(x+4,0,z+5,'town house interior');
 if(n%4===0)reachable(x+4,5,z+5,'town house upper floor');
 n++;
}
for(const c of M.coinSpots)reachable(Math.floor(c.x),Math.floor(c.y),Math.floor(c.z),'coin spot');
console.log(JSON.stringify({checks,blocks:M.blocks.length,plots:M.plots.length,pads:M.trampolines.length,riverCells:wet,deepCells:deep,reachableSurfaces:q.length,coinSpots:M.coinSpots.length}));
