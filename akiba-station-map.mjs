// 秋葉原・駅構内拡張 (350×350)。旧HDを保存したまま新しいマップIDで別選択。
// JR公式構内図（1F改札、2F山手/京浜東北、M3乗換、3F総武線）:
// https://www.jreast.co.jp/estation/stations/41.html
// アトレ1→2公式経路: https://www.atre.co.jp/akihabara/news/6209/
// フロアガイド: https://www.atre.co.jp/akihabara/floorguide/27/113/ と /28/117/ ほか
// アキバトリム旧BOSE 2F: https://akiba.keizai.biz/headline/2996/
// レム公式案内: https://www.hankyu-hotel.com/hotel/remm/akihabara/access
// 位置関係・用途を参照し、実施設内部の複製ではなく架空の歩行可能な空間として設計。
// 改札はゲーム内の景観物で切符不要。ホテル受付2Fはゲーム用階数（実際は6F）。
// 街路・駅の位置関係は旧版が参照した公式案内図に基づく。地上座標の縮尺だけを共通化し、
// 商業施設の壁厚・売場・階段・什器はこの解像度用に作り直す。
// 旧ガンダムカフェの位置: https://www.bandainamco.co.jp/files/E382ACE383B3E38380E383A0E382ABE38395E382A720100414.pdf
// 現在の魂ストア: https://tamashiiweb.com/store/tokyo/news/detail/20220623_01.html
// ゴーゴーカレー: https://shop.gogocurry.com/stores/58 ・ https://shop.gogocurry.com/stores/23
// 時代の異なる店舗を並べる「懐かしい秋葉原」の架空の空間。ロゴや実店舗内装は複製しない。
import {AKIBA_MAP as old} from './akiba-map.mjs';
const SIZE=350,MIN=-175,MAX=174,F=SIZE/160;
export const HD_EDGE=x=>Math.floor(x*F);
export const HD_CENTER=x=>(HD_EDGE(Math.floor(x))+HD_EDGE(Math.floor(x)+1))/2;
export const HD_INVERSE=x=>Math.ceil((x+1)/F)-1;
const BOUNDS=Object.freeze({min:MIN,max:MAX,maxY:48,maxPosY:50});
const META={id:'akibaStation',label:'秋葉原・駅構内拡張（350×350）',min:MIN,max:MAX,bounds:BOUNDS};
const PALETTE={
 wall:[.74,.76,.78],silver:[.83,.85,.87],concrete:[.60,.64,.69],dark:[.14,.18,.23],
 glass:[.33,.55,.70],glassLight:[.57,.77,.86],white:[.95,.95,.93],cream:[.91,.84,.67],
 navy:[.09,.23,.42],blue:[.16,.52,.75],mint:[.36,.78,.63],green:[.21,.59,.36],
 red:[.82,.17,.18],orange:[.90,.46,.15],yellow:[.96,.73,.12],purple:[.59,.45,.78],
 pink:[.87,.45,.65],wood:[.63,.42,.25],tan:[.80,.69,.49],black:[.10,.12,.14],
 tile:[.75,.77,.79],floor:[.84,.84,.80],stair:[.55,.63,.69],steel:[.51,.57,.62],
 grass:[.31,.59,.32],blueGreen:[.09,.58,.61],lit:[.98,.93,.74],stone:[.46,.50,.54],
 screen:[.12,.28,.37],gate:[.22,.35,.40],ticket:[.29,.74,.68],stationSign:[.17,.43,.27],audio:[.11,.15,.20],audioGlass:[.38,.60,.70],speaker:[.13,.14,.16],headphones:[.15,.18,.20],sweets:[.94,.60,.41],hobby:[.43,.63,.85],grocery:[.72,.54,.31],tactile:[.94,.77,.23],book1:[.84,.25,.25],book2:[.20,.52,.80],book3:[.95,.72,.22],book4:[.34,.65,.29]
};
function build(){
 const blocksBy=new Map(),grounds=new Map(),groundTextures=new Map(),landmarks=[],signs=[],coins=[],targets=[],entries=[],stairs=[],stationRoutes=[],stationGates=[];
 const key=(x,y,z)=>(y*SIZE+z-MIN)*SIZE+x-MIN, gkey=(x,z)=>(z-MIN)*SIZE+x-MIN;
 const inBounds=(x,z)=>x>=MIN&&x<=MAX&&z>=MIN&&z<=MAX;
 const infraAreas=new Set(['railway','station','train-yamanote','train-sobu','skywalk','bridge','riverbank','park']);
 const infraKeys=new Set();
 const at=(x,y,z)=>inBounds(x,z)&&y>=0&&y<=48?blocksBy.get(key(x,y,z)):undefined;
 const put=(x,y,z,mat,area)=>{if(!inBounds(x,z)||y<0||y>48)return;let k=key(x,y,z);if(infraKeys.has(k))return;
   blocksBy.set(k,{x,y,z,color:PALETTE[mat],material:mat,area})};
 const plane=(x1,x2,y,z1,z2,mat,area,skip=()=>false)=>{for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)if(!skip(x,z))put(x,y,z,mat,area)};
 const gpaint=(x1,x2,z1,z2,mat)=>{for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)if(inBounds(x,z))grounds.set(gkey(x,z),PALETTE[mat])};
 const riverCell=(x,z)=>inBounds(x,z)&&old.riverCell(HD_INVERSE(x),HD_INVERSE(z));
 const groundColor=(x,z)=>grounds.get(gkey(x,z))??old.groundColor(HD_INVERSE(x),HD_INVERSE(z));
 const groundTextureAt=(x,z)=>groundTextures.get(gkey(x,z))||null;
 const stationGround=(x1,x2,z1,z2,mat,texture)=>{gpaint(x1,x2,z1,z2,mat);for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)if(inBounds(x,z))groundTextures.set(gkey(x,z),texture)};
 const label=(x,y,z,text,color='#fffae6',scale=1)=>signs.push({x,y,z,text,color,scale});
 const point=(x,y,z)=>coins.push({x:x+.5,y:y+.82,z:z+.5});
 const target=(name,x,y,z,range=1)=>targets.push({name,x,y,z,range});
 const landmark=(id,text,short,x1,x2,z1,z2,color='#66778a')=>landmarks.push({id,label:text,short,xmin:x1,xmax:x2,zmin:z1,zmax:z2,color});
 // インフラの階段は踏面を2〜3ブロックへ拡張するが1段の高さは1ブロックのまま。
 // 旧版で検証した駅の通路、線路・ホーム、立体交差の位相を維持する。
 for(const b of old.blocks)if(infraAreas.has(b.area)){
  for(let x=HD_EDGE(b.x);x<HD_EDGE(b.x+1);x++)for(let z=HD_EDGE(b.z);z<HD_EDGE(b.z+1);z++){
   // アトレ1の新しい建物は旧版の駅庇と隣り合う。線路やホーム、階段は変更しない。
   if(b.area==='station'&&b.y===4&&b.material!=='stair'&&x>=HD_EDGE(-50)+1&&x<=HD_EDGE(-42)-2&&z>=HD_EDGE(33)+1&&z<=HD_EDGE(40)-2)continue;
   const k=key(x,b.y,z);blocksBy.set(k,{x,y:b.y,z,color:b.color,material:b.material,area:b.area});infraKeys.add(k)
  }
 }
 for(const a of old.landmarks.filter(a=>a.id==='station'||a.id.startsWith('bridge-')||a.id==='pocketpark'))
  landmark(a.id,a.label,a.short,HD_EDGE(a.xmin),HD_EDGE(a.xmax+1)-1,HD_EDGE(a.zmin),HD_EDGE(a.zmax+1)-1,a.color);
 // 位置を写像したインフラの案内標識だけ。商店の看板は店舗ごとに貼り直す。
 for(const s of old.signs.filter(s=>/駅|通り|末広町|橋|改札|JR|YAMANOTE|SOBU|山手線|総武線|AKIBA BRIDGE|練塀町/.test(s.text)&&!/(風|受付|レジ|ELECTRONICS|中央改札|東西自由通路|昭和通り口|電気街口)/.test(s.text)))
  label(s.x*F,s.y,s.z*F,s.text,s.color,s.scale);
 for(const p of old.coinSpots)if((p.x<-17&&p.x>-44&&p.z>36&&p.z<51)||(p.x>-15&&p.x<45&&p.z>36&&p.z<51))point(Math.floor(p.x*F),Math.floor(p.y),Math.floor(p.z*F));

 // 建物の外形の座標のみを変換。壁は必ず1ブロック厚、道路・隣の建物との間に
 // 少なくとも1ブロックのセットバックを設ける。新しい店舗は独自に寸法調整。
 const rect=([x1,x2,z1,z2],setback=1)=>[HD_EDGE(x1)+setback,HD_EDGE(x2+1)-1-setback,HD_EDGE(z1)+setback,HD_EDGE(z2+1)-1-setback];
 const midpoint=(a,b)=>Math.floor((a+b)/2);
 function building(spec){
  const {id,name,short='',box,front='S',theme='blue',kind='electronics',floors:requested=2,tower=0,openTop=false,roofWalk=false}=spec;
  const [x1,x2,z1,z2]=rect(box,spec.setback??1),w=x2-x1+1,d=z2-z1+1,cx=midpoint(x1,x2),cz=midpoint(z1,z2);
  let floors=Math.min(requested,w>=10&&d>=(kind==='atre2'?10:12)?9:1),walkRoof=roofWalk&&w>=10&&d>=12&&!openTop&&!tower;
  if(floors<1)return;
  const flights=floors-1+(walkRoof?1:0),wide=w>=15?3:2,tread=d>=19?2:1;
  // 2列の折り返し階段。上階の床穴は前の階段だけに対応して開ける。
  const sxA=x2-(2*wide+4),sxB=x2-(wide+1),szA=z1+3,szB=szA+4*tread-1;
  const lane=f=>f%2===0?sxA:sxB;
  const isHole=(f,x,z)=>f>=0&&f<flights&&x>=lane(f)&&x<lane(f)+wide&&z>=szA&&z<=szB;
  const reserved=(x,z)=>flights>0&&x>=sxA-2&&x<=x2-1&&z>=z1+1&&z<=szB+3;
  const entranceHalf=w>=20&&d>=20?2:1;
  function door(x,z,y,dir){if(y>=3)return false;return dir==='S'?z===z2&&Math.abs(x-cx)<=entranceHalf:dir==='N'?z===z1&&Math.abs(x-cx)<=entranceHalf:dir==='W'?x===x1&&Math.abs(z-cz)<=entranceHalf:x===x2&&Math.abs(z-cz)<=entranceHalf}
  const opposite={N:'S',S:'N',W:'E',E:'W'}[front];
  const r={x1,x2,z1,z2,cx,cz,w,d,floors,id,kind,name,reserved};
  for(let f=0;f<floors;f++){
   const y=f*5, last=f===floors-1, outdoor=last&&openTop;
   if(f>0)plane(x1,x2,y-1,z1,z2,kind==='books'||kind==='yodo'&&f===6?'tan':f%2?'tile':'floor',id,(x,z)=>isHole(f-1,x,z));
   if(f===0)gpaint(x1+1,x2-1,z1+1,z2-1,'floor');
   // 外壁を1ブロック厚で施工。ショーウインドー・梁・柱・看板帯を階別に分ける。
   const wall=(x,z,j)=>{
    if(f===0&&(door(x,z,j,front)||door(x,z,j,opposite)))return;
    if(outdoor&&j>0)return;
    const span=(x===x1||x===x2?z-z1:x-x1);
    const corner=(x===x1||x===x2)&&(z===z1||z===z2);
    const col=corner||span%6===0;
    put(x,y+j,z,outdoor?'steel':j===3?theme:j===0||col?'silver':j===1?'glassLight':'glass',id)
   };
   for(let x=x1;x<=x2;x++)for(let j=0;j<4;j++){wall(x,z1,j);wall(x,z2,j);}
   for(let z=z1+1;z<z2;z++)for(let j=0;j<4;j++){wall(x1,z,j);wall(x2,z,j);}
   if(f<flights){
    // 4段×踏面幅、最後の1段は上階の床。地上から歩行・ジャンプで登れる。
    for(let step=0;step<4;step++)for(let sub=0;sub<tread;sub++){
      const z=f%2===0?szA+step*tread+sub:szB-step*tread-sub;
      for(let x=lane(f);x<lane(f)+wide;x++)for(let yy=y;yy<=y+step;yy++)put(x,yy,z,'stair',id)
    }
    const dir=f%2===0?1:-1, xx=lane(f)+Math.floor(wide/2), zStart=dir===1?szA-1:szB+1;
    stairs.push({id,f,x:xx,y,z:zStart,tread,dir,landing:dir===1?szB+1:szA-1});
    label(xx+.5,y+2.3,zStart+.5,'↑ '+(f+2)+'F / STAIRS','#ffee9e',.82);
   }
   fixtures(r,f,theme);
   target(name+' '+(f+1)+'F',cx,y,cz,2);
   // 十字通路を基点に報酬を置く。什器や階段床穴の座標は除く。
   for(const [x,z] of [[cx,cz],[cx-2,cz],[cx+2,cz],[cx,cz-3],[cx,cz+3]])point(x,y,z);
  }
  // 最上階テラス以外は屋根。屋上への独立階段も同じ階段規則。
  if(!openTop){
   const y=floors*5-1;
   plane(x1,x2,y,z1,z2,'steel',id,(x,z)=>walkRoof&&isHole(floors-1,x,z));
   if(walkRoof){for(let x=x1;x<=x2;x++){put(x,y+1,z1,'steel',id);put(x,y+1,z2,'steel',id)}for(let z=z1+1;z<z2;z++){put(x1,y+1,z,'steel',id);put(x2,y+1,z,'steel',id)}
     target(name+' 屋上',cx,y+1,cz,2);point(cx,y+1,cz);label(cx+.5,y+3,cz+.5,'ROOF TERRACE / 屋上','#e5f8ff',.9)
   }
  }
  // 高層外観は公開ロビー・商業階の上で独立。非公開オフィス・宿泊部は景観。
  if(tower>floors*5) {
   const tx1=x1+2,tx2=x2-2,tz1=z1+2,tz2=z2-2;
   for(let y=floors*5;y<tower;y++){
    for(let x=tx1;x<=tx2;x++){put(x,y,tz1,y%5===4?'silver':x%6===0?'concrete':'glass',id);put(x,y,tz2,y%5===4?'silver':x%6===0?'concrete':'glass',id);}
    for(let z=tz1+1;z<tz2;z++){put(tx1,y,z,y%5===4?'silver':z%6===0?'concrete':'glass',id);put(tx2,y,z,y%5===4?'silver':z%6===0?'concrete':'glass',id)}
   }
   plane(tx1,tx2,tower,tz1,tz2,'steel',id);
  }
  // 入口の庇は薄い1層で、歩道との空間を残す。店名は独自配色の文字。
  let ex=cx,ez=cz;
  if(front==='S'||front==='N'){
   ez=front==='S'?z2+1:z1-1;
   for(let x=cx-entranceHalf-1;x<=cx+entranceHalf+1;x++)put(x,3,ez,theme,id);
  }else{
   ex=front==='E'?x2+1:x1-1;
   for(let z=cz-entranceHalf-1;z<=cz+entranceHalf+1;z++)put(ex,3,z,theme,id);
  }
  const signX=front==='W'?ex-.15:front==='E'?ex+1.15:ex+.5;
  const signZ=front==='N'?ez-.15:front==='S'?ez+1.15:ez+.5;
  label(signX,3.7,signZ,name,'#fffae6',1.05);
  entries.push({id,x:ex,y:0,z:ez});
  target(name+' 入口',ex,0,ez,1);
  landmark(id,name,short,x1,x2,z1,z2,kind==='food'||kind==='robot'?'#b5865d':kind==='yodo'?'#598591':'#66778a');
 }
 // 什器は1〜2ブロック高の個別オブジェクト。拡大した建物の通路幅を保つため
 // 旧マップの棚を横引き伸ばしにせず、棚の間に3ブロック以上の通行帯を置く。
 function fixtures(r,f,theme){
  const {x1,x2,z1,z2,cx,cz,id,name,kind,reserved}=r,y=f*5;
  const boseZone=(x,z)=>id==='remm'&&f===1&&x>=x1+2&&x<=x1+14&&z>=z1+2&&z<=z1+10;
  const free=(x,z)=>!boseZone(x,z)&&x>=x1+2&&x<=x2-2&&z>=z1+2&&z<=z2-2&&Math.abs(x-cx)>2&&Math.abs(z-cz)>2&&!reserved(x,z)&&!at(x,y,z)&&!at(x,y+1,z);
  const set=(x,z,mat='wood',top=null)=>{if(!free(x,z))return false;put(x,y,z,mat,id);if(top)put(x,y+1,z,top,id);return true};
  let use=kind;
  if(kind==='yodo')use=['mobile','pc','camera','audio','home','games','books','food','sky'][f];
  if(kind==='hotel')use=f===1?'reception':'lobby';
  if(kind==='atre1')use=['sweets','books','grocery','food','clinic','clinic'][f];
  if(kind==='atre2')use=['lobby','food','food','food','food','food'][f];
  if(kind==='office')use=f===0?'lobby':f===1?'food':'office';
  const floorNames=['1F MOBILE / PC','2F PC PARTS','3F CAMERA','4F AUDIO / TV','5F HOME APPLIANCES','6F GAMES / TOYS','7F BOOKS / 旧書店風','8F RESTAURANTS','9F SKY TERRACE'];
  const atre1Names=['1F FOOD / スイーツ・お土産','2F BOOKS & HOBBY / 書籍・ホビー','3F GROCERY / 雑貨・カフェ','4F CAFE / 洋菓子','5F CLINIC / 受付ラウンジ','6F CLINIC / 待合'];
  const atre2Names=['1F ENTRANCE / 地上入口','2F COFFEE / 喫茶','3F JAPANESE FOOD / 和食','4F HOT POT / 鍋料理','5F CHINESE FOOD / 中華','6F ITALIAN / 洋食'];
  label(cx+.5,y+2.35,cz+.5,kind==='yodo'?floorNames[f]:kind==='atre1'?atre1Names[f]:kind==='atre2'?atre2Names[f]:''+(f+1)+'F '+(use==='reception'?'FRONT / 受付':use==='food'?'FOOD COURT':use==='books'?'BOOKS':use==='office'?'LOUNGE':name.split(' / ')[0]),'#ecf4ff',.9);
  if(id==='remm'&&f===1){
   // 2013年にアキバトリム2Fに実在した小さなガラス張りBOSE直営店を思い出す独自売場。
   // ホテルの2F受付（ゲーム用）とは別区画。扉のない広い開口を設ける。
   const ax=x1+3,az=z1+3,bx=x1+13,bz=z1+9;
   for(let z=az;z<=bz;z++){put(ax,y,z,'white','bose');put(ax,y+1,z,'audioGlass','bose');put(ax,y+2,z,'audioGlass','bose')}
   for(let x=ax;x<=bx;x++){put(x,y,az,'white','bose');put(x,y+1,az,'audioGlass','bose');put(x,y+2,az,'audioGlass','bose')}
   for(let z=az;z<=bz;z++)if(z<az+2||z>az+4){put(bx,y,z,'white','bose');put(bx,y+1,z,'audioGlass','bose');put(bx,y+2,z,'audioGlass','bose')}
   for(let x=ax;x<=bx;x++)if(x<ax+3||x>ax+6){put(x,y,bz,'white','bose');put(x,y+1,bz,'audioGlass','bose')}
   for(let x=ax+2;x<=bx-2;x+=3){put(x,y,az+2,'white','bose');put(x,y+1,az+2,'speaker','bose');put(x,y,bz-2,'cream','bose');put(x,y+1,bz-2,'headphones','bose')}
   label(ax+5.5,y+2.8,bz+.2,'旧BOSE直営店風 / AUDIO','#e9fbff',.95);
   target('旧BOSE売場2F 試聴コーナー',ax+4,y,az+4,1);point(ax+4,y,az+4);
  }
  // 駅直結施設は奥行きが狭いため、汎用の什器グリッドでは空になりやすい。
  // 壁際だけを使い、中央横断路・階段・連絡橋への動線に什器を置かない。
  if(kind==='atre1'||kind==='atre2'){
   const candidates=[];
   for(let z=z1+1;z<=z2-1;z++)if(Math.abs(z-cz)>2)candidates.push([x1+1,z]);
   if(kind==='atre2')for(let x=x1+3;x<=x2-3;x+=2)if(Math.abs(x-cx)>3)candidates.push([x,z2-1]);
   const stripFree=(x,z)=>!reserved(x,z)&&!at(x,y,z)&&!at(x,y+1,z)&&(y===0||!!at(x,y-1,z));
   let n=0;
   for(const [x,z] of candidates){
    if(n>=12||!stripFree(x,z))continue;
    const base=use==='clinic'?'white':use==='sweets'||use==='grocery'?'cream':'wood';
    const top=use==='books'?(n%3===0?'hobby':'book'+(1+(n%4))):use==='sweets'?'sweets':use==='grocery'?'grocery':use==='food'?(n%3===0?'grocery':n%3===1?'tan':'screen'):use==='clinic'?(n%2===0?'screen':null):n%3===0?'screen':null;
    put(x,y,z,base,id);if(top)put(x,y+1,z,top,id);
    n++;
   }
   return;
  }
  if(use==='sky'){
   // 展望を隠さない1ブロックの手すり、パターゴルフと休憩ベンチ。
   for(let x=x1+3;x<=cx-4;x++)for(let z=z1+3;z<=cz-4;z++)if(!reserved(x,z))put(x,y-1,z,'grass',id);
   for(let z=z1+5;z<=cz-6;z+=5)set(x1+5,z,'white','green');
   for(let x=x1+4;x<=x2-4;x+=6)set(x,z2-3,'wood');
   label(cx+.5,y+2.2,cz-4.5,'GOLF / VIEW DECK','#eaffcf',.9);return;
  }
  if(['food','curry','soba','robot','reception','lobby','sweets','clinic'].includes(use)){
   // カウンターは奥側に配置し、中央通路とレジの手前を開ける。
   const regZ=z2-3,regX=Math.max(x1+3,cx-7);
   for(let x=regX;x<=cx-3;x++)if(free(x,regZ))set(x,regZ,use==='curry'?'black':use==='sweets'?'cream':use==='clinic'?'white':'wood',use==='sweets'?'sweets':x%3===0?'screen':null);
   label((regX+cx-3)/2+.5,y+2.0,regZ-.25,use==='reception'||use==='clinic'?'FRONT DESK / 受付':use==='lobby'?'INFORMATION':use==='sweets'?'SWEETS / お土産':'ORDER / レジ','#fff2b9',.8);
   target(name+(use==='reception'?' 受付':' カウンター'),regX+1,y,regZ-2,1);point(cx-4,y,regZ-2);
   for(let z=z1+3;z<=z2-5;z+=6)for(let x=x1+3;x<=x2-4;x+=6){
    if(set(x,z,use==='curry'?'yellow':'tan')){set(x+1,z,'tan');set(x,z+2,'wood');set(x+1,z+2,'wood')}
   }
   if(use==='robot'){
    // 懐かしいロボットカフェに着想。既存のアニメ機体を再現しない小さな独自ロボ。
    let rx=x2-4,rz=z1+4;
    for(const [dx,dz,dy,mat] of [[0,0,0,'silver'],[1,0,0,'silver'],[0,0,1,'blueGreen'],[1,0,1,'blueGreen'],[-1,0,1,'white'],[2,0,1,'white'],[0,0,2,'white'],[1,0,2,'white'],[0,-1,2,'screen'],[1,-1,2,'screen'],[0,0,3,'yellow']])if(!reserved(rx+dx,rz+dz))put(rx+dx,y+dy,rz+dz,mat,id);
    label(rx+.5,y+3.7,rz-.1,'ROBOT DISPLAY','#cffaff',.78)
   }
   return;
  }
  if(use==='books'){
   for(let x=x1+3;x<=x2-3;x+=5)for(let z=z1+3;z<=z2-3;z++)if(free(x,z)&&z%8<5)set(x,z,'wood','book'+(1+((x+z+1000)%4)));
   label(cx+.5,y+2.8,cz-4.5,'BOOKS / 書籍・雑誌','#fff1b7',.9);
   if(kind==='atre1')for(let x=x1+3;x<=x2-3;x+=5)if(free(x,z2-3))set(x,z2-3,'cream','hobby');
   return;
  }
  for(let x=x1+3;x<=x2-4;x+=6)for(let z=z1+3;z<=z2-4;z+=7){
   const top=use==='audio'?'screen':use==='camera'?'black':use==='home'?'silver':use==='games'?'pink':use==='mobile'?'navy':use==='pc'?'mint':use==='grocery'?'grocery':theme;
   if(set(x,z,'cream',top)){set(x+1,z,'cream',top);set(x,z+1,'cream');if(use==='audio'||use==='home')set(x+1,z+1,'cream','dark')}
  }
 }
 // 既存商業地区はすべて1F以上に入れる。多数の店舗を通り抜けしながら探索可能。
 const shops=[
 ['parts-a','PCパーツ / PARTS','',[-50,-45,-55,-45],'W','blue','pc',2],
 ['retro-a','RETRO PC','',[-50,-45,-41,-34],'W','purple','pc',2],
 ['camera-a','中古カメラ / CAMERA','',[-50,-45,-29,-20],'W','yellow','camera',2],
 ['audio-a','Hi-Fi SOUND','',[-50,-45,-14,-6],'W','navy','audio',2],
 ['belle','テックプラザ','TECH',[-64,-59,-14,-6],'E','blue','electronics',2],
 ['arcade-a','GAME STATION','',[-64,-59,-29,-21],'E','pink','games',2],
 ['junk-a','電子部品 / JUNK','',[-64,-59,-41,-34],'E','orange','pc',2],
 ['retro-b','8bit REPAIR','',[-64,-59,-55,-45],'E','green','pc',2],
 ['electric-b','ELECTRONICS','',[-38,-22,-55,-47],'S','yellow','electronics',2],
 ['bic-like','電気街大型家電店','家電',[-50,-44,5,18],'W','red','home',3],
 ['parts-b','半導体・抵抗・工具','',[-64,-59,5,14],'E','green','pc',2],
 ['pc-a','COMPUTER SHOP','',[-64,-59,18,28],'E','blue','pc',2],
 ['world-a','GADGET WORLD','',[-50,-44,25,32],'W','purple','mobile',2],
 ['soba','富士そば風 / SOBA','そば',[-50,-44,52,59],'W','navy','soba',1],
 ['radio','ラジオ会館風 / RADIO','RADIO',[-41,-26,52,59],'N','yellow','games',4],
 ['burger','バーガーキング風 / BURGER','BURGER',[53,63,52,59],'E','red','food',2],
 ['conv','CONVENIENCE','コンビニ',[31,41,-39,-30],'W','green','food',1],
 ['karaoke','AKIBA CAFE / KARAOKE','',[74,78,8,24],'W','pink','food',1],
 ['repair','DIGITAL REPAIR','',[32,43,-25,-16],'W','blue','pc',2],
 ['book-old','古書・技術書','BOOK',[46,62,-39,-28],'S','wood','books',2],
 ['hotel-east','CITY HOTEL','',[46,62,-23,-9],'S','navy','hotel',2,22],
 ['mcd','マクドナルド風 / BURGERS','FOOD',[3,22,7,18],'S','red','food',2],
 ['remm','レム風 / AKIBA TOLIM','HOTEL',[4,25,55,61],'N','blue','hotel',2,45],
 ['udx','秋葉原UDX風','UDX',[-38,-19,-42,-7],'S','blue','office',3,44],
 ['daibiru','ダイビル風','DAI',[-39,-24,7,19],'S','blue','office',2,36],
 ['fsi','富士ソフト風 / IT PLAZA','FS',[6,21,-39,-6],'S','navy','office',3,47],
 ['akiba-mall','ヨドバシAkiba風 9階建て','YODO',[32,62,5,35],'W','blue','yodo',9],
 // 過去・現在の名店。中央通と駅東側、電気街口北側という位置関係を尊重。
 ['robot-cafe','旧ガンダムカフェ風 / ROBOT CAFE','ROBOT',[-18,-14,24,31],'S','blueGreen','robot',1],
 ['curry-west','ゴーゴーカレー風 / CURRY','CURRY',[-50,-45,20,23],'W','yellow','curry',1],
 ['curry-east','ゴーゴーカレー1号店風 / CURRY','CURRY',[42,50,52,59],'N','yellow','curry',1],
 ['atre-west','アトレ秋葉原1風 / ATRE 1','ATRE1',[-50,-43,33,39],'S','green','atre1',6],
 ['atre-east','アトレ秋葉原2風 / ATRE 2','ATRE2',[47,62,36,40],'E','green','atre2',6],
 ];
 for(const [id,name,short,box,front,theme,kind,floors,tower=0] of shops)building({id,name,short,box,front,theme,kind,floors,tower,setback:kind==='atre2'?0:1,openTop:kind==='yodo',roofWalk:!tower&&['radio','parts-a','electric-b','bic-like'].includes(id)});
 // 秋葉原駅：縮尺を保ちながら、改札内・改札外動線を区別して認識できる構造に。
 // 駅南面は東西自由通路、中央改札は東側でヨドバシ方面へ、右折するとレム側広場。
 // 昭和通り改札はさらに東の別コンコース。自由に見学できるゲームの改札機。
 function stationPut(x,y,z,mat){
  if(!inBounds(x,z)||y<0||y>48)return;
  const b=at(x,y,z);
  if(b&&(b.area==='railway'||b.area.startsWith('train-')||b.material==='stair'))return;
  blocksBy.set(key(x,y,z),{x,y,z,color:PALETTE[mat],material:mat,area:'station'});
 }
 function stationCut(x,y,z){
  const b=at(x,y,z);
  if(!b||!['station','atre-west'].includes(b.area)||b.material==='stair')return;
  infraKeys.delete(key(x,y,z));blocksBy.delete(key(x,y,z));
 }
 stationGround(-85,24,89,104,'tile','concourse');
 stationGround(-107,102,111,113,'floor','concourse');
 stationGround(24,68,112,120,'tile','plaza');
 stationGround(25,69,86,111,'tile','plaza');
 stationGround(137,143,78,105,'tile','plaza');
 // 屋根付き自由通路。駅の旧階段を避け、南面の公共通路を屋根と案内で区別する。
 // 東側の山手線階段下を2ブロック高の通路として空ける。階段上面は残す。
 for(let x=-16;x<=-10;x++)for(let z=111;z<=114;z++)for(let y=0;y<=1;y++){
  const b=at(x,y,z);if(b?.area==='station'&&b.material==='stair'){infraKeys.delete(key(x,y,z));blocksBy.delete(key(x,y,z))}
 }
 for(let x=-105;x<=98;x++){for(let z=111;z<=113;z++)if(x<-16||x>-10)stationPut(x,4,z,'silver');
  if(x%13===0&&!at(x,0,110)&&!at(x,1,110))for(let y=0;y<4;y++)stationPut(x,y,110,'steel')
 }
 for(let x=-100;x<=97;x++)stationGround(x,x,113,113,'tactile','concourse');
 label(-70.5,3.1,113.5,'東西自由通路 / EAST–WEST PASSAGE','#f4f9ff',1);
 label(55.5,3.1,113.5,'中央南口・昭和通り →','#e4ffca',.9);
 // 改札機のケースは2セル長、ICカード部は独立色。3ブロック幅のゲートを自由通過。
 function gateRow(name,x,z0,z1,side='east'){
  const lanes=[];
  for(let z=z0;z<=z1;z+=4){
   for(let dx=-1;dx<=1;dx++)stationPut(x+dx,0,z,'gate');
   stationPut(x,1,z,'ticket');
   if(z+2<z1)lanes.push({x,y:0,z:z+2});
  }
  stationGates.push({name,x,y:0,lanes});
  for(const p of lanes){target(name+' 自由レーン',p.x,p.y,p.z,0);point(p.x+(side==='east'?3:-3),0,p.z)}
  for(let z=z0;z<=z1;z++)stationPut(x,3,z,'stationSign');
  label(x+(side==='east'?1.6:-.6),2.65,(z0+z1)/2,name+' / TICKET GATE','#edffe9',1.1);
  // 券売機は改札行列の脇、足元を空けた壁面に配置。
  const tx=x+(side==='east'?4:-4);
  for(let dz=0;dz<3;dz++)if(!at(tx,0,z1+2+dz)){stationPut(tx,0,z1+2+dz,'gate');stationPut(tx,1,z1+2+dz,'ticket')}
  label(tx+.5,2.2,z1+3.5,'券売機 / TICKETS','#d9ffff',.74);
 }
 gateRow('電気街改札',-86,90,102,'west');
 gateRow('中央改札',24,90,102,'east');
 gateRow('昭和通り改札',93,90,102,'east');
 label(-58.5,2.7,96.5,'1・4 京浜東北線 / 2・3 山手線　↑','#ddffca',.95);
 label(-24.5,2.7,96.5,'5・6 中央・総武線 / 3F　↑','#fff7b9',.95);
 label(12.5,2.7,96.5,'中央改札 出口 / CENTRAL GATE','#ddffca',.85);
 label(71.5,2.7,94.5,'昭和通り方面 / SHOWA-DORI','#eeffdc',.85);
 // 南広場を塞がないよう案内板・ベンチを端だけに置く。
 for(const [x,z] of [[27,119],[65,118],[17,117]])for(let dx=0;dx<4;dx++)if(!at(x+dx,0,z))stationPut(x+dx,0,z,'wood');
 label(49.5,3.2,118.5,'中央南広場 / AKIBA TOLIM・remm','#fff2d3',1.15);
 label(29.5,2.6,109.5,'ヨドバシ方面 ↑ ／ レム・アキバトリム ↓','#edf7ff',.85);
 label(139.5,3.2,83.5,'アトレ2 / 昭和通り改札 ↓','#d6ffc5',.9);
 // アトレ1の2F改札・上階連絡口。東壁に専用開口を設け、ホームへ歩けるデッキ。
 const atre1=landmarks.find(a=>a.id==='atre-west'),ax=atre1.xmax;
 for(let z=75;z<=78;z++)for(let y=5;y<=7;y++)stationCut(ax,y,z);
 // 地上の総武線北階段の入口を旧座標のまま確保する。
 for(let z=82;z<=84;z++)for(let y=0;y<=2;y++)stationCut(ax,y,z);
 label(ax+.5,2.6,83.5,'駅構内へ / STATION LINK','#e4ffe6',.8);
 for(let x=ax+1;x<=-43;x++)for(let z=75;z<=78;z++){stationPut(x,4,z,'tile');if(z===75||z===78)stationPut(x,5,z,'steel')}
 // 2F改札は連絡デッキ途中の左右の端のみを機器で示す。中央2幅は常時開放。
 const g2x=ax+7;
 for(const z of [75,78]){stationPut(g2x,5,z,'gate');stationPut(g2x,6,z,'ticket')}
 stationGates.push({name:'アトレ1改札 2F',x:g2x,y:5,lanes:[{x:g2x,y:5,z:76},{x:g2x,y:5,z:77}]});
 label(g2x+.5,7.4,76.5,'アトレ1改札 / 2F STATION LINK','#e4ffe6',.9);
 target('アトレ1 2F連絡改札',g2x,5,76,0);
 // ホーム側は旧北階段の上に無理に接続せず、北へ折れるデッキで既存平場に繋ぐ。
 for(let x=-45;x<=-43;x++)for(let z=70;z<=77;z++){stationPut(x,4,z,'tile');stationCut(x,5,z)}
 target('アトレ1連絡デッキ ホーム側',-42,6,71,0);
 const atreWalk=[];for(let x=ax-1;x<=-43;x++)atreWalk.push([x,5,76]);for(let z=75;z>=71;z--)atreWalk.push([-43,5,z]);atreWalk.push([-42,6,71]);
 stationRoutes.push({name:'アトレ1 2F→山手線ホーム 連絡デッキ',path:atreWalk});
 // 2F山手/京浜東北ホームから上層総武線ホームへの乗換階段。
 // 実際の駅のM3中層を高さに圧縮。階段は1段ずつ昇降、地上改札を出ず乗り換えられる。
 function transferNorth(){
  const xs=[-40,-39,-38,-37],z0=72;
  for(const x of xs)stationPut(x,5,72,'tile');
  for(let dz=1;dz<=7;dz++)for(const x of xs){const yy=6+Math.floor((dz-1)/2);stationPut(x,yy,z0+dz,'stair')}
  const path=Array.from({length:9},(_,i)=>[-39,i===0?6:i===8?10:7+Math.floor((i-1)/2),z0+i]);
  stationRoutes.push({name:'山手線2F→総武線3F 北乗換階段',path});target('M3 北乗換口',-39,10,80,0);
  label(-39.5,8.5,72.5,'M3 / 総武線3F ↑','#fff4a8',.9);
 }
 function transferSouth(){
  for(let x=-8;x<=-4;x++)for(let z=112;z<=123;z++)stationPut(x,5,z,'tile');
  for(let dz=1;dz<=7;dz++)for(let x=-7;x<=-5;x++)stationPut(x,6+Math.floor((dz-1)/2),120-dz,'stair');
  for(let x=-7;x<=-5;x++)for(let z=111;z<=112;z++)stationPut(x,9,z,'tile');
  const path=Array.from({length:11},(_,i)=>[-6,i===0?6:i>=8?10:7+Math.floor((i-1)/2),120-i]);
  stationRoutes.push({name:'山手線2F→総武線3F 南乗換階段',path});target('M3 南乗換口',-6,10,110,0);
  label(-6.5,8.4,120.5,'M3 / 総武線3F ↑','#fff4a8',.9);
 }
 transferNorth();transferSouth();
 // 昭和通り口から総武線への独立階段。南側ホームの2列だけを床穴として開ける。
 for(let i=1;i<=18;i++)for(let z=109;z<=110;z++){
  const x=96-i,h=Math.ceil(i/2);
  if(h>=6)stationCut(x,9,z);
  for(let y=0;y<h;y++)stationPut(x,y,z,'stair');
 }
 for(let z=109;z<=110;z++)stationPut(77,9,z,'tile');
 const showaPath=Array.from({length:20},(_,i)=>[96-i,i===0?0:i===19?10:Math.ceil(i/2),109]);
 stationRoutes.push({name:'昭和通り改札→総武線3F 独立階段',path:showaPath});
 target('昭和通り口 総武線ホーム',77,10,109,0);
 label(96.5,2.65,109.5,'昭和通り口 / 総武線3F ↑','#fff4b4',.82);
 // 行先・線路番線の案内（実駅の番号を案内するが、ゲームのホーム幅は縮尺圧縮）。
 label(-40.5,8.2,93.5,'1 京浜東北・2 山手 内回り','#bff4ff',.85);
 label(-13.5,8.2,93.5,'3 山手 外回り・4 京浜東北','#e0ffc0',.85);
 label(-50.5,12.4,83.5,'5・6 / SOBU 3F','#fff0ae',.95);
 // 公共通路と広場を通って目的地に入ることを検証する地点。
 for(const [n,x,y,z] of [['自由通路西端',-105,0,113],['自由通路東端',98,0,113],['中央南広場',49,0,117],['レム側広場',35,0,119],['中央改札外ヨドバシ方面',42,0,89],['ヨドバシ東側信号脇',141,0,77],['昭和通り口外',98,0,96]])target(n,x,y,z,0);
 stationRoutes.push({name:'東西自由通路（改札外）',path:Array.from({length:204},(_,i)=>[-105+i,0,113])});
 const stationArea=landmarks.find(a=>a.id==='station');stationArea.label='JR秋葉原駅（改札・乗換）';
 // 建築区は街区西側の空地にコンパクトに配置。40区画の間に2ブロックの通路。
 const plots=[];
 for(let z=15;z<=69;z+=6)for(let x=-172;x<=-154;x+=6){plots.push({x,z});gpaint(x,x+3,z,z+3,'grass')}
 for(let z=13;z<=75;z++)gpaint(-174,-173,z,z,'tile');
 for(let z=13;z<=75;z+=6)gpaint(-172,-149,z,z+1,'tile');
 landmark('development','プレイヤー建築区','BUILD',-174,-149,13,75,'#466d71');
 label(-148.5,2.8,43.5,'PLAYER BUILD DISTRICT','#d7faf1',.9);
 // 4×4区画の西側から電気街へ回遊、中央駅前から即座に練習開始できる。
 const padSpec=[[-144,43,1,0],[-119,-100,0,1],[-119,-5,0,1],[-119,63,0,-1],[-77,73,1,0],[-43,77,1,0],[20,66,1,0],[61,69,0,-1],[60,-59,0,1],[151,-69,0,1],[151,58,0,-1],[151,124,0,-1]];
 const dryClear=(x,z)=>inBounds(x,z)&&!riverCell(x,z)&&!at(x,0,z)&&!at(x,1,z)&&!plots.some(p=>x>=p.x&&x<p.x+4&&z>=p.z&&z<p.z+4);
 const usedPad=new Set();
 const nearPad=(x,z)=>{for(let r=0;r<=15;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if(Math.max(Math.abs(dx),Math.abs(dz))===r&&dryClear(x+dx,z+dz)&&!usedPad.has(gkey(x+dx,z+dz)))return [x+dx,z+dz];throw Error('HD pad blocked')};
 const trampolines=padSpec.map(([x,z,dx,dz],i)=>{const [a,b]=nearPad(x,z);usedPad.add(gkey(a,b));return {id:'trampoline'+i,x:a+.5,y:0,z:b+.5,kind:'trampoline',dx,dz}});
 const approaches=[[-143,42],...old.approaches.map(([x,z])=>[Math.floor(HD_CENTER(x)),Math.floor(HD_CENTER(z))]),...entries.map(p=>[p.x,p.z])];
 // 広い地上を探し回る負担を増やさず、駅・主要店舗・全階の探索に報酬を分散する。
 const coinSpots=[...new Map(coins.filter(c=>{
  const x=Math.floor(c.x),y=Math.floor(c.y),z=Math.floor(c.z);
  return !at(x,y,z)&&!at(x,y+1,z)&&(y===0?!riverCell(x,z):!!at(x,y-1,z))&&!usedPad.has(gkey(x,z))
 }).map(c=>[key(Math.floor(c.x),Math.floor(c.y),Math.floor(c.z)),c])).values()];
 const spawn={x:Math.floor(HD_CENTER(9))+.5,y:0,z:Math.floor(HD_CENTER(29))+.5,yaw:Math.PI/2};
 return Object.freeze({...META,blocks:Object.freeze([...blocksBy.values()]),blockAt:at,groundColor,groundTextureAt,
  landmarks:Object.freeze(landmarks),plots:Object.freeze(plots),trampolines:Object.freeze(trampolines),approaches:Object.freeze(approaches),coinSpots:Object.freeze(coinSpots),signs:Object.freeze(signs),
  riverCell,riverDepth:5,riverDepthAt:(x,z)=>riverCell(x,z)?5:0,stairsAt:(x,y,z)=>at(x,y,z)?.material==='stair',
  spawn,stationRoutes:Object.freeze(stationRoutes),stationGates:Object.freeze(stationGates),targets:Object.freeze(targets),entries:Object.freeze(entries),stairs:Object.freeze(stairs),
  worldNote:'実駅案内・アトレのフロア構成を参照した縮尺圧縮の独自世界。改札は通行自由、施設内部・過去の店舗はゲーム用に再設計。ホテル2F受付はゲーム用の演出です。'});
}
// 通常・城下町・旧秋葉原ではHDの多数のブロックを生成しない。
let cached;
export const AKIBA_STATION_MAP=Object.freeze({...META,
 get blocks(){return (cached??=build()).blocks},
 get blockAt(){return (cached??=build()).blockAt},
 get groundColor(){return (cached??=build()).groundColor},
 get groundTextureAt(){return (cached??=build()).groundTextureAt},
 get landmarks(){return (cached??=build()).landmarks},
 get plots(){return (cached??=build()).plots},
 get trampolines(){return (cached??=build()).trampolines},
 get approaches(){return (cached??=build()).approaches},
 get coinSpots(){return (cached??=build()).coinSpots},
 get signs(){return (cached??=build()).signs},
 get riverCell(){return (cached??=build()).riverCell},
 riverDepth:5,
 get riverDepthAt(){return (cached??=build()).riverDepthAt},
 get stairsAt(){return (cached??=build()).stairsAt},
 get spawn(){return (cached??=build()).spawn},
 get targets(){return (cached??=build()).targets},
 get stationRoutes(){return (cached??=build()).stationRoutes},
 get stationGates(){return (cached??=build()).stationGates},
 get entries(){return (cached??=build()).entries},
 get stairs(){return (cached??=build()).stairs},
 get worldNote(){return (cached??=build()).worldNote}
});
