// A tournament stores only its immutable map ID, never a second copy of scenery.
// Stock geometry is computed by the same modules on host and participants.
import {CASTLE_MAP} from './castle-map.mjs?v=33maps';
import {AKIBA_MAP} from './akiba-map.mjs?v=33maps';
const MAPS={castle:CASTLE_MAP,akiba:AKIBA_MAP};
export const MAP_OPTIONS=Object.freeze([{id:'normal',label:'通常マップ'},{id:'castle',label:'城下町マップ'},{id:'akiba',label:'秋葉原マップ'}]);
export const mapId=g=>g?.worldVersion===2&&Object.hasOwn(MAPS,g?.mapId)?g.mapId:'normal';
export const mapDefinition=g=>MAPS[mapId(g)]||null;
export const mapLabel=g=>MAP_OPTIONS.find(m=>m.id===mapId(g)).label;
export const validMapId=id=>id==='normal'||Object.hasOwn(MAPS,id);
export const mapField=g=>mapId(g)==='normal'?{}:{mapId:mapId(g)};
export const sameMap=(g,p)=>g?.mapId===undefined?p?.mapId==null:p?.mapId===g.mapId;
const lookups=new WeakMap();
export function mapBlock(g,x,y,z){
 const m=mapDefinition(g);if(!m)return undefined;
 let index=lookups.get(m);if(!index){index=new Map(m.blocks.map(b=>[b.x+'_'+b.y+'_'+b.z,b]));lookups.set(m,index)}
 return index.get(x+'_'+y+'_'+z)
}
export const mapGround=(g,x,z)=>mapDefinition(g)?.groundColor?.(x,z)||null;
export const mapWaterDepth=(g,x,z)=>{let m=mapDefinition(g);return m?Math.max(0,Math.min(5,m.riverDepthAt?.(x,z)??(m.riverCell(x,z)?m.riverDepth:0))):0};
export const mapSigns=g=>mapDefinition(g)?.signs||[];
export const mapApproaches=g=>mapDefinition(g)?.approaches||[];
export const mapCoinSpots=g=>mapDefinition(g)?.coinSpots||[];
export const mapPlot=(g,plot)=>mapDefinition(g)?.plots?.[plot]||null;
// Keep the standard map's conventional portals and practice towers exactly as
// before. Extra maps choose their own clear, dry ground beside main roads.
const extrasCache=new WeakMap();
export function mapExtraSpots(g){
 const m=mapDefinition(g);if(!m)return null;
 let cached=extrasCache.get(m);if(cached)return cached;
 const occupiedPlot=(x,z)=>m.plots.some(p=>x>=p.x&&x<p.x+4&&z>=p.z&&z<p.z+4);
 const ok=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=-78&&x<=77&&z>=-78&&z<=77&&mapWaterDepth(g,x,z)===0&&!occupiedPlot(x,z)&&!mapBlock(g,x,0,z)&&!mapBlock(g,x,1,z)&&!m.trampolines.some(p=>Math.floor(p.x)===x&&Math.floor(p.z)===z);
 const clear=(x,z)=>[[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>ok(x+a,z+b));
 const points=[];
 const add=(x,z)=>{if(clear(x,z)&&points.every(p=>Math.hypot(p[0]-x,p[1]-z)>=7))points.push([x,z])};
 for(const [x,z] of m.approaches){for(let a=0;a<5;a++)for(let dx=-a;dx<=a;dx++)for(let dz=-a;dz<=a;dz++)if(Math.max(Math.abs(dx),Math.abs(dz))===a)add(Math.floor(x)+dx,Math.floor(z)+dz)}
 for(let x=-75;x<=75;x+=5)for(let z=-75;z<=75;z+=5)add(x,z);
 if(points.length<8)throw Error('新規マップの空地が不足');
 cached={points, pads:points.slice(0,4).map(([x,z],i)=>({id:i<2?'jump'+i:'portal'+(i-2),x:x+.5,y:0,z:z+.5,kind:i<2?'jump':'portal'})),treasures:points.slice(4,8).map(([x,z])=>({x:x+.5,y:.82,z:z+.5}))};
 extrasCache.set(m,cached);return cached;
}
