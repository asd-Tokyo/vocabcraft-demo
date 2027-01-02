import assert from 'node:assert/strict';
import {AKIBA_STATION_MAP as m,HD_EDGE,HD_CENTER,HD_INVERSE} from './akiba-station-map.mjs';
const k=(x,y,z)=>(y*350+z+175)*350+x+175,at=m.blockAt;
const solid=(x,y,z)=>y<0?y>=-6&&(!m.riverCell(x,z)||y<-m.riverDepthAt(x,z)):!!at(x,y,z);
const standing=(x,y,z)=>x>=-175&&x<=174&&z>=-175&&z<=174&&y>=0&&y<=46&&!solid(x,y,z)&&!solid(x,y+1,z)&&solid(x,y-1,z);
const start=[Math.floor(m.spawn.x),0,Math.floor(m.spawn.z)];
const reached=new Set([k(...start)]),q=[start];
const began=performance.now();
for(let i=0;i<q.length;i++){
 const [x,y,z]=q[i];
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const ny of [y,y+1,y-1]){
  const nx=x+dx,nz=z+dz,id=k(nx,ny,nz);
  if(reached.has(id)||!standing(nx,ny,nz)||ny>y&&solid(x,y+2,z)||ny<y&&solid(nx,y+1,nz))continue;
  reached.add(id);q.push([nx,ny,nz]);break
 }
}
const has=(x,y,z)=>reached.has(k(x,y,z));
const near=(x,y,z,r=1)=>{for(let xx=x-r;xx<=x+r;xx++)for(let zz=z-r;zz<=z+r;zz++)if(has(xx,y,zz))return true;return false};
function direct(path){
 return path.every(([x,y,z],i)=>standing(x,y,z)&&(i===path.length-1||path[i+1][1]<=y||!solid(x,y+2,z)));
}
let checks=0;
function ok(label,test){checks++;assert(test,label);console.log('PASS',label)}
ok('new immutable ID & bounds',m.id==='akibaStation'&&m.bounds.min===-175&&m.bounds.max===174&&m.bounds.maxY===48);
ok('HD edges/inverse valid exact partition',HD_EDGE(-80)===-175&&HD_EDGE(80)===175&&Array.from({length:350},(_,i)=>i-175).every(x=>HD_EDGE(HD_INVERSE(x))<=x&&x<HD_EDGE(HD_INVERSE(x)+1)));
ok('legal unique indexed blocks',m.blocks.every(b=>b.x>=-175&&b.x<=174&&b.z>=-175&&b.z<=174&&b.y>=0&&b.y<=48&&b.color.length===3&&b.color.every(c=>c>=0&&c<=1)&&at(b.x,b.y,b.z)===b)&&new Set(m.blocks.map(b=>k(b.x,b.y,b.z))).size===m.blocks.length);
ok('safe station practice spawn',standing(...start));
ok('40 plots, 16 unique reachable cells per plot',m.plots.length===40&&new Set(m.plots.flatMap(p=>Array.from({length:16},(_,i)=>k(p.x+i%4,0,p.z+(i>>2))))).size===640&&m.plots.every(p=>Array.from({length:16},(_,i)=>has(p.x+i%4,0,p.z+(i>>2))).every(Boolean)));
ok('12 pads reachable and unique',m.trampolines.length===12&&new Set(m.trampolines.map(p=>p.id)).size===12&&m.trampolines.every(p=>has(Math.floor(p.x),p.y,Math.floor(p.z))));
ok('100+ reachable coin spots, including 9F',m.coinSpots.length>=100&&m.coinSpots.every(p=>has(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)))&&m.coinSpots.some(p=>Math.floor(p.y)===40));
ok('all 32 commercial buildings have walkable entrances',m.entries.length===32&&m.entries.every(p=>has(p.x,p.y,p.z)));
for(const p of m.targets)ok(p.name,near(p.x,p.y,p.z,p.range));
for(const s of m.stairs){
 const path=[[s.x,s.y,s.z]];
 for(let step=0;step<4;step++)for(let sub=0;sub<s.tread;sub++)path.push([s.x,s.y+step+1,s.z+s.dir*(step*s.tread+sub+1)]);
 path.push([s.x,s.y+5,s.landing]);
 ok(s.id+' '+(s.f+1)+'階直線階段',direct(path));
}
for(const [name,x,y,z] of [['Yamanote west',-18,6,43],['Yamanote east',-6,6,43],['Sobu north',-24,10,38],['Sobu south',33,10,49]])ok(name,near(Math.floor(HD_CENTER(x)),y,Math.floor(HD_CENTER(z)),2));
// 4本の駅階段を拡張した踏面一段ずつ直進できること（迂回なし）。
for(const [name,x,z,dx,dz,n] of [
 ['Yamanote west',-18,32,0,1,6],['Yamanote east',-6,55,0,-1,6],
 ['Sobu north',-43,38,1,0,10],['Sobu south',18,49,1,0,10]
]){
 const path=[];let xx=Math.floor(HD_CENTER(x)),zz=Math.floor(HD_CENTER(z));
 path.push([xx,0,zz]);
 for(let i=1;i<=n;i++){
  const a=x+i*dx,b=z+i*dz,tx=Math.floor(HD_CENTER(a)),tz=Math.floor(HD_CENTER(b));
  const height=i-1;
  while(xx!==tx||zz!==tz){xx+=dx;zz+=dz;const level=standing(xx,height,zz)?height:i;path.push([xx,level,zz]);}
 }
 ok(name+' direct enlarged staircase',direct(path)&&path.at(-1)[1]===n);
}
const names=['robot-cafe','curry-west','curry-east','atre-west','atre-east','akiba-mall','remm','mcd','burger','radio','fsi'];
ok('nostalgic stores, station retail, and anchor facilities retained',names.every(id=>m.landmarks.some(a=>a.id===id)));
ok('railway trains retained',m.blocks.some(b=>b.area==='train-yamanote'&&b.material==='trainGreen')&&m.blocks.some(b=>b.area==='train-sobu'&&b.material==='trainYellow'));
// 新規駅導線の各セルに足場、2セルの頭上空間、隣接連結（段差は1以下）がある。
for(const r of m.stationRoutes){
 const p=r.path;
 ok(r.name,direct(p)&&direct([...p].reverse())&&p.every(([x,y,z],i)=>has(x,y,z)&&(i===0||Math.abs(x-p[i-1][0])+Math.abs(z-p[i-1][2])===1&&Math.abs(y-p[i-1][1])<=1)));
}
for(const g of m.stationGates)for(const p of g.lanes){
 ok(g.name+' レーン '+p.z,[-2,-1,0,1,2].every(dx=>standing(p.x+dx,p.y,p.z)&&has(p.x+dx,p.y,p.z)));
}
ok('東西自由通路3セル幅全長',Array.from({length:204},(_,i)=>-105+i).every(x=>[111,112,113].every(z=>standing(x,0,z)&&has(x,0,z))));
ok('駅・広場テクスチャ型',m.groundTextureAt(-70,113)==='concourse'&&m.groundTextureAt(49,117)==='plaza');
ok('量販店中央EV着地9フロア保持',Array.from({length:9},(_,i)=>i*5).every(y=>standing(103,y,43)&&has(103,y,43)));
ok('アトレ1・2各6フロア',m.targets.filter(p=>p.name.startsWith('アトレ秋葉原1風')&&/ [1-6]F$/.test(p.name)).length===6&&m.targets.filter(p=>p.name.startsWith('アトレ秋葉原2風')&&/ [1-6]F$/.test(p.name)).length===6);
// 連絡通路を確保しながら各階に商品・レジ・受付を見せる壁際什器がある。
for(const [area,themes] of [['atre-west',[['sweets'],['hobby','book1'],['grocery'],['tan','screen'],['screen'],['screen']]],['atre-east',[['screen'],...Array(5).fill(['grocery','tan','screen'])]]]){
 for(const [f,mats] of themes.entries())for(const material of mats){
  const matching=m.blocks.filter(b=>b.area===area&&b.y>=f*5&&b.y<(f+1)*5&&b.material===material);
  ok(area+' '+(f+1)+'F '+material+' 展示と近接可能性',matching.length>0&&matching.some(b=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>has(b.x+dx,f*5,b.z+dz))));
 }
}
ok('旧BOSE 2F・音響棚・ガラス壁',m.blocks.some(b=>b.area==='bose'&&b.material==='audioGlass'&&b.y>=5)&&m.blocks.some(b=>b.area==='bose'&&b.material==='speaker')&&m.blocks.some(b=>b.area==='bose'&&b.material==='headphones')&&m.targets.some(p=>p.name==='旧BOSE売場2F 試聴コーナー'&&p.y===5&&near(p.x,p.y,p.z,p.range)));
ok('中央南広場からトリム正面の歩行余地',Array.from({length:10},(_,i)=>29+i).every(x=>[112,113,114,115,116,117,118].every(z=>standing(x,0,z)&&has(x,0,z))));
console.log('PASS',checks,'assertions',q.length,'reachable positions /',m.blocks.length,'blocks /',m.coinSpots.length,'coins /',Math.round(performance.now()-began),'ms');
