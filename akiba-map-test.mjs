import assert from 'node:assert/strict';
import {AKIBA_MAP as m,AKIBA_FLOOR_NAMES} from './akiba-map.mjs';
const k=(x,y,z)=>x+'_'+y+'_'+z;
const blocks=new Map(m.blocks.map(b=>[k(b.x,b.y,b.z),b]));
const solid=(x,y,z)=>y<0?y>=-6&&(!m.riverCell(x,z)||y<-m.riverDepthAt(x,z)):blocks.has(k(x,y,z));
const standing=(x,y,z)=>x>=-80&&x<=79&&z>=-80&&z<=79&&y>=0&&y<=46&&!solid(x,y,z)&&!solid(x,y+1,z)&&solid(x,y-1,z);
const start=[9,0,29];assert(standing(...start));
const visited=new Set([k(...start)]),queue=[start];
for(let i=0;i<queue.length;i++){
 const [x,y,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const ny of [y,y+1,y-1]){
  const nx=x+dx,nz=z+dz,kk=k(nx,ny,nz);
  if(visited.has(kk)||!standing(nx,ny,nz)||ny>y&&solid(x,y+2,z)||ny<y&&solid(nx,y+1,nz))continue;
  visited.add(kk);queue.push([nx,ny,nz]);break;
 }
}
const reached=(x,y,z)=>visited.has(k(x,y,z));
function near(x,y,z,r=1){
 for(let xx=x-r;xx<=x+r;xx++)for(let zz=z-r;zz<=z+r;zz++)if(reached(xx,y,zz))return true;
 return false;
}
let checks=0;
function ok(label,test){checks++;assert(test,label);console.log('PASS',label)}
ok('unique blocks all legal and colored',blocks.size===m.blocks.length&&m.blocks.every(b=>b.x>=-80&&b.x<=79&&b.z>=-80&&b.z<=79&&b.y>=0&&b.y<=48&&b.color.length===3&&b.color.every(c=>Number.isFinite(c)&&c>=0&&c<=1)));
ok('40 independent 4x4 build plots',m.plots.length===40&&new Set(m.plots.flatMap(p=>Array.from({length:16},(_,i)=>k(p.x+i%4,0,p.z+Math.floor(i/4))))).size===640);
ok('all plots standable and reachable',m.plots.every(p=>Array.from({length:16},(_,i)=>reached(p.x+i%4,0,p.z+Math.floor(i/4))).every(Boolean)));
ok('12 distinct reachable trampolines',m.trampolines.length===12&&new Set(m.trampolines.map(p=>p.id)).size===12&&m.trampolines.every(p=>reached(Math.floor(p.x),p.y,Math.floor(p.z))));
ok('ground and river colors/geometry',m.groundColor(-54,-23)!==null&&m.riverDepthAt(0,65)===5&&m.riverDepthAt(0,0)===0);
ok('landmarks follow official layout',m.landmarks.find(a=>a.id==='udx').xmax<0&&m.landmarks.find(a=>a.id==='fsi').xmin>0&&m.landmarks.find(a=>a.id==='akiba-mall').xmin>m.landmarks.find(a=>a.id==='fsi').xmax&&m.landmarks.find(a=>a.id==='station').zmin>m.landmarks.find(a=>a.id==='akiba-mall').zmax&&m.landmarks.find(a=>a.id==='remm').zmin>m.landmarks.find(a=>a.id==='station').zmax);
for(let f=0;f<9;f++)ok(AKIBA_FLOOR_NAMES[f]+' reached',near(52,f*5,20,2));
for(const [name,x,y,z,r] of [
 ['7F bookstore aisle',42,30,20,1],['4F audio/TV',44,15,18,1],['8F restaurant',44,35,20,1],['9F view terrace',44,40,24,1],
 ['remm 2F reception',11,5,57,2],['McDonalds register',8,0,10,2],['Burger register',56,0,55,2],['Fuji soba interior',-47,0,55,1],
 ['Fujisoft lobby',13,0,-14,2],['UDX lobby',-29,0,-12,2],['Daibiru lobby',-31,0,13,2],
 ['electric town station exit',-46,0,43,1],['central north station exit',9,0,40,1],['showa station exit',44,0,43,1],
 ['Yamanote west platform',-18,6,43,1],['Yamanote east platform',-6,6,43,1],['Sobu north platform',-24,10,38,1],['Sobu south platform',33,10,49,1],
 ['Manseibashi cross river',-54,0,73,2],['Izumibashi cross river',69,0,73,2]
])ok(name,near(x,y,z,r));
// 直線階段も迂回なしで、1段の高低差・頭上のクリアランスを満たす。
for(const [label,x,z,dx,dz,n] of [
 ['Yamanote west',-18,32,0,1,6],['Yamanote east',-6,55,0,-1,6],
 ['Sobu north',-43,38,1,0,10],['Sobu south',18,49,1,0,10]
]){
 const path=Array.from({length:n+1},(_,i)=>[x+i*dx,i,z+i*dz]);
 ok(label+' direct staircase',path.every(([a,y,b],i)=>standing(a,y,b)&&(i===n||!solid(a,y+2,b))));
}
const trains=m.blocks.filter(b=>b.area==='train-yamanote'||b.area==='train-sobu');
ok('both train colors, windows, doors and roofs rendered',trains.some(b=>b.material==='trainGreen')&&trains.some(b=>b.material==='trainYellow')&&trains.some(b=>b.material==='trainWindow')&&trains.some(b=>b.material==='trainRoof'));
ok('train cars do not overlap either railway platform nor its stairs',trains.every(b=>b.area==='train-yamanote'?b.y>=7&&(b.z<37||b.z>50)&&(b.x>=-15&&b.x<=-9):b.y>=11&&(b.z===41||b.z===42||b.z===45||b.z===46)));
const badCoins=m.coinSpots.filter(c=>!reached(Math.floor(c.x),Math.floor(c.y),Math.floor(c.z)));
ok('upper-floor coins reachable',m.coinSpots.some(c=>c.y>=40)&&m.coinSpots.some(c=>c.y>=30)&&badCoins.length===0);
console.log('PASS',checks,'assertions,',visited.size,'reachable nodes,',m.blocks.length,'blocks,',m.coinSpots.length,'coin candidate spots');
console.log('reachable standing positions by mall floor',Array.from({length:9},(_,f)=>queue.filter(([x,y,z])=>x>=32&&x<=62&&z>=5&&z<=35&&y===f*5).length));
