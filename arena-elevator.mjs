// 中央エレベーターは既存の十字通路を発着点にする。衝突マップを変更しない。
export const LIFT=Object.freeze({x:103.5,z:43.5,first:1,last:9,floorHeight:5,radius:1.5,verticalTolerance:.24,cooldownMs:1800});
export const liftY=floor=>(floor-1)*LIFT.floorHeight;
const validFloor=f=>Number.isInteger(f)&&f>=LIFT.first&&f<=LIFT.last;
export function liftFloor(g,p){
 if(g?.worldVersion!==2||!['akibaHD','akibaStation'].includes(g.mapId)||!p||![p.x,p.y,p.z].every(Number.isFinite))return null;
 const f=Math.round(p.y/LIFT.floorHeight)+1;
 return validFloor(f)&&Math.abs(p.y-liftY(f))<=LIFT.verticalTolerance&&Math.hypot(p.x-LIFT.x,p.z-LIFT.z)<=LIFT.radius?f:null;
}
// 立ち姿勢の足元と頭上を全て検査する。穴や改築で塞がれた到着地点を避ける。
function safeStanding(g,x,y,z,solid){
 for(let xx=Math.floor(x-.28);xx<=Math.floor(x+.28);xx++)for(let zz=Math.floor(z-.28);zz<=Math.floor(z+.28);zz++)
  if(!solid(g,xx,y-1,zz)||solid(g,xx,y,zz)||solid(g,xx,y+1,zz))return false;
 return true;
}
function occupied(g,uid,x,y,z,positions,now){
 return Object.entries(positions||{}).some(([id,p])=>id!==uid&&g.players[id]&&p?.mapId===g.mapId&&[p.x,p.y,p.z,p.at].every(Number.isFinite)&&Math.abs(now-p.at)<=5000&&Math.abs(p.y-y)<1.7&&Math.hypot(p.x-x,p.z-z)<.8);
}
// applyActionの通常のアクセス・位置・クイズ状態の検証後、ホストが固定行先を決める。
export function elevatorAction(g,uid,req,rp,observed,now,positions,solid){
 const p=g?.players?.[uid],match=/^lift:([1-9]):([1-9])$/.exec(req?.id||'');
 if(!p||!match||g.status!=='playing'||g.worldVersion!==2||!['akibaHD','akibaStation'].includes(g.mapId))return 'このエレベーターは利用できません';
 const from=Number(match[1]),to=Number(match[2]);
 if(from===to)return '現在の階です';
 if(liftFloor(g,rp)!==from||liftFloor(g,observed)!==from)return '中央エレベーターの前に立ってください';
 if((p.liftAt??-Infinity)+LIFT.cooldownMs>now)return 'エレベーターをお待ちください';
 if(!safeStanding(g,rp.x,liftY(from),rp.z,solid)||!safeStanding(g,observed.x,liftY(from),observed.z,solid))return '足元が安全な場所から利用してください';
 const y=liftY(to);
 for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
  const x=LIFT.x+dx,z=LIFT.z+dz;
  if(!safeStanding(g,x,y,z,solid)||occupied(g,uid,x,y,z,positions,now))continue;
  p.warp={seq:req.seq,x,y,z};delete p.launch;p.liftAt=now;
  return 'エレベーター：'+from+'F → '+to+'F';
 }
 return '到着階の床や通路が塞がっています';
}
