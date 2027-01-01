// 描画だけのカメラ。本人の座標・進行方向・通信には触れない。
export const VIEW_NAMES=['一人称','三人称・背面','三人称・正面'];
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const scale=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>scale(a,1/(Math.hypot(...a)||1));
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export const playerEye=p=>[p.x,p.y+(p.crouched?.76:1.62),p.z];
export const playerDirection=p=>[Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch)];
const basis=(eye,forward,mode,showSelf)=>{const right=norm(cross(forward,[0,1,0]));return{eye,forward,right,up:cross(right,forward),mode,showSelf}};
// 壁の手前でカメラを止める。点ではなく小さな立方体の範囲を調べるため、角や低い天井を貫通しない。
export function cameraClear(p,solid,r=.16){
 for(let x=Math.floor(p[0]-r);x<=Math.floor(p[0]+r);x++)
  for(let y=Math.floor(p[1]-r);y<=Math.floor(p[1]+r);y++)
   for(let z=Math.floor(p[2]-r);z<=Math.floor(p[2]+r);z++)if(solid(x,y,z))return false;
 return true;
}
export function clipCamera(start,end,solid){
 const delta=sub(end,start),length=Math.hypot(...delta),steps=Math.max(1,Math.ceil(length/.07));let last=0;
 if(!cameraClear(start,solid))return{eye:start.slice(),distance:0};
 for(let i=1;i<=steps;i++){const t=i/steps;if(!cameraClear(add(start,scale(delta,t)),solid)){last=Math.max(0,last-.09/Math.max(length,.001));break}last=t}
 return{eye:add(start,scale(delta,last)),distance:length*last};
}
export function cameraPose(p,mode,solid,aspect=1.6){
 const eye=playerEye(p),aim=playerDirection(p),first=basis(eye,aim,mode,false);
 if(!mode)return first;
 const side=[Math.cos(p.yaw),0,Math.sin(p.yaw)],pitch=clamp(p.pitch,-.65,.65),orbit=playerDirection({...p,pitch});
 // 背面：肩越しに歩行方向を見る。正面：カメラを前へ置いて全身を見る。
 const offset=mode===1?add(scale(orbit,-4.25),add(scale(side,1.08),[0,.38,0])):add(scale(orbit,aspect<.65?4.85:3.85),[0,.22,0]);
 const clipped=clipCamera(eye,add(eye,offset),solid);
 // ほぼ密着する場所では安全な一人称へ一時的に退避。モード選択は維持し、開けた場所で自動復帰。
 if(clipped.distance<1.65)return first;
 const target=mode===1?add(eye,add(scale(orbit,1.15),[0,-(p.crouched?.22:.43),0])):add(eye,[0,-(p.crouched?.29:.66),0]);
 return basis(clipped.eye,norm(sub(target,clipped.eye)),mode,true);
}
export function projectPoint(point,cam,w,h){
 const v=sub(point,cam.eye),depth=dot(v,cam.forward);
 if(depth<=.09||!Number.isFinite(depth))return null;
 const f=h/(2*Math.tan(Math.PI/5));
 return{x:w/2+dot(v,cam.right)*f/depth,y:h/2-dot(v,cam.up)*f/depth,depth};
}
export const sameHit=(a,b)=>!!(a&&b&&a.x===b.x&&a.y===b.y&&a.z===b.z);
function selfOccludes(p,from,to){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),local=v=>{const x=v[0]-p.x,z=v[2]-p.z;return[c*x+s*z,v[1]-p.y,-s*x+c*z]};
 const a=local(from),b=local(to),d=sub(b,a),lo=[-.33,.02,-.28],hi=[.33,1.87*(p.crouched?.48:1),.28];let begin=0,end=1;
 // 体の中心が照準を遮る場合、見えない面への操作は許可しない。肩越しの通常照準はそのまま。
 for(let i=0;i<3;i++){
  if(Math.abs(d[i])<1e-9){if(a[i]<lo[i]||a[i]>hi[i])return false}
  else{const t1=(lo[i]-a[i])/d[i],t2=(hi[i]-a[i])/d[i];begin=Math.max(begin,Math.min(t1,t2));end=Math.min(end,Math.max(t1,t2));if(begin>end)return false}
 }
 return begin<.999&&end>0;
}
export function visibleBuildRay(p,mode,cam,raycast,w,h){
 if(mode===2)return null;
 const ray=raycast(playerEye(p),playerDirection(p),7);
 if(!ray)return null;
 if(mode===0||!cam.showSelf)return{ray,screen:projectPoint(ray.point,cam,w,h)};
 if(selfOccludes(p,cam.eye,ray.point))return null;
 const screen=projectPoint(ray.point,cam,w,h);
 if(!screen||screen.x<10||screen.x>w-10||screen.y<10||screen.y>h-10)return null;
 // 画面に見える面も本人の命中ブロックであるときだけ操作する（壁越し操作・別ブロック操作の防止）。
 const delta=sub(ray.point,cam.eye),length=Math.hypot(...delta);
 const visible=raycast(cam.eye,norm(delta),length+.09);
 if(!visible||!sameHit(visible.hit,ray.hit))return null;
 return{ray,screen};
}
// アバターは既存のブロック調。顔は本人の進行方向（ローカル -Z）。しゃがみ姿勢も両描画方式で同じ。
export function selfAvatarBoxes(p,t,walking,body){
 const skin=[.84,.65,.47],leg=[.20,.25,.32],hair=[.26,.18,.13],pose=p.crouched?.48:1;
 const swing=walking?Math.sin(t*10)*.10:0,boxes=[];
 const box=(x,y,z,w,h,d,c)=>boxes.push({x,y:y*pose,z,w,h:h*pose,d,c});
 box(-.22,.05,-.22+swing,.19,.65,.42,leg);box(.03,.05,-.22-swing,.19,.65,.42,leg);
 box(-.25,.67,-.25,.50,.68,.50,body);box(-.42,.68,-.18-swing,.15,.56,.36,body);box(.27,.68,-.18+swing,.15,.56,.36,body);
 box(-.26,1.35,-.26,.52,.50,.52,skin);box(-.27,1.78,-.27,.54,.12,.54,hair);
 box(-.17,1.57,-.279,.115,.108,.025,[.98,.96,.91]);box(.055,1.57,-.279,.115,.108,.025,[.98,.96,.91]);
 box(-.135,1.585,-.29,.055,.086,.025,[.09,.12,.18]);box(.09,1.585,-.29,.055,.086,.025,[.09,.12,.18]);
 box(-.105,1.43,-.278,.21,.04,.025,[.42,.24,.18]);
 return boxes;
}
export function avatarVertex(p,v){const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return[p.x+c*v[0]-s*v[2],p.y+v[1],p.z+s*v[0]+c*v[2]]}
export function avatarNormal(p,v){return sub(avatarVertex(p,v),[p.x,p.y,p.z])}
