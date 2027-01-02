// VocabCraft Castle Town — original deterministic voxel geography.
// The source video suggested the joy of walking between white-plastered shops,
// entering rooms, and discovering a garden beyond a narrow lane. These are
// general design ideas: this layout, building dimensions and palette are new.
const MIN=-80,MAX=79,TOP=48,MAX_DEPTH=5;
const blocks=new Map(),tints=new Map(),stairTreads=new Map();
const K=(x,y,z)=>x+'_'+y+'_'+z, XZ=(x,z)=>x+'_'+z;
const C={
 granite:[.40,.42,.45], graniteLight:[.50,.50,.50], graniteDark:[.28,.32,.36],
 plaster:[.91,.87,.78], plasterWarm:[.95,.87,.70], plasterCool:[.79,.83,.80],
 timber:[.37,.23,.16], timberGold:[.60,.42,.26], timberLight:[.70,.52,.32],
 tile:[.18,.22,.27], tileLight:[.26,.31,.38], tileDark:[.12,.15,.20],
 paper:[.92,.80,.59], amber:[.87,.63,.30], red:[.83,.20,.18],
 vermilion:[.70,.15,.13], indigo:[.18,.34,.57], jade:[.22,.48,.37],
 moss:[.36,.49,.27], leaf:[.32,.60,.27], leaf2:[.40,.68,.34], blossom:[.88,.53,.66],
 sidewalk:[.61,.56,.48], pebble:[.53,.53,.50], tatami:[.73,.66,.43],
 lawn:[.40,.61,.29], gravel:[.78,.74,.63], sand:[.72,.63,.48],
 woodDeck:[.58,.42,.24], iron:[.34,.39,.44], gold:[.89,.70,.27], glass:[.55,.71,.73]
};
function put(x,y,z,m,area){
 if(x<MIN||x>MAX||z<MIN||z>MAX||y<0||y>TOP)throw RangeError('castle block outside bounds: '+[x,y,z]);
 if(!C[m])throw Error('unknown material '+m);
 // A small deterministic tonal shift creates individual stones, tiles and
 // timber blocks without external texture assets or additional draw calls.
 const variation=(/granite|tile|timber|plaster/.test(m)?(((x*73+y*37+z*19)%9+9)%9-4)*.008:0);
 const color=variation?C[m].map(v=>Math.max(0,Math.min(1,v+variation))):C[m];
 blocks.set(K(x,y,z),{x,y,z,color,area,material:m});
}
const erase=(x,y,z)=>blocks.delete(K(x,y,z));
const fill=(x1,x2,y1,y2,z1,z2,m,a)=>{for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)for(let y=y1;y<=y2;y++)put(x,y,z,m,a)};
const floor=(x1,x2,y,z1,z2,m,a)=>fill(x1,x2,y,y,z1,z2,m,a);
const tint=(x1,x2,z1,z2,m)=>{for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)if(x>=MIN&&x<=MAX&&z>=MIN&&z<=MAX)tints.set(XZ(x,z),C[m])};
function outline(x1,x2,y1,y2,z1,z2,m,a,predicate=()=>true){
 for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)if(x===x1||x===x2||z===z1||z===z2){
  for(let y=y1;y<=y2;y++)if(predicate(x,y,z))put(x,y,z,m,a);
 }
}
// An east-west river encloses the north-side citadel. The meanders become
// straight at the central bridge. Angled banks elsewhere keep the horizon varied.
const riverCentre=x=>-29+Math.round(2*Math.sin(x/19)+Math.sin(x/11));
const RIVER_EXITS=[-62,-31,31,62];
function riverDepthAt(x,z){
 const dist=Math.abs(z-riverCentre(x));
 if(dist>5)return 0;
 // Stone stair approaches run all the way to the river floor at four marked
 // channels; underwater stair blocks are the existing terrain, not decorations.
 if(RIVER_EXITS.some(xx=>Math.abs(x-xx)<=2))return Math.min(MAX_DEPTH,6-dist);
 return dist===5?3:MAX_DEPTH;
}
const riverCell=(x,z)=>riverDepthAt(x,z)>0;
const groundColor=(x,z)=>{
 const c=tints.get(XZ(x,z));if(!c)return null;
 const v=(((x*37+z*59)%7+7)%7-3)*.009;
 return c.map(k=>Math.max(0,Math.min(1,k+v)));
};
const landmarks=[];
const label=(id,label,short,xmin,xmax,zmin,zmax,color)=>landmarks.push({id,label,short,xmin,xmax,zmin,zmax,color});
// The main stone causeway is aligned with the central keep, while two distant
// wooden bridges create other routes into the castle. Both banks slope up by
// single blocks to a raised centre; the bridge is six blocks wide between rails.
function bridge(cx,zStart,zEnd,width,main){
 const m=main?'graniteLight':'woodDeck',a='bridge';
 for(let z=zStart;z<=zEnd;z++){
  const d=Math.min(z-zStart,zEnd-z),h=main?Math.min(2,Math.floor(d/4)):0;
  for(let x=cx-width;x<=cx+width;x++){
   put(x,h,z,m,a);
   // Side rails only; the deck has uninterrupted standing headroom.
   if(Math.abs(x-cx)===width&&d>0)put(x,h+1,z,main?'graniteDark':'timber',a);
   if(Math.abs(x-cx)===width&&z%4===0&&d>0)put(x,h+2,z,main?'gold':'timberGold',a);
   if((z-zStart)%5===0&&Math.abs(x-cx)===width)for(let y=0;y<h;y++)put(x,y,z,'granite',a);
  }
 }
 tint(cx-width,cx+width,zStart-3,zStart-1,'sidewalk');tint(cx-width,cx+width,zEnd+1,zEnd+3,'sidewalk');
 label(a,main?'大橋':'脇橋',main?'MAIN BRIDGE':'BRIDGE',cx-width,cx+width,zStart,zEnd,'#a77e4b');
}
bridge(0,-38,-20,4,true);
bridge(-50,-39,-18,3,false);
bridge(50,-39,-18,3,false);
// Bank paths, open water exits, and orange stone posts distinguish access from
// the river wall. A player can reach either shore rather than fall forever.
for(let x=MIN+2;x<=MAX-2;x++){
 const c=riverCentre(x);
 for(const z of [c-6,c-7,c+6,c+7])tint(x,x,z,z,'pebble');
 if(Math.abs(x)%4===0&&!RIVER_EXITS.some(xx=>Math.abs(x-xx)<=3)&&![0,-50,50].some(xx=>Math.abs(x-xx)<=5)){
  put(x,0,c-6,'graniteDark','riverbank');put(x,0,c+6,'graniteDark','riverbank');
 }
}
for(const x of RIVER_EXITS)for(const s of [-1,1]){
 const z=riverCentre(x)+s*7;tint(x-2,x+2,z,z,'gravel');
 for(const dx of [-3,3]){put(x+dx,0,z,'granite','riverbank');put(x+dx,1,z,'amber','riverbank');}
}
// Citadel curtain walls: stepped stone base and white plaster beneath a dark
// tiled cap, with open gateways on all four sides. Its broad central court is
// a landmark and clear by design — not a giant solid cube.
const castle='castle';
tint(-27,27,-76,-37,'gravel');
tint(-5,5,-75,-37,'sidewalk');
tint(-27,27,-58,-54,'sidewalk');
const castleGate=(x,y,z)=>y<=5&&((z===-37||z===-76)&&Math.abs(x)<=4||(x===-27||x===27)&&Math.abs(z+56)<=3);
outline(-27,27,0,6,-76,-37,'plaster',castle,(x,y,z)=>!castleGate(x,y,z));
outline(-27,27,0,2,-76,-37,'granite',castle,(x,y,z)=>!castleGate(x,y,z));
outline(-27,27,6,6,-76,-37,'tile',castle);
outline(-28,28,6,6,-77,-36,'tileLight',castle,(x,y,z)=>!riverCell(x,z));
for(const [x,z] of [[-5,-37],[5,-37],[-5,-76],[5,-76],[-27,-60],[-27,-52],[27,-60],[27,-52]]){
 fill(x,x,0,6,z,z,'timber',castle);put(x,7,z,'gold',castle);
}
// An elaborate roof cap is stepped at its rim; interior remains genuinely open.
function tierRoof(x1,x2,z1,z2,y,a){
 outline(x1-1,x2+1,y,y,z1-1,z2+1,'tileDark',a);
 outline(x1,x2,y+1,y+1,z1,z2,'tileLight',a);
}
function shell(x1,x2,z1,z2,y1,y2,a,material,doorWidth=2,doorAxis='z'){
 outline(x1,x2,y1,y2,z1,z2,material,a,(x,y,z)=>{
  const mx=(x1+x2)/2,mz=(z1+z2)/2;
  const doorway=doorAxis==='z'?(z===z1||z===z2)&&Math.abs(x-mx)<=doorWidth:(x===x1||x===x2)&&Math.abs(z-mz)<=doorWidth;
  if(doorway&&y<y1+3)return false;
  return !((y===y1+2)&&(x===x1||x===x2?(z-z1)%5===2:(x-x1)%5===2));
 });
 outline(x1,x2,y1,y1,z1,z2,'timber',a,(x,y,z)=>{
  const mx=(x1+x2)/2,mz=(z1+z2)/2;return !(doorAxis==='z'?(z===z1||z===z2)&&Math.abs(x-mx)<=doorWidth:(x===x1||x===x2)&&Math.abs(z-mz)<=doorWidth);
 });
}
// Pitched roof covers the observation deck without closing the lookout.
// Open side walls preserve the panorama; generous four-block headroom and
// a stepped tile profile make the corner turrets recognisably Japanese.
function tileCanopy(x1,x2,z1,z2,y,a){
 const zc=(z1+z2)/2;
 for(let x=x1-1;x<=x2+1;x++)for(let z=z1-1;z<=z2+1;z++){
  const rise=Math.min(3,Math.floor(Math.min(z-z1+1,z2+1-z)));
  put(x,y+rise,z,z%3===0?'tileLight':'tile',a);
 }
 for(let x=x1;x<=x2;x++)put(x,y+4,Math.round(zc),'tileDark',a);
 for(const x of [x1-1,x2+1])put(x,y+4,Math.round(zc),'gold',a);
}
// Fill a single-level stair with full solid steps (no hidden thin collisions).
function stair(x1,x2,z0,dz,y0,n,a,m='timberGold'){
 for(let i=0;i<n;i++){fill(x1,x2,y0,y0+i,z0+dz*i,z0+dz*i,m,a);for(let x=x1;x<=x2;x++){const k=K(x,y0+i,z0+dz*i);stairTreads.set(k,blocks.get(k))}}
}
// Keep: three reachable interior floors plus roof terrace. Each staircase has
// a corresponding floor opening and a flat landing. The shrunk upper levels
// and projecting tiled eaves create a Japanese castle skyline.
shell(-13,13,-65,-44,0,3,castle,'plaster',2);
floor(-13,13,4,-65,-44,'timberGold',castle);
shell(-11,11,-63,-46,5,8,castle,'plasterCool',2);
floor(-11,11,9,-63,-46,'timberGold',castle);
shell(-8,8,-60,-49,10,13,castle,'plaster',1);
floor(-8,8,14,-60,-49,'timberGold',castle);
tierRoof(-13,13,-65,-44,4,castle);
tierRoof(-11,11,-63,-46,9,castle);
tierRoof(-8,8,-60,-49,14,castle);
for(let i=1;i<5;i++)for(let x=-9;x<=-7;x++)erase(x,4,-50-i);
stair(-9,-7,-50,-1,0,5,castle);
for(let i=1;i<5;i++)for(let x=4;x<=6;x++)erase(x,9,-59+i);
stair(4,6,-59,1,5,5,castle);
for(let i=1;i<5;i++)for(let x=-4;x<=-2;x++)erase(x,14,-51-i);
stair(-4,-2,-51,-1,10,5,castle);
outline(-8,8,15,15,-60,-49,'timber',castle);
for(const x of [-6,6])for(const z of [-58,-51]){put(x,15,z,'timber',castle);put(x,16,z,'gold',castle)}
// Roof ridge and gold ornaments, placed to the north of the clear roof landing.
for(let x=-4;x<=4;x++)for(let z=-59;z<=-57;z++)put(x,16,z,'tileLight',castle);
for(let x=-3;x<=3;x++)put(x,17,-58,'tileDark',castle);
put(-4,17,-58,'gold',castle);put(4,17,-58,'gold',castle);
// Tile canopy and gable crown above the accessible 15-block-high deck.
for(const x of [-6,6])for(const z of [-58,-51])fill(x,x,17,18,z,z,'timber',castle);
tileCanopy(-7,7,-59,-50,19,castle);
tint(-12,12,-64,-45,'tatami');
// The first/second-storey rooms include decorative dividers, sparse low seats
// and paper-panel accents but preserve straight routes to the stairs.
for(const z of [-61,-47])for(const x of [-11,-10,10,11])put(x,0,z,'timberGold',castle);
for(const x of [-4,4])for(const z of [-63,-46]){put(x,1,z,'paper',castle);put(x,2,z,'timberGold',castle)}
label('castle','中央の城・天守閣','CASTLE',-28,28,-77,-36,'#b3a89a');
// Four hollow corner towers, doors face into court, each with stair to a
// viewing platform. Gate cut-out keeps the wall intersection clear.
function tower(cx,cz){
 const a='watchtower',x1=cx-4,x2=cx+4,z1=cz-4,z2=cz+4;
 // A tower replaces the existing wall section through its footprint; otherwise
 // the old curtain would bisect the room and block its staircase.
 for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)for(let y=0;y<=8;y++)erase(x,y,z);
 shell(x1,x2,z1,z2,0,5,a,'plaster',1);
 outline(x1,x2,0,1,z1,z2,'granite',a,(x,y,z)=>!(Math.abs(x-cx)<=1&&(z===z1||z===z2)));
 floor(x1,x2,6,z1,z2,'timberGold',a);
 for(let i=3;i<7;i++)for(let x=cx-2;x<=cx-1;x++)erase(x,6,cz+3-i);
 stair(cx-2,cx-1,cz+3,-1,0,7,a);
 tierRoof(x1,x2,z1,z2,6,a);
 outline(x1,x2,7,7,z1,z2,'timber',a);
 for(const x of [x1+1,x2-1])for(const z of [z1+1,z2-1]){
  put(x,8,z,'gold',a);fill(x,x,9,10,z,z,'timber',a);
 }
 tileCanopy(x1,x2,z1,z2,11,a);
}
for(const [x,z] of [[-22,-70],[22,-70],[-22,-42],[22,-42]])tower(x,z);
// Exterior routes to the side gates, accessible from each side bridge.
// Open ornamental gardens on the north bank of the river.
tint(-50,50,-59,-54,'sidewalk');tint(-53,-47,-56,-38,'sidewalk');tint(47,53,-56,-38,'sidewalk');
function tree(x,z,y,a,blossom=false){
 fill(x,x,y,y+4,z,z,'timber',a);
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=5;dy++){
  if(Math.abs(dx)+Math.abs(dz)+(dy===5?1:0)>4)continue;
  if(!dx&&!dz&&dy<=4)continue;
  put(x+dx,y+dy,z+dz,blossom&&(dx*3+dz*5+dy)%4===0?'blossom':(dx+dz+dy)%2?'leaf':'leaf2',a);
 }
}
function garden(x1,x2,z1,z2,a){
 tint(x1,x2,z1,z2,'lawn');
 tint(x1,x2,Math.floor((z1+z2)/2),Math.floor((z1+z2)/2)+1,'gravel');
 for(let x=x1+3;x<=x2-3;x+=7){tree(x,z1+3,0,a,true);tree(x+1,z2-3,0,a,true)}
 for(let x=x1+2;x<=x2-2;x+=6){floor(x,x+1,0,z1+1,z1+1,'timberLight',a)}
}
garden(-46,-30,-51,-40,'garden');garden(30,46,-51,-40,'garden');
label('garden','桜の庭園','GARDEN',-46,-30,-51,-40,'#7ca05b');
label('garden','東の庭園','GARDEN',30,46,-51,-40,'#7ca05b');
// Castle-town southern district. Narrow alleys (at least two full cells),
// through-shops, open courtyards, wider north/south market avenue.
// Road colour is terrain only, so no unexpected step or collision appears.
tint(-49,49,-18,40,'sidewalk');tint(-5,5,-20,46,'pebble');
for(const z of [-10,8,26,40])tint(-52,52,z-1,z+1,'pebble');
// Outer wall sections deliberately have plenty of gaps at main and side roads.
const town='town';
for(const x of [-51,51])for(let z=-16;z<=37;z++){
 if([-11,8,26].some(k=>Math.abs(z-k)<=3))continue;
 for(let y=0;y<=3;y++)put(x,y,z,y<2?'granite':y===2?'plaster':'tile',town);
}
for(let x=-51;x<=51;x++)for(const z of [38,-17]){
 if(Math.abs(x)<=6||Math.abs(x-30)<=2||Math.abs(x+30)<=2||z===-17&&Math.abs(x)>=46)continue;
 for(let y=0;y<=3;y++)put(x,y,z,y<2?'granite':y===2?'plaster':'tile',town);
}
for(const [x,z] of [[-50,-14],[50,-14],[-50,34],[50,34]])tower(x,z);
function house(x1,x2,z1,z2,i,doorAxis='z'){
 const a='town',mx=Math.floor((x1+x2)/2),mz=Math.floor((z1+z2)/2),m=i%3===0?'plasterWarm':i%3===1?'plaster':'plasterCool';
 shell(x1,x2,z1,z2,0,3,a,m,1,doorAxis);
 tint(x1+1,x2-1,z1+1,z2-1,i%3===0?'tatami':'timberLight');
 // Alternating dark/bright timber bands, small window sills, tiled roofs:
 // buildings differ in both profile and room entrances.
 for(let x=x1;x<=x2;x+=3)for(const z of [z1,z2])if(!(doorAxis==='z'&&Math.abs(x-mx)<=1)){
  put(x,1,z,'timber',a);put(x,2,z,'timberGold',a)
 }
 if(doorAxis==='x')for(let z=z1;z<=z2;z+=3)for(const x of [x1,x2])if(Math.abs(z-mz)>1)put(x,1,z,'timber',a);
 outline(x1,x2,3,3,z1,z2,'timber',a);
 const tall=i%4===0;
 if(tall){
  floor(x1,x2,4,z1,z2,'timberGold',a);
  shell(x1+1,x2-1,z1+1,z2-1,5,7,a,m,1,doorAxis);
  const sx=x1+2,sz=z1+2;
  // Choose a stair aligned north/south with at least three clear cells ahead.
  for(let k=1;k<5;k++)for(let x=sx;x<=sx+1;x++)erase(x,4,sz+k);
  stair(sx,sx+1,sz,1,0,5,a);
  tierRoof(x1+1,x2-1,z1+1,z2-1,8,a);
  floor(x1+2,x2-2,8,z1+2,z2-2,'tile',a);
  outline(x1+2,x2-2,9,9,z1+2,z2-2,'tileLight',a);
 }else{
  floor(x1,x2,4,z1,z2,'tile',a);
 }
 // A low gabled roof profile. Extruding it only at y>=4 keeps alley headroom.
 const y=tall?9:5;
 for(let x=x1-1;x<=x2+1;x++)for(let z=z1-1;z<=z2+1;z++){
  const slope=Math.min(2,Math.floor(Math.min(x-x1+1,x2+1-x)/2));
  put(x,y+slope,z,(z%4===0)?'tileLight':'tile',a);
 }
 // Fabric-style accent next to the entrance, not across the doorway.
 const accent=i%2?'indigo':'jade';
 if(doorAxis==='z'){
  for(const x of [mx-2,mx+2])for(let yy=1;yy<=2;yy++)put(x,yy,z2,accent,a);
  for(const x of [mx-2,mx+2]){put(x,3,z2+1,'timber',a);put(x,2,z2+1,'red',a)}
 }else{
  for(const z of [mz-2,mz+2])for(let yy=1;yy<=2;yy++)put(x2,yy,z,accent,a);
  for(const z of [mz-2,mz+2]){put(x2+1,3,z,'timber',a);put(x2+1,2,z,'red',a)}
 }
 // Two small indoor display counters; both entrance/exit passages stay clear.
 for(let x=x2-2;x<=x2-1;x++)put(x,0,z1+2,'timberLight',a);
 if(!tall)for(let z=z2-3;z<=z2-2;z++)put(x1+1,0,z,'timberGold',a);
}
const buildings=[];
let idx=0;
for(const [xs,xe] of [[-44,-9],[9,44]])for(const z of [-13,0,13]){
 for(const xx of [xs,xs+12,xs+24]){
  const x1=xx,x2=xx+8,z1=z,z2=z+10;
  // Staggered through-lanes and a pair of missing houses form distinct
  // courtyards rather than a single regular lattice of cuboids.
  if(xs<0?((xx===xs+12&&z===0)||(xx===xs+24&&z===13)):((xx===xs+24&&z===0)||(xx===xs&&z===13))){garden(x1,x2,z1,z2,'garden');continue}
  house(x1,x2,z1,z2,idx++,(idx%3===0)?'x':'z');buildings.push({x1,x2,z1,z2});
 }
}
// Short back-alley partitions introduce a choice: take the next street around,
// or crouch under the low gate. The lane network retains normal standing routes.
for(const [cx,z] of [[-34,-1],[19,11],[-22,12],[31,-2]]){
 for(const x of [cx-1,cx+1])fill(x,x,0,2,z,z,'timber',town);
 put(cx,1,z,'tileDark',town);for(let x=cx-1;x<=cx+1;x++)put(x,2,z,'timberGold',town);
 tint(cx-1,cx+1,z-1,z+1,'gravel');
}
// Roofed two-house passage; the lane still has four blocks of clearance.
for(const [cx,z] of [[-34,-8],[19,5]]){
 floor(cx-2,cx+2,4,z-1,z+1,'tile',town);floor(cx-2,cx+2,5,z,z,'tileLight',town);
}
// Two small walled courtyards with offset gates; crossing from the confined
// alleys into a garden changes both line of sight and space.
for(let x=-32;x<=-24;x++)for(const z of [0,10])if(z===0?x!==-30&&x!==-29:x!==-27&&x!==-26)fill(x,x,0,1,z,z,'graniteLight','garden');
for(let z=0;z<=10;z++)for(const x of [33,41])if(x===33?z!==2&&z!==3:z!==7&&z!==8)fill(x,x,0,1,z,z,'timber','garden');
for(const [x,z] of [[-36,12],[-33,10],[-8,17],[8,-3],[18,11],[20,6],[43,11]]){
 if(!blocks.has(K(x,0,z)))put(x,0,z,'timberGold',town);
}
label('town','白壁の城下町','TOWN',-49,49,-17,38,'#c9bda9');
// South garden district: open grass and paving contrast with the tiny streets.
garden(-42,-9,28,35,'garden');garden(9,42,28,35,'garden');
label('garden','南庭園','S. GARDEN',-44,44,28,36,'#83a85d');
tint(-8,8,40,76,'sidewalk');tint(-46,46,45,49,'gravel');
garden(-38,-15,52,68,'park');garden(15,38,52,68,'park');
label('park','南公園','PARK',-40,40,52,70,'#73a35e');
// Equal personal workshop plots, two suburbs beside the town, with access
// lanes between rows and clear spawn at the south edge of every plot.
const plots=[];
for(const xs of [[-76,-70,-64,-58],[55,61,67,73]])for(let r=0;r<5;r++){
 const z=-16+r*8;
 for(const x of xs){plots.push({x,z});tint(x,x+3,z,z+3,'sand');tint(x-1,x+4,z+4,z+6,'gravel')}
}
label('plots','西の工房区','WEST LOTS',-77,-54,-16,23,'#b4a58c');
label('plots','東の工房区','EAST LOTS',53,77,-16,23,'#b4a58c');
// Small lantern markers in the wider open lanes; all other map-side blocks
// are intentionally sparse so the existing renderer has manageable geometry.
for(const x of [-5,5])for(let z=42;z<77;z+=7){put(x,0,z,'granite','park');put(x,1,z,'timber','park');put(x,2,z,'red','park')}
for(const x of [-66,66])for(const z of [-43,-55,-67])tree(x,z,0,'garden',false);
// Trampolines sit at coordinate cell centres on genuinely clear ground.
const trampolineCells=[[-47,-9,1,0],[46,-9,-1,0],[-47,8,1,0],[46,8,-1,0],
 [-47,26,1,0],[46,26,-1,0],[-35,46,1,0],[35,46,-1,0],
 [-48,-58,1,0],[48,-58,-1,0],[-45,-66,1,0],[45,-66,-1,0]];
const trampolines=trampolineCells.map(([x,z,dx,dz],i)=>({id:'trampoline'+i,x:x+.5,y:0,z:z+.5,kind:'trampoline',dx,dz}));
const approaches=[[-5,-19],[5,-19],[-5,8],[5,8],[-46,-11],[46,-11],[-46,26],[46,26],[-30,42],[30,42],[-50,-43],[50,-43],[0,-40],[0,-69]];
const coinSpots=[
 {x:.5,y:3.75,z:-29.5}, // crest of the main bridge
 {x:.5,y:15.82,z:-55.5}, // top-level lookout
 {x:-1.5,y:10.82,z:-57.5},
 {x:8.5,y:5.82,z:-53.5},
 {x:-49.5,y:1.75,z:-29.5},{x:50.5,y:1.75,z:-29.5},
 {x:-21.5,y:7.82,z:-69.5},{x:22.5,y:7.82,z:-69.5},
 {x:-49.5,y:7.82,z:34.5},{x:50.5,y:7.82,z:34.5},
 ...buildings.map(b=>({x:b.x1+4.5,y:.82,z:b.z1+5.5})),
 ...approaches.map(([x,z])=>({x:x+.5,y:.82,z:z+.5}))
].filter(c=>{
 const x=Math.floor(c.x),z=Math.floor(c.z),y=Math.floor(c.y);
 return !blocks.has(K(x,y,z))&&!blocks.has(K(x,y+1,z))&&
 (y>0?blocks.has(K(x,y-1,z)):!riverCell(x,z))
});
// Floating world-space wayfinding labels are optional for renderers that support them.
const signs=Object.freeze([
 {x:0,y:6,z:-18.5,text:'大橋 · GREAT BRIDGE',color:'#fff1c5',scale:1.1},
 {x:0,y:8,z:-36,text:'天守閣 · CASTLE',color:'#fff1c5',scale:1.15},
 {x:0,y:4,z:39.5,text:'城下町 · CASTLE TOWN',color:'#fff1c5',scale:1.05},
 {x:-30,y:3,z:27,text:'桜庭園 · GARDEN',color:'#ffd7e2'},
 {x:30,y:3,z:27,text:'桜庭園 · GARDEN',color:'#ffd7e2'},
 {x:-54,y:3,z:7,text:'西の工房 · WEST LOTS',color:'#d9f7ee'},
 {x:54,y:3,z:7,text:'東の工房 · EAST LOTS',color:'#d9f7ee'},
 ...RIVER_EXITS.flatMap(x=>[-1,1].map(s=>({x:x+.5,y:2,z:riverCentre(x)+s*7,text:'水辺階段 · WATER EXIT',color:'#bfeaff',scale:.8})))
]);
export const CASTLE_MAP=Object.freeze({
 id:'castle',label:'城下町',blocks:Object.freeze([...blocks.values()]),landmarks:Object.freeze(landmarks),trampolines:Object.freeze(trampolines),
 riverCell,riverDepth:MAX_DEPTH,riverDepthAt,stairsAt:(x,y,z)=>{const k=K(x,y,z);return stairTreads.has(k)&&stairTreads.get(k)===blocks.get(k)},groundColor,signs,plots:Object.freeze(plots),approaches:Object.freeze(approaches),coinSpots:Object.freeze(coinSpots)
});
