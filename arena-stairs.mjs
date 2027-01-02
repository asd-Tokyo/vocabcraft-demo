// Camera-only interpolation for fixed voxel stairs. Never mutates player state.
export function createStairView(){return {y:null,last:null,active:false,descent:null}}
const point=p=>({x:p.x,y:p.y,z:p.z,crouched:!!p.crouched});
const same=(a,b)=>!!a&&Math.abs(a.x-b.x)<1e-6&&Math.abs(a.y-b.y)<1e-6&&Math.abs(a.z-b.z)<1e-6&&a.crouched===!!b.crouched;
const reset=(v,p)=>{v.y=p.y;v.last=point(p);v.active=false;v.descent=null;return v.y};
const moved=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)>1e-5;
const FOOT=.28;
// Supporting cells intersecting the character's physical footprint, not
// merely its centre point. The map predicate identifies genuine stair blocks.
export function supporting(p,floor,solid,stairAt){
 let support=false,stair=false;
 for(let x=Math.floor(p.x-FOOT);x<=Math.floor(p.x+FOOT);x++)
  for(let z=Math.floor(p.z-FOOT);z<=Math.floor(p.z+FOOT);z++){
   const y=Math.round(floor)-1;
   if(solid(x,y,z)){support=true;if(stairAt(x,y,z))stair=true}
  }
 return {support,stair};
}
export function updateStairView(v,before,after,dt,ctx){
 if(!Number.isFinite(after.y))return reset(v,after);
 // Any change from outside the physics step (respawn, warp, sync repair,
 // elevator, etc.) must be immediate, never visually interpolate.
 if(!same(v.last,before)||!ctx.enabled||before.crouched||after.crouched||before.flight||after.flight||
    before.knockback||after.knockback||before.respawning||after.respawning||ctx.jump||ctx.water||
    Math.hypot(after.x-before.x,after.z-before.z)>.7||Math.abs(after.y-before.y)>1.12||dt<=0)
  return reset(v,after);
 const delta=after.y-before.y;
 const previousFloor=Math.round(before.y),nextFloor=Math.round(after.y);
 const prev=()=>supporting(before,previousFloor,ctx.solid,ctx.stairAt);
 const next=(f)=>supporting(after,f,ctx.solid,ctx.stairAt);
 // Ascent is a grounded physical step-up, with a genuine stair at the
 // departure or arrival. This excludes jumps and arbitrary block climbing.
 const ascent=before.grounded&&after.grounded&&moved(before,after)&&delta>.14&&delta<=1.12&&
  Math.abs(after.y-nextFloor)<.035&&(prev().stair||next(nextFloor).stair);
 if(ascent){v.active=true;v.descent=null}
 // Descending stairs currently use normal gravity. Arm only at the instant
 // of departing a grounded step into a supported lower step (one voxel).
 if(before.grounded&&!after.grounded&&moved(before,after)&&delta<=0&&after.vy<0&&
  Math.abs(before.y-previousFloor)<.035){
  const lower=next(previousFloor-1);
  if(lower.support&&(lower.stair||prev().stair)){
   v.active=true;v.descent={floor:previousFloor-1};
  }
 }
 if(v.descent){
  const floor=v.descent.floor;
  // A pit, ledge greater than one voxel, rising velocity or movement away
  // from the lower tread is a regular fall, so immediately stop smoothing.
  if(after.y<floor-.04||after.vy>.001||!next(floor).support||
     after.grounded&&Math.abs(after.y-floor)>.035)return reset(v,after);
  if(after.grounded)v.descent=null;
 }else if(!after.grounded&&!ascent)return reset(v,after);
 if(!v.active)return reset(v,after);
 // Relative exponential smoothing, with at most one voxel of lag.
 // The view reaches 95% of one isolated step after about 0.3 seconds.
 v.y+= (after.y-v.y)*(1-Math.exp(-Math.min(.10,dt)/.10));
 v.y=Math.max(after.y-1.0,Math.min(after.y+1.0,v.y));
 if(!v.descent&&Math.abs(v.y-after.y)<.006)return reset(v,after);
 v.last=point(after);return v.y;
}
