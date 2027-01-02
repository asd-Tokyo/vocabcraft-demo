import assert from 'node:assert/strict';
import {createStairView,updateStairView,supporting} from './arena-stairs.mjs';
const f=(y,z,extra={})=>({x:.5,y,z,grounded:true,vy:0,crouched:false,flight:null,knockback:null,respawning:false,...extra});
const solid=(x,y,z)=>y<0||(z>=1&&z<5&&y>=0&&y<z);
const ctx={enabled:true,solid,stairAt:(x,y,z)=>z>=1&&z<5&&y===z-1,jump:false,water:false};
const ease=(v,b,a,c=ctx)=>updateStairView(v,b,a,1/60,c);
const init=(p)=>{const v=createStairView();ease(v,p,p);return v};
let n=0,check=(ok,m)=>{assert(ok,m);n++};
const base=f(0,.65),top=f(1,.85),v=init(base);
const up=ease(v,base,top);check(up>.1&&up<.25&&v.active,'grounded stair step smooths');
check(JSON.stringify(top)===JSON.stringify(f(1,.85)),'physical state unchanged');
let before=top;for(let i=0;i<30;i++)ease(v,before,before);check(!v.active&&v.y===1,'settles exactly');
const from=f(2,1.99),begin=f(1.996,1.65,{grounded:false,vy:-.25}),d=init(from);let a=begin;
ease(d,from,a);check(d.descent?.floor===1&&d.y>a.y,'descent armed on lower supported stair');
for(let i=0;i<30&&a.y>1;i++){before=a;let y=Math.max(1,before.y+before.vy/60-.5*15/3600);a=f(y,1.65,{grounded:y===1,vy:y===1?0:before.vy-.25});ease(d,before,a);}
check(a.y===1&&d.y>1&&d.active,'descent lands with smooth visual tail');
for(let i=0;i<35;i++)ease(d,a,a);check(d.y===1&&!d.active,'descent settles exactly');
for(const [label,after,overrides] of [['jump',f(1.1,1.5,{grounded:false,vy:5}),{jump:true}],['water',top,{water:true}],['teleport',f(20,8.5),{}],['knockback',f(1.2,1.5,{knockback:{}}),{}],['flight',f(1.2,1.5,{flight:{}}),{}],['crouch',f(1,1.5,{crouched:true}),{}],['respawn',f(1,1.5,{respawning:true}),{}],['elevator',f(5,1.5),{enabled:false}]]){
 const w=init(base);ease(w,base,top);const res=ease(w,top,after,{...ctx,...overrides});check(res===after.y&&!w.active,label+' exact reset');
}
const p=init(top),outside=f(3,3.5);ease(p,outside,outside);check(p.y===3&&!p.active,'network change between frames resets');
const ordinary=init(base);ease(ordinary,base,top,{...ctx,stairAt:()=>false});check(ordinary.y===1&&!ordinary.active,'non-stair geometry unchanged');
const pit=init(from),deep=f(1.996,8.5,{grounded:false,vy:-.25});ease(pit,from,deep);check(!pit.active&&pit.y===deep.y,'unmarked ledge does not smooth');
console.log(n+' stair view assertions passed');
