// 秋葉原HDの既存ブロック表面だけを装飾する。物理判定・地形・ネットワークには触れない。
// 1枚のアトラスに素材と看板を詰め、WebGLのテクスチャ切替を増やさない。
export const TILE=64, COLS=16, SIZE=TILE*COLS, HEIGHT=SIZE*2, PAD=2, INNER=TILE-PAD*2;
const materialTile={
 wall:1,concrete:1,silver:2,steel:2,dark:7,black:7,glass:5,glassLight:6,
 white:14,cream:12,navy:7,blue:2,mint:2,green:2,red:2,orange:2,yellow:2,purple:2,pink:2,
 wood:8,tan:8,tile:4,floor:4,stair:13,stone:15,screen:11,book1:9,book2:9,book3:9,book4:9,
 track:7,rail:2,lit:14,blueGreen:2,glassBlue:5,trimBlue:2,bridge:1,trainBody:2,trainWindow:31,trainRoof:2,trainGreen:2,trainYellow:2,amber:2,burgundy:2,ochre:8,lilac:2
};
// テーマ色は店舗の帯や展示台。実写素材を元の色で着色して識別を保つ。
const tintMaterials=new Set(['blue','navy','mint','green','red','orange','yellow','purple','pink','blueGreen','trimBlue','trainGreen','trainYellow','amber','burgundy','lilac']);
const names={
 'parts-a':'PC PARTS','retro-a':'RETRO PC','camera-a':'USED CAMERA','audio-a':'Hi-Fi SOUND',
 'belle':'TECH PLAZA','arcade-a':'GAME STATION','junk-a':'JUNK PARTS','retro-b':'8bit REPAIR',
 'electric-b':'ELECTRONICS','bic-like':'ELECTRIC DEPT.','parts-b':'電子部品 TOOLS','pc-a':'COMPUTER SHOP',
 'world-a':'GADGET WORLD','soba':'そば / SOBA','radio':'RADIO BUILDING','burger':'BURGER SHOP',
 'conv':'CONVENIENCE','karaoke':'AKIBA CAFE','repair':'DIGITAL REPAIR','book-old':'BOOKS / 古書',
 'hotel-east':'CITY HOTEL','mcd':'BURGER & FRIES','remm':'REMM STYLE HOTEL','udx':'AKIBA UDX',
 'daibiru':'DAI BUILDING','fsi':'IT PLAZA','akiba-mall':'AKIBA ELECTRONICS',
 'robot-cafe':'ROBOT CAFE','curry-west':'CURRY HOUSE','curry-east':'CURRY HOUSE EAST',
 'atre-west':'STATION MALL WEST','atre-east':'STATION MALL EAST'
};
const hues={'robot-cafe':'#126b7e','curry-west':'#dca917','curry-east':'#dca917','mcd':'#b92c25','burger':'#aa4b24','soba':'#203d57','akiba-mall':'#20507a','remm':'#465e78','radio':'#987d1e','udx':'#426f8a','fsi':'#1d334d','arcade-a':'#a2367e','atre-west':'#327753','atre-east':'#327753'};
const signIds=Object.keys(names), SIGN_START=32, SIGN_WIDTH=5;
// 駅精細版だけで使用する独自の駅・店舗案内板。旧350版の看板はそのまま。
const stationSignNames={
 'atre-west':'ATRE AKIHABARA 1','atre-east':'ATRE AKIHABARA 2','remm':'AKIBA TOLIM / HOTEL',
 'bose':'AUDIO DIRECT 2F','station':'AKIHABARA STATION','akiba-tolim':'AKIBA TOLIM',
 'audio-tolim':'AUDIO DIRECT 2F','bose-tolim':'AUDIO DIRECT 2F'
};
const stationSignIds=Object.keys(stationSignNames), STATION_SIGN_START=272;
const gateSignNames=['電気街改札 / ELECTRIC TOWN','中央改札 / CENTRAL','昭和通り改札 / SHOWA-DORI','アトレ1改札 / ATRE 1'];
const GATE_SIGN_START=312;

export const tileBounds=id=>{const x=(id%COLS)*TILE+PAD,y=Math.floor(id/COLS)*TILE+PAD;return {x,y,w:INNER,h:INNER,u0:(x+.5)/SIZE,v0:(y+.5)/HEIGHT,u1:(x+INNER-.5)/SIZE,v1:(y+INNER-.5)/HEIGHT}};
export function faceUV(id){const t=tileBounds(id);return [[t.u1,t.v1],[t.u1,t.v0],[t.u0,t.v0],[t.u0,t.v1]]}
export function createTextureAtlas(doc=document){
 const atlas=doc.createElement('canvas');atlas.width=SIZE;atlas.height=HEIGHT;const ctx=atlas.getContext('2d');
 const tile=doc.createElement('canvas');tile.width=tile.height=INNER;const t=tile.getContext('2d');
 function pack(id,source,sx=0,sy=0,sw=INNER,sh=INNER){
  const b=tileBounds(id);ctx.drawImage(source,sx,sy,sw,sh,b.x,b.y,INNER,INNER);
  // 境界の色を複製し、ミップマップ利用時の隣接素材の色にじみを抑える。
  ctx.drawImage(atlas,b.x,b.y,1,INNER,b.x-PAD,b.y,PAD,INNER);
  ctx.drawImage(atlas,b.x+INNER-1,b.y,1,INNER,b.x+INNER,b.y,PAD,INNER);
  ctx.drawImage(atlas,b.x-PAD,b.y,TILE,1,b.x-PAD,b.y-PAD,TILE,PAD);
  ctx.drawImage(atlas,b.x-PAD,b.y+INNER-1,TILE,1,b.x-PAD,b.y+INNER,TILE,PAD);
 }
 // 写真の取得に失敗しても起動可能な、元の描画と近い独自素材。
 const colors=['#fff','#b6bfc0','#c7cccf','#3b4147','#cac5b8','#457caa','#83b1c7','#32373b','#9a7044','#997b5b','#59616a','#515e65','#ded3bc','#81868a','#e1e0d9','#85878a','#9b9b95'];
 for(let id=0;id<colors.length;id++){
  t.fillStyle=colors[id];t.fillRect(0,0,INNER,INNER);
  if(id>0){let seed=id*331;for(let i=0;i<850;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let x=seed%INNER;seed=(Math.imul(seed,1664525)+1013904223)>>>0;let y=seed%INNER;t.fillStyle=i%2?'rgba(0,0,0,.06)':'rgba(255,255,255,.09)';t.fillRect(x,y,1,1)}}
  if(id===5||id===6){const g=t.createLinearGradient(0,0,INNER,INNER);g.addColorStop(0,'rgba(224,244,255,.65)');g.addColorStop(.35,'rgba(180,214,235,.2)');g.addColorStop(.36,'rgba(30,47,63,.2)');g.addColorStop(1,'rgba(9,20,34,.55)');t.fillStyle=g;t.fillRect(3,3,INNER-6,INNER-6);t.strokeStyle='#343c42';t.lineWidth=3;t.strokeRect(1.5,1.5,INNER-3,INNER-3)}
  if(id===7||id===13){t.fillStyle='#282c30';for(let y=3;y<INNER;y+=7)t.fillRect(0,y,INNER,1)}
  if(id===4||id===15||id===16){t.strokeStyle='rgba(42,42,42,.28)';t.strokeRect(.5,.5,INNER-1,INNER-1);t.strokeRect(30.5,.5,29,59);t.strokeRect(.5,30.5,59,29)}
  pack(id,tile)
 }
 const sign=doc.createElement('canvas');sign.width=INNER*SIGN_WIDTH;sign.height=INNER;const s=sign.getContext('2d');
 for(let i=0;i<signIds.length;i++){
  const id=signIds[i],base=hues[id]||['#284f79','#5c516d','#415b61','#794f38'][i%4],grad=s.createLinearGradient(0,0,0,INNER);
  grad.addColorStop(0,'#e8e7e0');grad.addColorStop(.055,base);grad.addColorStop(.85,base);grad.addColorStop(1,'#242d35');s.fillStyle=grad;s.fillRect(0,0,sign.width,INNER);
  s.fillStyle='rgba(255,255,255,.22)';s.fillRect(4,5,sign.width-8,2);s.fillStyle='rgba(0,0,0,.22)';s.fillRect(4,INNER-6,sign.width-8,2);
  s.fillStyle=id.startsWith('curry')?'#191d1c':'#fff9ed';s.textAlign='center';s.textBaseline='middle';s.font='bold 27px sans-serif';
  s.fillText(names[id],sign.width/2,INNER/2-2,sign.width-14);
  for(let j=0;j<SIGN_WIDTH;j++)pack(SIGN_START+i*SIGN_WIDTH+j,sign,j*INNER,0,INNER,INNER)
 }
 // 新マップの店舗用看板。大きい写真はアトラス後半の空きスロットへ。
 for(let i=0;i<stationSignIds.length;i++){
  const id=stationSignIds[i],base=id==='station'?'#285b74':/bose|audio/.test(id)?'#28333d':'#305c53';
  s.fillStyle=base;s.fillRect(0,0,sign.width,INNER);s.fillStyle='#e7e9e8';s.fillRect(0,0,sign.width,4);s.fillRect(0,INNER-4,sign.width,4);
  s.fillStyle='#fff';s.textAlign='center';s.textBaseline='middle';s.font='bold 24px sans-serif';s.fillText(stationSignNames[id],sign.width/2,INNER/2,sign.width-14);
  for(let j=0;j<SIGN_WIDTH;j++)pack(STATION_SIGN_START+i*SIGN_WIDTH+j,sign,j*INNER,0,INNER,INNER)
 }
 for(let i=0;i<gateSignNames.length;i++){s.fillStyle='#1b563b';s.fillRect(0,0,sign.width,INNER);s.fillStyle='#a3cbab';s.fillRect(0,0,sign.width,3);s.fillRect(0,INNER-3,sign.width,3);s.fillStyle='#fff';s.textAlign='center';s.textBaseline='middle';s.font='bold 20px sans-serif';s.fillText(gateSignNames[i],sign.width/2,INNER/2,sign.width-12);for(let j=0;j<SIGN_WIDTH;j++)pack(GATE_SIGN_START+i*SIGN_WIDTH+j,sign,j*INNER,0,INNER,INNER)}
 let loadedCount=0,stationRequested=false;
 // 素材シートは同じ公開フォルダに置き、外部サイト・外部APIへの通信を不要にする。
 function loadImage(url,onUpdate,start=1){
  const img=new Image();img.onload=()=>{for(let i=0;i<16;i++){const w=img.width/4,h=img.height/4;pack(start===17&&i===15?192:start+i,img,i%4*w+2,Math.floor(i/4)*h+2,w-4,h-4)}loadedCount++;onUpdate?.()};img.onerror=()=>onUpdate?.();img.src=url;
 }
 // 2枚目が未取得の場合も黒い面を描画せず、既存素材を複製しておく。
 for(let i=17;i<=31;i++){const b=tileBounds(i===26?16:i>=25?2:6);pack(i,atlas,b.x,b.y,b.w,b.h)}
 {const b=tileBounds(13);pack(192,atlas,b.x,b.y,b.w,b.h)}
 // 3枚目は1枚の写真パネルを2×2ブロックにまたがせる。窓の同一画像反復を減らす。
 for(let i=193;i<=240;i++){const b=tileBounds(i%2?5:6);pack(i,atlas,b.x,b.y,b.w,b.h)}
 const floorWords=['MOBILE','PC PARTS','CAMERA','AUDIO','HOME','GAMES','BOOKS','FOOD','TERRACE'];
 for(let f=1;f<=9;f++){t.fillStyle='#163a52';t.fillRect(0,0,INNER,INNER);t.fillStyle='#9fd8e7';t.fillRect(0,0,INNER,4);t.fillStyle='#fff';t.textAlign='center';t.textBaseline='middle';t.font='bold 27px sans-serif';t.fillText(f+'F',INNER/2,INNER*.37);t.font='bold 10px sans-serif';t.fillText(floorWords[f-1],INNER/2,INNER*.79,INNER-4);pack(240+f,tile)}
 for(let i=250;i<=253;i++){const b=tileBounds(i===252?29:10);pack(i,atlas,b.x,b.y,b.w,b.h)}
 function loadFacades(url,onUpdate){
  const img=new Image();img.onload=()=>{
   const w=img.width/4,h=img.height/4;
   for(let n=0;n<12;n++)for(let q=0;q<4;q++){const x=n%4*w+(q%2)*w/2,y=Math.floor(n/4)*h+Math.floor(q/2)*h/2;pack(193+n*4+q,img,x+1,y+1,w/2-2,h/2-2)}
   for(let i=0;i<4;i++)pack(250+i,img,i*w+2,h*3+2,w-4,h-4);
   loadedCount++;onUpdate?.()
  };img.onerror=()=>onUpdate?.();img.src=url;
 }
 // 新写真が取得できないときも既存の素材でゲームを続けられる。
 const stationFallback=[4,2,2,11,5,14,13,192,12,9,10,24,11,7,16,5];
 for(let i=0;i<16;i++){const b=tileBounds(stationFallback[i]);pack(256+i,atlas,b.x,b.y,b.w,b.h)}
 function loadStation(url,onUpdate){if(stationRequested)return;stationRequested=true;loadImage(url,onUpdate,256)}
 return {canvas:atlas,loadImage,loadFacades,loadStation,get loaded(){return loadedCount>=3},get loadedCount(){return loadedCount}}
}
// どの面に看板を貼るかは既存入口の方向と建物の座標から決める。
// 看板は壁に描くため、当たり判定や入口の空間を侵食しない。
export function textureDescriptors(def){
 const signs=new Map();signs.station=def.id==='akibaStation';signs.gates=signs.station?(def.stationGates||[]):[];for(const e of def.entries||[]){const a=def.landmarks.find(a=>a.id===e.id),idx=signIds.indexOf(e.id),stationIdx=signs.station?stationSignIds.indexOf(e.id):-1;if(!a||(idx<0&&stationIdx<0))continue;
  const normal=e.x<a.xmin?[-1,0,0]:e.x>a.xmax?[1,0,0]:e.z<a.zmin?[0,0,-1]:[0,0,1];
  signs.set(e.id,{e,normal,idx,signStart:stationIdx>=0?STATION_SIGN_START+stationIdx*SIGN_WIDTH:SIGN_START+idx*SIGN_WIDTH});
 }
 return signs;
}
export function surfaceTile(b,n,signs){
 const sign=signs.get(b.area);
 if(sign&&b.y%5===3&&n.every((v,i)=>v===sign.normal[i])){
  const {e,signStart}=sign,wall=n[0]?b.x===e.x||b.x===e.x-n[0]:b.z===e.z||b.z===e.z-n[2],along=n[0]?-(b.z-e.z)*n[0]:(b.x-e.x)*n[2];
  if(wall&&b.area==='akiba-mall'&&b.y>=8&&Math.abs(along)===3)return {id:240+Math.floor(b.y/5)+1,tint:false};
  if(wall&&Math.abs(along)<=2&&(b.y===3||(['akiba-mall','udx','fsi','remm','daibiru'].includes(b.area)&&b.y%10===3)))return {id:signStart+along+2,tint:false};
  if(wall&&b.y===3&&Math.abs(along)===3)return {id:/curry|mcd|burger|soba/.test(b.area)?252:/arcade|radio/.test(b.area)?251:250,tint:false};
 }
 // 日本の駅コンコースやアトレ内装は素材をローカルに分ける。
 if(signs.station){
  const m=b.material,a=b.area||'';
  if(['gate','ticketGate','ticketgate','turnstile'].includes(m))return {id:n[1]===0?(n[0]===0?257:258):258,tint:false};
  if(['ticket','ticketMachine','vending'].includes(m))return {id:n[1]===0?259:258,tint:false};
  if(m==='stationSign'&&n[0]!==0){const g=signs.gates.findIndex(o=>o.x===b.x&&o.y+3===b.y);if(g>=0&&g<gateSignNames.length){const lanes=signs.gates[g].lanes,cz=Math.round((lanes[0].z+lanes.at(-1).z)/2),along=-(b.z-cz)*n[0];if(Math.abs(along)<=2)return {id:GATE_SIGN_START+g*SIGN_WIDTH+along+2,tint:false}}}
  if(['stationSign','signBoard','signboard'].includes(m))return {id:2,tint:true};
  if(m==='audioGlass')return {id:n[1]===0?268:2,tint:false};
  if(['audio','audioDisplay','speaker','headphones'].includes(m)||/bose|audio-tolim/.test(a)&&['screen','black','dark'].includes(m))return {id:269,tint:false};
  if(/station|railway|concourse|transfer|plaza/.test(a)){
   if(['tile','floor','stationTile','plazaTile'].includes(m)&&n[1]===1)return {id:a.includes('plaza')?270:256,tint:false};
   if(['glass','glassLight','glassBlue'].includes(m)&&n[1]===0)return {id:271,tint:false};
   if(['stair','escalator'].includes(m)&&n[1]===1)return {id:262,tint:false};
   if(['yellow','tactile'].includes(m)&&n[1]===1)return {id:263,tint:false};
   if(['white','lit','ceiling'].includes(m)&&n[1]!==0)return {id:261,tint:false};
  }
  if(/atre/.test(a)&&n[1]===0){
   if(['book1','book2','book3','book4','book','books'].includes(m))return {id:265,tint:false};
   if(['sweets','food','cream'].includes(m))return {id:264,tint:false};
   if(['hobby','toy','pink','purple'].includes(m))return {id:266,tint:false};
   if(['grocery','snack','mint'].includes(m))return {id:267,tint:false};
  }
 }
 if(n[1]===0&&sign&&['glass','glassLight'].includes(b.material)&&[b.x,b.y,b.z].every(Number.isFinite)){
  const floor=Math.floor(b.y/5),row=((b.y%5+5)%5),along=n[0]?-b.z*n[0]:b.x*n[2];
  // 店内の陳列・素材や窓の意匠を用途別に変える。二つのブロック幅で一枚の窓写真を貼る。
  const kind=b.area==='akiba-mall'?(floor===6?7:floor===7?2:1):b.area==='robot-cafe'?4:/curry|soba/.test(b.area)?3:/mcd|burger|karaoke/.test(b.area)?2:/book/.test(b.area)?7:/hotel|remm/.test(b.area)?5:/arcade|radio/.test(b.area)?6:b.area==='conv'?10:/fsi|daibiru/.test(b.area)?11:/udx/.test(b.area)?8:0;
  const panel=floor>=3&&['udx','fsi','daibiru','remm'].includes(b.area)?(b.area==='udx'?8:11):kind;
  const col=((along%2)+2)%2,vertical=row===1?1:row===2?0:((b.y%2)+2)%2;
  return {id:193+panel*4+vertical*2+col,tint:false};
 }
 if(n[1]===0&&b.material==='glassLight'){
  const id=b.area==='robot-cafe'?22:/curry|soba/.test(b.area)?18:/mcd|burger|karaoke/.test(b.area)?17:/book/.test(b.area)?19:/hotel|remm/.test(b.area)?20:/arcade|radio/.test(b.area)?21:/udx|fsi|daibiru/.test(b.area)?23:b.area==='conv'?24:6;
  return {id,tint:false};
 }
 if(b.material==='trainWindow'&&n[1]===0&&b.area.startsWith('train-'))return {id:b.area==='train-yamanote'?27:28,tint:false};
 if(b.material==='glass'&&b.y>=10&&/udx|fsi|daibiru|remm/.test(b.area)&&n[1]===0)return {id:31,tint:false};
 if(b.material==='yellow'&&['railway','station'].includes(b.area)&&n[1]===1)return {id:192,tint:false};
 if(n[1]!==0&&['glass','glassLight','screen'].includes(b.material))return {id:2,tint:true};
 if(b.material==='steel'&&b.y<0)return null;
 if(b.material==='tan'&&n[1]===1)return {id:4,tint:true};
 if(b.material==='cream'&&n[1]===0)return {id:/cafe|curry|burger|soba|mcd|hotel|remm/.test(b.area)?30:10,tint:false};
 const id=materialTile[b.material];return id?{id,tint:tintMaterials.has(b.material)}:null
}

export function groundTexture(c,city=false,stationGround=null){if(stationGround==='plaza')return {id:270,tint:false};if(stationGround==='concourse')return {id:c&&c[0]>.85&&c[1]>.6&&c[2]<.4?263:256,tint:false};if(!c)return city?{id:25,tint:false}:null;const [r,g,b]=c;if(Math.abs(r-.22)<.012&&Math.abs(g-.25)<.012&&Math.abs(b-.29)<.012)return {id:3,tint:false};if(Math.abs(r-.65)<.012&&Math.abs(g-.68)<.012&&Math.abs(b-.7)<.012)return {id:25,tint:false};if(Math.abs(r-.66)<.012&&Math.abs(g-.7)<.012&&Math.abs(b-.73)<.012)return {id:25,tint:false};if(Math.abs(r-.84)<.012&&Math.abs(g-.84)<.012&&Math.abs(b-.80)<.012)return {id:4,tint:false};if(Math.abs(r-.75)<.012&&Math.abs(g-.77)<.012&&Math.abs(b-.79)<.012)return {id:16,tint:false};if(g>r+.12&&g>b+.12)return {id:city?25:26,tint:false};return null}

// 都市内の店先に連続した歩道の見た目を与える。同じ位置・高さの地面に貼るだけ。
export function cityPaving(def){const a=new Uint8Array(350*350);for(const e of def.entries){const b=def.landmarks.find(q=>q.id===e.id);if(!b)continue;for(let x=Math.max(-175,b.xmin-10);x<=Math.min(174,b.xmax+10);x++)for(let z=Math.max(-175,b.zmin-10);z<=Math.min(174,b.zmax+10);z++)if(x<b.xmin||x>b.xmax||z<b.zmin||z>b.zmax)a[(z+175)*350+x+175]=1}return a}
