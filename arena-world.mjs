import {mapDefinition,mapBlock,mapWaterDepth,mapBounds} from './arena-map-select.mjs?v=36station';
// Arena 3.1 – deterministic, editable public landmarks. Only removal tombstones
// and player-added blocks are transmitted; the stock map is generated locally.
export const WORLD_VERSION=2;
const key=(x,y,z)=>x+'_'+y+'_'+z;
const blocks=new Map();
const color={grass:[.31,.59,.22],rock:[.43,.46,.48],snow:[.87,.92,.94],trunk:[.54,.32,.17],leaf:[.18,.48,.23],leaf2:[.25,.62,.30],mallWall:[.83,.83,.75],glass:[.32,.68,.83],roof:[.23,.43,.64],trim:[.89,.57,.24],castle:[.56,.59,.62],brick:[.42,.45,.50],flag:[.84,.22,.20],bridge:[.58,.36,.18],rail:[.74,.54,.28]};
const platformCell=(x,z)=>[ -21,-11,-1,9,19 ].some(a=>x>=a&&x<=a+1)&&(z===-21||z===-20||z===19||z===20);
const put=(x,y,z,material,area)=>{if(x< -24||x>23||z< -24||z>23||y<0||y>7||platformCell(x,z))return;blocks.set(key(x,y,z),{x,y,z,color:color[material],area,material})};
export const LANDMARKS=[
 {id:'mountain',label:'山',short:'山',xmin:-19,xmax:-12,zmin:-24,zmax:-16,color:'#82928a'},
 {id:'forest',label:'森',short:'森',xmin:-24,xmax:-10,zmin:16,zmax:23,color:'#18572d'},
 {id:'mall',label:'ショッピングセンター',short:'SHOP',xmin:1,xmax:8,zmin:-24,zmax:-16,color:'#64b7d2'},
 {id:'castle',label:'お城',short:'CASTLE',xmin:12,xmax:18,zmin:-24,zmax:-16,color:'#b4b9c7'},
 {id:'bridge',label:'川と橋',short:'BRIDGE',xmin:-8,xmax:8,zmin:18,zmax:23,color:'#b9874d'}
];
// Mountain, stepped ring slopes, and a snowy crest. Single-block steps are climbable.
for(let x=-19;x<=-12;x++)for(let z=-24;z<=-16;z++){
 const h=Math.max(1,5-Math.max(Math.abs(x+15),Math.abs(z+20)));
 for(let y=0;y<h;y++)put(x,y,z,y===h-1?(h>=5?'snow':'grass'):'rock','mountain');
}
// Several trees with 3-high trunks and green block canopies. Keep walking spaces.
for(const [x,z] of [[-23,17],[-18,17],[-14,18],[-23,22],[-17,22],[-12,22]]){
 for(let y=0;y<3;y++)put(x,y,z,'trunk','forest');
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if(dx||dz)put(x+dx,2,z+dz,(dx+dz)%2?'leaf':'leaf2','forest');
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if(Math.abs(dx)+Math.abs(dz)<=1)put(x+dx,3,z+dz,'leaf','forest');
 put(x,4,z,'leaf2','forest');
}
// Shopping centre: open walk-through entrance, glass-band façade, roof and interior counters.
for(let x=1;x<=8;x++)for(let z=-24;z<=-16;z++){
 const edge=x===1||x===8||z===-24||z===-16;
 if(edge)for(let y=0;y<3;y++){
  if((z===-16||z===-24)&&x>=4&&x<=5&&y<2)continue;
  put(x,y,z,y===1?'glass':y===2&&z===-16?'trim':'mallWall','mall');
 }
 put(x,3,z,'roof','mall');
}
for(const [x,z] of [[2,-22],[3,-22],[6,-22],[7,-22],[2,-18],[7,-18]])put(x,0,z,'trim','mall');
// Castle: a gate, crenellations and four distinct towers. Interior courtyard stays open.
for(let x=12;x<=18;x++)for(let z=-24;z<=-16;z++){
 const edge=x===12||x===18||z===-24||z===-16;if(!edge)continue;
 for(let y=0;y<3;y++)if(!((z===-16||z===-24)&&x>=14&&x<=16&&y<2))put(x,y,z,y===2?'brick':'castle','castle');
 if((x+z)%2===0)put(x,3,z,'castle','castle');
}
for(const [x,z] of [[12,-24],[18,-24],[12,-16],[18,-16]]){for(let y=3;y<6;y++)put(x,y,z,'brick','castle');put(x,6,z,'castle','castle');put(x,7,z,'flag','castle')}
// Wooden bridge spans a shallow channel. Side rails and a two-block-clear central lane.
for(let x=-7;x<=7;x++)for(let z=21;z<=23;z++)put(x,0,z,'bridge','bridge');
for(let x=-5;x<=5;x++)for(const z of [21,23])put(x,1,z,'rail','bridge');
export const LANDMARK_BLOCKS=Object.freeze([...blocks.values()]);
export const isLargeWorld=g=>g?.worldVersion===2;
export const isNewWorld=g=>g?.worldVersion===1||isLargeWorld(g);
export const riverCell=(x,z,g)=>mapDefinition(g)?mapWaterDepth(g,x,z)>0:isLargeWorld(g)?Math.abs(x-riverCenter(z))<=13:x>=-5&&x<=5&&z>=18&&z<=23&&!platformCell(x,z);
export const worldArea=(x,z,g)=>landmarks(g).find(a=>x>=a.xmin&&x<=a.xmax&&z>=a.zmin&&z<=a.zmax)||null;
export const baseLandmark=(g,x,y,z)=>isNewWorld(g)&&!g.holes?.[key(x,y,z)]?(mapDefinition(g)?mapBlock(g,x,y,z):(isLargeWorld(g)?largeBlocks:blocks).get(key(x,y,z))):undefined;
export const TRAMPOLINE_RANGE=60,TRAMPOLINE_GRAVITY=15,TRAMPOLINE_APEX=18;
export const TRAMPOLINES=Object.freeze([
 {id:'trampoline0',x:-20.5,y:0,z:-15.5,kind:'trampoline',dx:1,dz:0},
 {id:'trampoline1',x:20.5,y:0,z:-15.5,kind:'trampoline',dx:-1,dz:0},
 {id:'trampoline2',x:-20.5,y:0,z:14.5,kind:'trampoline',dx:1,dz:0},
 {id:'trampoline3',x:20.5,y:0,z:14.5,kind:'trampoline',dx:-1,dz:0}
]);
export const trampolineCell=(g,x,z)=>trampolines(g).some(p=>Math.floor(p.x)===x&&Math.floor(p.z)===z);
// Arena 3.2: 160×160 map. Landmark geometry remains deterministic and editable.
export const worldLimits=g=>mapBounds(g)|| (isLargeWorld(g)?{min:-80,max:79,maxY:48,maxPosY:50}:{min:-25,max:24,maxY:7,maxPosY:10});
const largeBlocks=new Map();
const C={...color,path:[.69,.56,.38],grassDark:[.29,.52,.20],grassLight:[.40,.66,.27],mallFloor:[.79,.71,.62],mallFloor2:[.55,.67,.73],window:[.29,.59,.74],stripe:[.91,.69,.24],shoppingRoof:[.27,.39,.60],pink:[.87,.34,.49],orange:[.90,.53,.25],mint:[.37,.73,.61],cerulean:[.30,.62,.80],castleFloor:[.53,.51,.48],stoneDark:[.37,.40,.45],bridgeStone:[.48,.53,.58],bridgeDeck:[.63,.50,.36]};
const L=(x,y,z,material,area)=>{
 if(x< -80||x>79||z< -80||z>79||y<0||y>48)return;
 largeBlocks.set(key(x,y,z),{x,y,z,color:C[material],area,material});
};
const rect=(x1,x2,y,z1,z2,m,a)=>{for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)L(x,y,z,m,a)};
export const LANDMARKS_V2=Object.freeze([
 {id:'mountain',label:'丘・展望台',short:'HILL',xmin:-77,xmax:-27,zmin:-27,zmax:31,color:'#6f9053'},
 {id:'forest',label:'大きな森',short:'FOREST',xmin:-50,xmax:-10,zmin:34,zmax:72,color:'#245b36'},
 {id:'mall',label:'ショッピングセンター',short:'MALL',xmin:-37,xmax:-7,zmin:-56,zmax:-24,color:'#67aac5'},
 {id:'castle',label:'お城',short:'CASTLE',xmin:2,xmax:31,zmin:-58,zmax:-29,color:'#b3b9c7'},
 {id:'bridge',label:'北大橋',short:'N. BRIDGE',xmin:30,xmax:66,zmin:-28,zmax:-22,color:'#b9874d'},
 {id:'bridge',label:'南大橋',short:'S. BRIDGE',xmin:30,xmax:66,zmin:22,zmax:28,color:'#b9874d'}
]);
export const landmarks=g=>mapDefinition(g)?.landmarks|| (isLargeWorld(g)?LANDMARKS_V2:g?.worldVersion===1?LANDMARKS:[]);
// Meandering broad river, 27 blocks wide, extending from the north to south boundary.
export const riverCenter=z=>48+Math.round(3*Math.sin(z/19)+1.5*Math.sin(z/9));
// Rounded grassy hill, 51×59 footprint and 24 blocks high. Radial terraces ascend
// by at most one block per cardinal step, allowing a player to climb via jumps.
// A path snakes toward the summit using a tan grass/earth surface.
export function hillHeight(x,z){
 const r=Math.hypot((x+52)/25,(z-2)/29);return r>1?0:Math.max(0,Math.floor(24*(1-r)));
}
for(let x=-77;x<=-27;x++)for(let z=-27;z<=31;z++){
 const h=hillHeight(x,z);if(!h)continue;
 const path=Math.abs(z-(2+Math.round(3*Math.sin((x+52)/5))))<1.2&&x>=-52;
 for(let y=0;y<h;y++)L(x,y,z,y===h-1?(path?'path':(x+z)%7===0?'grassDark':(x+z)%5===0?'grassLight':'grass'):y===h-2?'grassDark':'rock','mountain');
}
// Forest with mature trunks and broad, spaced block canopies. A central footpath
// is kept open; the user can freely cut trees and replant using wood/stone/gem.
for(let x=-48;x<=-12;x+=6)for(let z=36;z<=70;z+=6){
 const tx=x+(((x+z)%3+3)%3)-1,tz=z+(((x-z)%3+3)%3)-1;
 if(Math.abs(tx+30)<4||Math.abs(tz-53)<3)continue;
 const h=4+((tx*7+tz*11)%3+3)%3;
 for(let y=0;y<h;y++)L(tx,y,tz,'trunk','forest');
 for(let y=h-2;y<=h+1;y++){const radius=y===h+1?1:2;for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++)if(Math.abs(dx)+Math.abs(dz)<=radius+1&&(dx||dz||y>=h))L(tx+dx,y,tz+dz,(dx+dz+y)%3===0?'leaf2':'leaf','forest')}
 L(tx,h+2,tz,'leaf2','forest');
}
// Mall: two genuinely walkable storeys with a central open atrium, two-way
// six-wide entrances, modular shop counters and a three-block-wide staircase.
for(let x=-37;x<=-7;x++)for(let z=-56;z<=-24;z++){
 L(x,0,z,'mallFloor','mall');
 const atrium=x>=-27&&x<=-18&&z>=-46&&z<=-35,stairs=x>=-34&&x<=-32&&z>=-35&&z<=-29;
 if(!atrium&&!stairs)L(x,6,z,'mallFloor2','mall');
 L(x,12,z,'shoppingRoof','mall');
 const edge=x===-37||x===-7||z===-56||z===-24;
 if(edge)for(let y=1;y<12;y++){
  const entry=((z===-56||z===-24)&&x>=-25&&x<=-19||(x===-37||x===-7)&&z>=-43&&z<=-37)&&y<=4;
  if(entry)continue;
  const m=y===5||y===6||y===11?'stripe':y>=2&&y<=4||y>=8&&y<=10?'window':'mallWall';L(x,y,z,m,'mall');
 }
}
// Tall roof trim and orange entrance canopy.
for(let x=-37;x<=-7;x++)for(const z of [-56,-24])L(x,13,z,'stripe','mall');
for(let z=-55;z<=-25;z++)for(const x of [-37,-7])L(x,13,z,'stripe','mall');
for(let x=-26;x<=-18;x++)for(let z=-26;z<=-24;z++)L(x,5,z,'stripe','mall');
// Broad stairs from y=1 plaza level to second-storey floor y=7.
// The final row opens onto the second floor at z=-36.
for(let i=0;i<7;i++)for(let x=-34;x<=-32;x++)for(let y=1;y<=i+1;y++)L(x,y,-29-i,'mallFloor2','mall');
// Stair last row top at y=8; upper floor next row top7. Both reachable by a
// one-block jump/step. Interior counters and booth divisions retain passages.
const shops=[[-35,-31,-52,-48,'pink'],[-13,-9,-52,-48,'mint'],[-35,-31,-43,-39,'cerulean'],[-13,-9,-43,-39,'orange'],[-13,-9,-32,-28,'pink']];
for(const [x1,x2,z1,z2,m] of shops)for(const y of [1,7]){
 for(let x=x1;x<=x2;x++)L(x,y,z1,m,'mall');
 for(let z=z1+1;z<=z2;z++)L(x1,y,z,m,'mall');
 for(let x=x1;x<=x2;x++)L(x,y+2,z1,m,'mall');
}
for(let x=-27;x<=-18;x++)for(const z of [-47,-34])L(x,7,z,'glass','mall');
for(let z=-46;z<=-35;z++)for(const x of [-28,-17])L(x,7,z,'glass','mall');
// Castle: 30×30, two-block curtain walls, large gates, spacious courtyard,
// four hollow towers with platforms, and an accessible two-level central keep.
for(let x=2;x<=31;x++)for(let z=-58;z<=-29;z++){
 const edge=x<=3||x>=30||z<=-57||z>=-30;if(!edge)continue;
 for(let y=0;y<=8;y++){
  const gate=(z>=-30||z<=-57)&&x>=14&&x<=19&&y<=4;
  if(!gate)L(x,y,z,y===3||y===8?'brick':'castle','castle');
 }
 if((x+z)%3!==0)L(x,9,z,'castle','castle');
}
for(const [x1,z1] of [[2,-58],[25,-58],[2,-35],[25,-35]]){
 const x2=x1+6,z2=z1+6;
 for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++){
  L(x,0,z,'castleFloor','castle');
  for(const y of [6,12])L(x,y,z,'castleFloor','castle');
  const edge=x===x1||x===x2||z===z1||z===z2;
  if(edge)for(let y=1;y<=15;y++){
   const inwardX=x1<10?x===x2:x===x1,inwardZ=z1< -40?z===z2:z===z1;
   const door=(inwardX&&z===z1+3||inwardZ&&x===x1+3)&&y<=3;
   if(door){largeBlocks.delete(key(x,y,z));continue}
   const slit=y%5===3&&(x===x1+3||z===z1+3);
   if(!slit)L(x,y,z,y===5||y===11?'brick':'castle','castle');
  }
  if(edge&&(x+z)%2===0)L(x,16,z,'castle','castle');
 }
 for(let y=16;y<=19;y++)L(x1+3,y,z1+3,'stoneDark','castle');
 rect(x1+3,x1+5,19,z1+3,z1+3,'flag','castle');
 // Towers have internal switchback stairs and cut floor holes.
 for(let i=0;i<6;i++){
  const z=z1+1+i,x=x1+1;
  for(let y=1;y<=i+1;y++)L(x,y,z,'stoneDark','castle');
  if(z<=z2-1)largeBlocks.delete(key(x,6,z));
  const zB=z2-1-i,xB=x2-1;
  if(zB>=z1+1){for(let y=7;y<=7+i;y++)L(xB,y,zB,'stoneDark','castle');largeBlocks.delete(key(xB,12,zB))}
 }
}
// Central keep, 14×15, two levels, interior stair and front/back portal.
for(let x=10;x<=23;x++)for(let z=-51;z<=-37;z++){
 L(x,0,z,'castleFloor','castle');
 if(!(x>=11&&x<=12&&z>=-48&&z<=-42))L(x,5,z,'castleFloor','castle');
 L(x,11,z,'brick','castle');
 if(x===10||x===23||z===-51||z===-37)for(let y=1;y<=10;y++){
  if((z===-37||z===-51)&&x>=15&&x<=18&&y<=3)continue;
  if((y===3||y===8)&&(x+z)%4===0)continue;
  L(x,y,z,y===5?'brick':'castle','castle');
 }
 if((x===10||x===23||z===-51||z===-37)&&(x+z)%2===0)L(x,12,z,'castle','castle');
}
for(let i=0;i<6;i++)for(let x=11;x<=12;x++)for(let y=1;y<=i+1;y++)L(x,y,-42-i,'stoneDark','castle');
for(let x=13;x<=20;x++)L(x,1,-49,'castleFloor','castle');
// Two broad, symmetric walkable bridges. Each spans the whole 27-block river
// plus banks; deck gradually rises toward midspan, rails do not obstruct traffic.
for(const cz of [-25,25]){
 for(let x=30;x<=66;x++)for(let z=cz-3;z<=cz+3;z++){
  const d=Math.min(x-30,66-x),y=Math.min(3,Math.floor(d/4));
  L(x,y,z,'bridgeDeck','bridge');
  if(z===cz-3||z===cz+3)L(x,y+1,z,'rail','bridge');
  if((x===31||x===39||x===48||x===57||x===65)&&(z===cz-3||z===cz+3))for(let yy=0;yy<y;yy++)L(x,yy,z,'bridgeStone','bridge');
 }
}
export const LANDMARK_BLOCKS_V2=Object.freeze([...largeBlocks.values()]);
export const landmarkBlocks=g=>mapDefinition(g)?.blocks|| (isLargeWorld(g)?LANDMARK_BLOCKS_V2:g?.worldVersion===1?LANDMARK_BLOCKS:[]);
export const TRAMPOLINES_V2=Object.freeze([...TRAMPOLINES,
 {id:'trampoline4',x:-26.5,y:0,z:-22.5,kind:'trampoline',dx:1,dz:0},
 {id:'trampoline5',x:30.5,y:0,z:-20.5,kind:'trampoline',dx:-1,dz:0},
 {id:'trampoline6',x:-8.5,y:0,z:31.5,kind:'trampoline',dx:1,dz:0},
 {id:'trampoline7',x:67.5,y:0,z:-2.5,kind:'trampoline',dx:0,dz:1},
 {id:'trampoline8',x:-60.5,y:0,z:-40.5,kind:'trampoline',dx:1,dz:0},
 {id:'trampoline9',x:-60.5,y:0,z:40.5,kind:'trampoline',dx:1,dz:0},
 {id:'trampoline10',x:30.5,y:0,z:45.5,kind:'trampoline',dx:0,dz:-1},
 {id:'trampoline11',x:68.5,y:0,z:47.5,kind:'trampoline',dx:-1,dz:0}
]);
export const trampolines=g=>mapDefinition(g)?.trampolines|| (isLargeWorld(g)?TRAMPOLINES_V2:g?.worldVersion===1?TRAMPOLINES:[]);
export function trampolineLaunch(p,seq,at,direction=null,legacy=false){
 const apex=legacy?5.6:TRAMPOLINE_APEX,range=legacy?20:TRAMPOLINE_RANGE;
 const vy=Math.sqrt(2*TRAMPOLINE_GRAVITY*apex),t=2*vy/TRAMPOLINE_GRAVITY,v=range/t;
 const n=Math.hypot(direction?.x,direction?.z),dx=Number.isFinite(n)&&n>.1?direction.x/n:p.dx,dz=Number.isFinite(n)&&n>.1?direction.z/n:p.dz;
 return {seq,at,x:p.x,y:p.y,z:p.z,vx:dx*v,vz:dz*v,vy,gravity:TRAMPOLINE_GRAVITY};
}
// Exact kinematics over small, collision-checked substeps; returns the last safe point.
// Landing or hitting any obstacle terminates ballistic horizontal momentum safely.
export function stepTrampoline(position,flight,dt,collision){
 let {x,y,z}=position,vy=flight.vy;const {vx,vz,gravity}=flight;
 const n=Math.max(1,Math.ceil(Math.hypot(vx,vy,vz)*dt/.065)),h=dt/n;
 for(let i=0;i<n;i++){
  const nx=x+vx*h,nz=z+vz*h,ny=y+vy*h-gravity*h*h/2,nv=vy-gravity*h;
  if(collision(nx,ny,nz)){
   // Find the contact point by bisection (never pass through a wall/roof/ground).
   let lo=0,hi=h;for(let j=0;j<12;j++){const t=(lo+hi)/2;if(collision(x+vx*t,y+vy*t-gravity*t*t/2,z+vz*t))hi=t;else lo=t}
   const hitX=x+vx*lo,hitY=y+vy*lo-gravity*lo*lo/2,hitZ=z+vz*lo;
   const grounded=nv<=0&&collision(hitX,hitY-.035,hitZ);
   const ceiling=nv>0&&collision(hitX,hitY+.035,hitZ);
   return {x:hitX,y:hitY,z:hitZ,vy:grounded||ceiling?0:nv,landed:grounded,flight:null};
  }
  x=nx;y=ny;z=nz;vy=nv;
 }
 return {x,y,z,vy,landed:false,flight:{...flight,vy}};
}
