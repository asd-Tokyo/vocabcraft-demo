// Rendering-only interpolation. Shared positions and all game checks remain authoritative.
export const KNOCKBACK_MS=3000;
export function flightActive(p,now){return !!p?.warp?.flight&&now<p.warp.at+p.warp.ms}
export function knockbackPoint(w,t){const u=Math.max(0,Math.min(1,t));return {x:w.fromX+(w.x-w.fromX)*u,y:w.fromY+(w.y-w.fromY)*u+4*w.arc*u*(1-u),z:w.fromZ+(w.z-w.fromZ)*u}}
export function smoothPeers(raw,cache,t){
 const seen=new Set();
 const result=raw.map(p=>{
  seen.add(p.id);let v=cache.get(p.id);
  if(!v||Math.hypot(p.x-v.x,p.y-v.y,p.z-v.z)>12){v={x:p.x,y:p.y,z:p.z,t};cache.set(p.id,v)}
  const dt=Math.max(0,Math.min(.25,t-v.t)),a=1-Math.exp(-dt*9);v.x+=(p.x-v.x)*a;v.y+=(p.y-v.y)*a;v.z+=(p.z-v.z)*a;v.t=t;
  return {...p,x:v.x,y:v.y,z:v.z};
 });
 for(const id of cache.keys())if(!seen.has(id))cache.delete(id);
 return result;
}
// Search directions away from the monster, maintaining the requested distance
// whenever an intact ground destination and a collision-free arc exist.
export function chooseKnockback(g,p,m,solid,terrain,limits,pad){
 const l=limits(g),heading=Math.atan2(p.z-m.z,p.x-m.x);
 const clear=(x,y,z)=>{if(x<l.min+.3||x>l.max+.7||z<l.min+.3||z>l.max+.7||y>l.maxPosY-1.7)return false;for(let a=Math.floor(x-.28);a<=Math.floor(x+.28);a++)for(let b=Math.floor(y+.002);b<=Math.floor(y+1.698);b++)for(let c=Math.floor(z-.28);c<=Math.floor(z+.28);c++)if(solid(g,a,b,c))return false;return true};
 for(const r of [50,45,40,35,30,25,20,15,10,5])for(let i=0;i<24;i++){
  const a=heading+(i===0?0:(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12),x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
  if(x<l.min+.5||x>l.max+.5||z<l.min+.5||z>l.max+.5||pad(g,Math.floor(x),Math.floor(z)))continue;
  const xx=Math.floor(x),zz=Math.floor(z);if(!terrain(g,xx,-1,zz)||!clear(x,0,z)||![[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dz])=>terrain(g,xx+dx,-1,zz+dz)))continue;
  for(const arc of [16,24,32,40,8,4]){
   const w={x,y:0,z,fromX:p.x,fromY:p.y,fromZ:p.z,arc};let ok=true;
   // Sample every ~0.18 horizontal block, including takeoff and landing.
   for(let j=1,n=Math.ceil(r/.18);j<=n;j++){const q=knockbackPoint(w,j/n);if(!clear(q.x,q.y,q.z)){ok=false;break}}
   if(ok)return w;
  }
 }
 return null;
}
