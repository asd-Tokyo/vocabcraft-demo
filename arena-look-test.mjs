import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
for(const path of (process.argv.length>2?process.argv.slice(2):["."])){
 const s=fs.readFileSync(path+'/arena.html','utf8'),body=s.slice(s.indexOf('function stepLookEdge('),s.indexOf('function syncLookUI()'));
 let state={lookWanted:true,lookPointer:null,mouseDrag:null,keys:new Set()},cv={getBoundingClientRect:()=>({width:1120,left:0,right:1120,top:0,bottom:720})},touch=false,can=true,overlay=false,locked=false,yaw=0,pitch=0,now=0,count=0;
 const document={elementFromPoint:()=>overlay?{}:cv};
 const ctx=vm.createContext({state,cv,document,performance:{now:()=>now},touchMode:()=>touch,lookCanTurn:()=>can,lookLocked:()=>locked,endDrag:()=>{state.mouseDrag=null},clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),mouse:(x,y)=>{yaw+=x*.0025;pitch-=y*.0025},Math});
 vm.runInContext(body,ctx);const step=(n=1,dt=.05)=>{for(let i=0;i<n;i++){now+=dt*1000;ctx.dt=dt;vm.runInContext('stepLookEdge(dt)',ctx)}};
 const point=(x,y=390)=>{ctx.e={clientX:x,clientY:y,pointerId:1};now+=16;vm.runInContext('hoverLook(e)',ctx)};
 function check(v,msg){assert(v,msg);count++}
 for(const dir of [1,-1]){
  state.lookPointer=null;yaw=0;point(560);point(dir===1?1119:0);let start=yaw;step(2);check(yaw===start,'dwell');step(56);check(dir*(yaw-start)>2*Math.PI,'360 at extreme edge');
  let edge=yaw;for(const x of dir===1?[1080,960,830,700,560]:[40,160,290,420,560]){point(x);step(6)}check(Math.abs(yaw-edge)<1e-8,'return to centre does not undo the rotation');step(20);check(yaw===edge,'centre stationary');
  point(560+dir*90);check(dir*(yaw-edge)>.2,'additional same direction from centre');let after=yaw;point(560);check(dir*(yaw-after)<-.2,'normal reverse from centre');
 }
 // Actual UI controls, explicit release and modal state must inhibit rotation.
 for(const mode of ['hud','escape','touch','lock','modal']){
   state.lookPointer={x:1119,y:390};overlay=mode==='hud';state.lookWanted=mode!=='escape';touch=mode==='touch';locked=mode==='lock';can=mode!=='modal';let before=yaw;step(50);check(yaw===before,mode+' must stop');
 }
 overlay=false;state.lookWanted=true;touch=false;locked=false;can=true;state.lookPointer=null;
 for(const [key,dir] of [['KeyK',1],['KeyJ',-1]]){state.keys.add(key);let before=yaw;step(25,.12);check(dir*(yaw-before)>2*Math.PI,key+' >360');state.keys.delete(key);before=yaw;step(10);check(yaw===before,key+' release stops')}
 state.lookPointer={x:1119,y:390};state.mouseDrag={moved:false};let before=yaw;step(5);check(state.mouseDrag.moved&&yaw>before,'no accidental placement');
 console.log('PASS',count,'assertions',path);
}
