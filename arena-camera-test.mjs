import assert from 'node:assert/strict';
import {cameraPose,playerDirection,playerEye,cameraClear,clipCamera,projectPoint,visibleBuildRay,selfAvatarBoxes,avatarVertex,avatarNormal,sameHit} from './arena-camera.mjs';
let n=0;const check=(cond,msg)=>{assert.ok(cond,msg);n++};
const ground=(x,y,z)=>y<0;
const norm=v=>{let d=Math.hypot(...v);return v.map(x=>x/d)};
const p={x:.5,y:0,z:.5,yaw:0,pitch:-.20,crouched:false};
const before=JSON.stringify(p),base=cameraPose(p,0,ground);
check(JSON.stringify(base.eye)===JSON.stringify(playerEye(p)),'default camera at original player eye');
check(JSON.stringify(base.forward)===JSON.stringify(playerDirection(p)),'default yaw/pitch direction unchanged');
check(!base.showSelf,'no self model in first person');
for(let yaw=0;yaw<2*Math.PI;yaw+=.19){
 const a={...p,yaw};for(let mode=1;mode<=2;mode++){
  const c=cameraPose(a,mode,ground),vec=playerDirection({...a,pitch:0}),delta=c.eye.map((v,i)=>v-playerEye(a)[i]),forward=vec.reduce((s,v,i)=>s+v*delta[i],0);
  check(c.showSelf&&(mode===1?forward<0:forward>0),'rear/front camera side');
  check(cameraClear(c.eye,ground),'camera clear on open ground');
  const head=projectPoint([a.x,a.y+1.65,a.z],c,800,600),foot=projectPoint([a.x,a.y,a.z],c,800,600);
  check(head&&foot&&head.y>=0&&foot.y<=600&&head.y<foot.y,'entire avatar in frame');
  check(Math.abs(c.forward.reduce((s,v,i)=>s+v*c.right[i],0))<1e-9,'orthogonal camera basis');
 }
}
check(JSON.stringify(p)===before,'camera does not change position, heading or game state');
const wall=(x,y,z)=>ground(x,y,z)||z===2;
const obstructed=cameraPose(p,1,wall);
check(!obstructed.showSelf&&JSON.stringify(obstructed.eye)===JSON.stringify(playerEye(p)),'thin wall close behind: temporary first-person');
const farWall=(x,y,z)=>ground(x,y,z)||z===3;
const shortened=cameraPose(p,1,farWall);
check(shortened.showSelf&&shortened.eye[2]<2.84&&cameraClear(shortened.eye,farWall),'wall further behind: camera retracts before wall');
check(cameraPose({...p,z:-4},1,farWall).showSelf,'reopens automatically when moved');
const tunnel=(x,y,z)=>x!==0||y!==-2||z!==0;
const crouch={...p,y:-2,crouched:true,pitch:0};
check(!cameraPose(crouch,1,tunnel).showSelf,'single-cell underground crouch fallback');
const frontWall=(x,y,z)=>ground(x,y,z)||z===-1;
check(!cameraPose(p,2,frontWall).showSelf,'front obstruction fallback');
for(const y of [0,1.9,6,15,-4])for(const pitch of [-1.48,-.65,0,.65,1.48]){
 const a={...p,y,pitch};for(let mode of [0,1,2]){const c=cameraPose(a,mode,()=>false);check([...c.eye,...c.forward,...c.right,...c.up].every(Number.isFinite),'finite camera during jumps/steep flight/knockback');}
}
const clip=clipCamera([.5,.5,.5],[4.5,.5,.5],(x,y,z)=>x===2);
check(clip.eye[0]<1.84&&clip.distance<1.4,'no crossing obstacle');
check(cameraClear(clip.eye,(x,y,z)=>x===2),'clipped pose itself clear');
const cast=(solid)=>(origin,d,max=7)=>{let prev=null,last=null;for(let t=0;t<=max;t+=.045){const point=origin.map((v,i)=>v+d[i]*t),[x,y,z]=point.map(Math.floor),k=[x,y,z].join(',');if(k===last)continue;last=k;const hit={x,y,z};if(solid(x,y,z))return{hit,place:prev,point};prev=hit}return null;};
const a={...p,pitch:-.4},rays=cast(ground);
const first=visibleBuildRay(a,0,cameraPose(a,0,ground),rays,800,600);
const rear=visibleBuildRay(a,1,cameraPose(a,1,ground),rays,800,600);
check(first&&rear&&sameHit(first.ray.hit,rear.ray.hit)&&sameHit(first.ray.place,rear.ray.place),'first and rear same player-origin hit/place');
check(Math.abs(first.screen.x-400)<1e-6&&Math.abs(first.screen.y-300)<1e-6,'first-person crosshair centered');
check(rear.screen.x!==400&&rear.screen.y!==300,'rear reticle projected at the actual hit');
check(visibleBuildRay(a,2,cameraPose(a,2,ground),rays,800,600)===null,'front mode cannot request building');
const hiddenRay=(origin,d,max)=>origin[2]>.6?{hit:{x:22,y:0,z:0},point:[0,0,0]}:rays(origin,d,max);
check(visibleBuildRay(a,1,cameraPose(a,1,ground),hiddenRay,800,600)===null,'camera-occluded or different player hit denied');
const noRange=(origin,d,max)=>{assert.ok(max===7);return null};
check(visibleBuildRay(a,1,cameraPose(a,1,ground),noRange,800,600)===null,'behind camera cannot extend player range');
const stand=selfAvatarBoxes(p,1,true,[.18,.47,.84]),squat=selfAvatarBoxes({...p,crouched:true},1,true,[.18,.47,.84]);
check(stand.length===12&&squat.length===12,'avatar incl face, both postures');
check(Math.max(...squat.map(b=>b.y+b.h))<1,'crouch avatar fits one block');
check(Math.max(...stand.map(b=>b.y+b.h))>1.8,'standing visual height');
check(JSON.stringify(avatarVertex({...p,yaw:0},[0,0,-1]))===JSON.stringify([.5,0,-.5]),'front faces -Z by default');
const rotated=avatarNormal({...p,yaw:Math.PI/2},[0,0,-1]);
check(rotated[0]>.999&&Math.abs(rotated[2])<1e-9,'face follows player yaw');
console.log(n+' camera geometry/collision/reticle/avatar assertions passed');
