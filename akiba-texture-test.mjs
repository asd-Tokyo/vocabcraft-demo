import assert from 'node:assert/strict';
import {AKIBA_HD_MAP as m} from './akiba-hd-map.mjs';
import {textureDescriptors,surfaceTile,faceUV,tileBounds,cityPaving,groundTexture} from './akiba-textures.mjs';
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],desc=textureDescriptors(m),signs=new Map(),used=new Set();let assertions=0,coveredFaces=0;const yes=(v)=>{assert(v);assertions++};
for(const b of m.blocks)for(const n of dirs){if(m.blockAt(b.x+n[0],b.y+n[1],b.z+n[2]))continue;const t=surfaceTile(b,n,desc);if(!t)continue;coveredFaces++;used.add(t.id);if(t.id>=32&&t.id<192){if(!signs.has(b.area))signs.set(b.area,new Set());signs.get(b.area).add(t.id)}}
yes(signs.size===32);for(const [id,set] of signs)yes(set.size===5);
for(const id of used){const b=tileBounds(id);yes(b.x>=0&&b.y>=0&&b.x+b.w<=1024&&b.y+b.h<=1024);yes(faceUV(id).every(([x,y])=>x>=0&&x<=1&&y>=0&&y<=1))}
const sameDir=dirs[5];yes(surfaceTile({material:'glassLight',area:'mcd'},sameDir,desc).id===17);yes(surfaceTile({material:'glassLight',area:'curry-west'},sameDir,desc).id===18);yes(surfaceTile({material:'glassLight',area:'robot-cafe'},sameDir,desc).id===22);yes(surfaceTile({material:'glassLight',area:'book-old'},sameDir,desc).id===19);yes(surfaceTile({material:'glassLight',area:'akiba-mall'},sameDir,desc).id===6);
const pavement=cityPaving(m);yes(pavement.length===122500);yes(pavement.some(Boolean));for(const e of m.entries)yes(pavement[(e.z+175)*350+e.x+175]===1);yes(groundTexture([.22,.25,.29]).id===3);yes(groundTexture(null,true).id===25);yes(groundTexture(null,false)===null);
console.log({assertions,coveredFaces,signs:signs.size,pavedCells:pavement.reduce((a,b)=>a+b,0),tiles:used.size})
