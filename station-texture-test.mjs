import assert from 'node:assert/strict';
import {AKIBA_STATION_MAP as m} from './akiba-station-map.mjs';
import {textureDescriptors,surfaceTile,faceUV,tileBounds,cityPaving,groundTexture,SIZE,HEIGHT} from './akiba-textures.mjs';
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],s=textureDescriptors(m),used=new Set(),count=new Map();let checks=0,faces=0;const ok=(x,msg)=>{assert(x,msg);checks++};
ok(s.station,'new station map descriptor');for(const b of m.blocks)for(const n of dirs){if(m.blockAt(b.x+n[0],b.y+n[1],b.z+n[2]))continue;const t=surfaceTile(b,n,s);if(!t)continue;used.add(t.id);faces++;count.set(t.id,(count.get(t.id)||0)+1)}
for(const id of used){const b=tileBounds(id);ok(b.x>=0&&b.y>=0&&b.x+b.w<=SIZE&&b.y+b.h<=HEIGHT,'atlas bounds');ok(faceUV(id).every(([u,v])=>u>=0&&u<=1&&v>=0&&v<=1),'UV bounds')}
for(const id of [257,258,259,262,264,265,266,267,268,269])ok(count.has(id),'station texture tile '+id);
for(const start of [272,277,282])ok(Array.from({length:5},(_,i)=>start+i).filter(id=>count.has(id)).length>=4,'station signage '+start);
for(const start of [312,317,322])ok(Array.from({length:5},(_,i)=>start+i).every(id=>count.has(id)),'gate physical board '+start);
 ok(groundTexture([.7,.7,.7],true,'plaza').id===270,'plaza paving');
ok(groundTexture([.75,.77,.79],true,'concourse').id===256,'station concourse');
ok(groundTexture([.94,.77,.23],true,'concourse').id===263,'station tactile');
let grounds={plaza:0,concourse:0};for(let x=-175;x<=174;x++)for(let z=-175;z<=174;z++){const t=m.groundTextureAt(x,z);if(t in grounds)grounds[t]++}
ok(grounds.plaza>0&&grounds.concourse>0,'plaza and concourse coverage');
console.log({checks,faces,tiles:used.size,stationTiles:[...used].filter(x=>x>=256).sort((a,b)=>a-b),grounds})
