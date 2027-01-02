// 秋葉原：地理は公開案内地図に基づき、縮尺と室内をゲームに適した構造に再設計。
// X+ は東、Z- は北。現地の施設・看板を公式に再現するものではない。
// 参照: https://www.fsi.co.jp/akibaplaza/map.html
// https://www.akiba.or.jp/genkidenkigai2025/img/akibaAstyle148_map.pdf
// https://www.jreast.co.jp/estation/stations/41.html
// https://www.yodobashi.com/ec/store/floor/0018/
// 旧7階書店: https://www.yurindo.co.jp/information/23045/ (2023年閉店)
// 2Fホテル受付・各売場の棚配置はゲーム用。現地の店舗配置を保証しない。

const material={
 asphalt:[.22,.25,.29], sidewalk:[.65,.68,.7], white:[.89,.9,.89],
 dark:[.16,.21,.26], steel:[.52,.58,.63], glass:[.31,.52,.65],
 glassBlue:[.2,.43,.63], glassLight:[.53,.74,.82], concrete:[.73,.73,.69],
 silver:[.79,.83,.83], trimBlue:[.13,.36,.57], red:[.79,.16,.16],
 burgundy:[.51,.17,.23], amber:[.95,.63,.18], orange:[.95,.39,.11],
 lime:[.53,.79,.21], green:[.16,.51,.36], mint:[.40,.75,.63],
 navy:[.11,.23,.4], ochre:[.67,.47,.24], tan:[.75,.65,.49],
 pink:[.85,.45,.62], lilac:[.57,.48,.75], black:[.13,.14,.15],
 cream:[.91,.82,.62], tile:[.66,.7,.73], wood:[.58,.39,.22],
 book1:[.82,.22,.27],book2:[.25,.57,.75],book3:[.93,.71,.3],
 book4:[.34,.67,.38], grass:[.3,.57,.29], leaf:[.22,.53,.29],
 trunk:[.45,.28,.16], bridge:[.48,.52,.55], rail:[.4,.43,.45],
 track:[.31,.32,.34], stair:[.56,.63,.68], yellow:[.94,.77,.23],
 trainBody:[.76,.80,.83], trainWindow:[.11,.24,.32], trainRoof:[.49,.53,.57],
 trainGreen:[.41,.72,.18], trainYellow:[.98,.77,.11],
};
const key=(x,y,z)=>x+'_'+y+'_'+z, keyXZ=(x,z)=>x+'_'+z;
const blockTable=new Map(), groundTable=new Map(), landmarks=[], signs=[], coinSpots=[];
const inside=(x,z)=>x>=-80&&x<=79&&z>=-80&&z<=79;
const put=(x,y,z,m,area)=>{if(inside(x,z)&&y>=0&&y<=48)blockTable.set(key(x,y,z),{x,y,z,color:material[m],material:m,area})};
const cut=(x,y,z)=>blockTable.delete(key(x,y,z));
const fill=(x1,x2,y,z1,z2,m,a)=>{for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)put(x,y,z,m,a)};
const paint=(x1,x2,z1,z2,m)=>{for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)if(inside(x,z))groundTable.set(keyXZ(x,z),material[m])};
const point=(x,y,z,text,color='#f8f9ff',scale=1)=>signs.push({x,y,z,text,color,scale});
const coin=(x,y,z)=>coinSpots.push({x:x+.5,y:y+.82,z:z+.5});
const addLandmark=(id,label,short,xmin,xmax,zmin,zmax,color)=>landmarks.push({id,label,short,xmin,xmax,zmin,zmax,color});

// 大通り・路地・交差点。路面色は地形上面だけに適用し、物理ブロックを増やさない。
const roads=[
 {axis:'z',c:-54,w:3,a:-80,b:79,name:'中央通り'},
 {axis:'z',c:69,w:3,a:-80,b:79,name:'昭和通り'},
 {axis:'x',c:0,w:3,a:-62,b:74,name:'神田明神通り'},
 {axis:'x',c:-62,w:3,a:-62,b:76,name:'蔵前橋通り'},
 {axis:'z',c:-42,w:1,a:-57,b:37,name:'電気街裏通り'},
 {axis:'x',c:-32,w:1,a:-64,b:-18,name:'パーツ街路地'},
 {axis:'x',c:-16,w:1,a:-64,b:-43,name:'裏路地'},
 {axis:'x',c:22,w:1,a:-52,b:-15,name:'駅前通り'},
 {axis:'z',c:27,w:2,a:-58,b:38,name:'駅東側通り'},
 {axis:'x',c:-44,w:1,a:-3,b:65,name:'練塀町の道'},
 {axis:'x',c:36,w:2,a:-51,b:65,name:'駅前広場通り'},
 {axis:'x',c:50,w:1,a:-59,b:74,name:'南口通り'},
];
for(const r of roads){
 const {axis,c,w,a,b}=r;
 if(axis==='z'){paint(c-w-1,c+w+1,a,b,'sidewalk');paint(c-w,c+w,a,b,'asphalt');if(w===3)for(let z=a;z<=b;z++)if((z+80)%7<3)paint(c,c,z,z,'white')}
 else{paint(a,b,c-w-1,c+w+1,'sidewalk');paint(a,b,c-w,c+w,'asphalt');if(w===3)for(let x=a;x<=b;x++)if((x+80)%7<3)paint(x,x,c,c,'white')}
}
// 主要交差点の横断歩道は白い床色。点字ブロック風の黄色線、広場。
for(const x of [-54,69])for(const z of [-62,0,36,50])for(let d=-3;d<=3;d+=2){
 paint(x+d,x+d,z-4,z-4,'white');paint(x+d,x+d,z+4,z+4,'white');
 if(z===-62||z===0){paint(x-4,x-4,z+d,z+d,'white');paint(x+4,x+4,z+d,z+d,'white')}
}
paint(-39,-18,25,35,'tile');paint(-6,24,22,35,'tile');paint(29,31,4,36,'sidewalk');
for(let x=-39;x<=24;x+=2)paint(x,x,35,35,'yellow');
paint(3,23,53,61,'tile');
point(-54.5,3.3,-4,'中央通り / CHUO-DORI','#f6df7e',.85);
point(69.5,3.3,-4,'昭和通り / SHOWA-DORI','#f6df7e',.85);
point(-17,3.3,.5,'神田明神通り','#ecf9ff',.85);
point(-53.5,3.2,-63.5,'末広町方面','#e0f5ff',.85);

// 南縁の神田川。万世橋（中央通り）と和泉橋（昭和通り）、神田ふれあい橋。
const riverCenter=x=>65+Math.round(1.5*Math.sin((x+15)/18));
const riverCell=(x,z)=>Math.abs(z-riverCenter(x))<=3;
for(const [cx,half,label] of [[-54,3,'万世橋'],[69,3,'和泉橋'],[-18,2,'神田ふれあい橋']]){
 const cz=riverCenter(cx),z1=cz-5,z2=cz+5;
 for(let z=z1;z<=z2;z++)for(let x=cx-half;x<=cx+half;x++){
  put(x,0,z,'bridge','bridge');
  if((x===cx-half||x===cx+half)&&z>z1&&z<z2)put(x,1,z,'rail','bridge');
 }
 point(cx+.5,2.8,cz+.5,label,'#def2ff',.85);
 addLandmark('bridge-'+cx,label,'橋',cx-half,cx+half,z1,z2,'#8e969a');
}
for(let x=-78;x<=78;x+=6){
 const z=riverCenter(x)-4;if([-54,69,-18].every(a=>Math.abs(a-x)>5))for(let dx=0;dx<3;dx++)put(x+dx,0,z,'rail','riverbank');
}

// JR高架：南北の山手・京浜東北線と東西の総武線が立体交差。
// 駅下・街路交差点を塞がないよう、橋脚は歩行通路外に置く。
const railX=z=>Math.round(-12+(42-z)*.12);
for(let z=-80;z<=79;z++){
 const c=railX(z);
 for(let x=c-2;x<=c+2;x++){
  put(x,5,z,'steel','railway');put(x,6,z,'track','railway');
  if(x===c-2||x===c+2)put(x,7,z,'silver','railway');
 }
 if(z%10===0&&Math.abs(z)>5&&Math.abs(z+62)>5&&Math.abs(z-36)>4&&Math.abs(z-43)>6&&Math.abs(z-50)>4&&!riverCell(c,z)){
  for(let y=0;y<5;y++){put(c-2,y,z,'concrete','railway');put(c+2,y,z,'concrete','railway')}
 }
 // 2本の線路を異色ブロックの帯として視認できるようにする。
 if((z+80)%4===0)for(let dx=-1;dx<=1;dx++)put(c+dx,7,z,'rail','railway');
}
for(let x=-80;x<=79;x++){
 for(let z=41;z<=46;z++){
  put(x,9,z,'steel','railway');put(x,10,z,'track','railway');
  if(z===41||z===46)put(x,11,z,'yellow','railway');
 }
 if(x%9===0&&Math.abs(x+54)>5&&Math.abs(x-69)>5&&(x< -48||x>45))for(let y=0;y<9;y++){
  put(x,y,41,'concrete','railway');put(x,y,46,'concrete','railway')
 }
 if((x+80)%4===0)for(let z=42;z<=45;z++)put(x,11,z,'rail','railway');
}
// コンコース：東西自由通路の中央を開け、北・南・電気街・昭和通り口へ直接出られる。
for(let x=-49;x<=45;x++)for(let z=39;z<=48;z++){
 if(z===39||z===48){if((x+48)%7===0&&[-39,-11,10,34].every(q=>Math.abs(x-q)>3))for(let y=0;y<4;y++)put(x,y,z,'silver','station')}
 put(x,4,z,'concrete','station');
}
for(const [x,z,text] of [[-48,43,'電気街口 / ELECTRIC TOWN'],[9,39,'中央改札 北口'],[9,48,'中央改札 南口'],[45,43,'昭和通り口'],[-25,43,'JR 秋葉原駅 / 東西自由通路']]){
 point(x+.5,2.6,z+.5,text,'#fcf8ce',1);
}
addLandmark('station','JR秋葉原駅','STATION',-49,45,39,48,'#585e7e');
for(let x=-45;x<=43;x+=4)coin(x,0,43);
for(const [x,z] of [[-40,40],[13,40],[34,47],[18,29]]){for(let i=0;i<3;i++)put(x+i,0,z,'wood','station')}

// 駅構内の二層ホーム。地上コンコースから実際に階段で上がれる。
// ホーム端の低い柵によって線路上への転落を防ぎ、線路は外観として鑑賞する。
for(let z=31;z<=59;z++){
 for(let x=-19;x<=-16;x++)put(x,5,z,'tile','station');
 for(let x=-8;x<=-5;x++)put(x,5,z,'tile','station');
 put(-16,6,z,'yellow','station');put(-8,6,z,'yellow','station');
}
for(let x=-43;x<=39;x++){
 for(let z=37;z<=40;z++)put(x,9,z,'tile','station');
 for(let z=47;z<=50;z++)put(x,9,z,'tile','station');
 put(x,10,40,'yellow','station');put(x,10,47,'yellow','station');
}
for(const [x1,x2] of [[-19,-16],[-8,-5]])for(const z of [31,59])for(let x=x1;x<=x2;x++)put(x,6,z,'rail','station');
for(const [z1,z2] of [[37,40],[47,50]])for(const x of [-43,39])for(let z=z1;z<=z2;z++)put(x,10,z,'rail','station');
// 山手線・西側ホーム階段。高さ6まで1段ずつ、ホームへの着地点はz=38。
for(let i=0;i<5;i++)for(let x=-19;x<=-17;x++){
 const z=33+i;for(let y=0;y<=i;y++)put(x,y,z,'stair','station');
 if(i>=2&&i<4)cut(x,4,z);cut(x,5,z);
}
// ホーム床は階段以外に残す。階段の手前は開け、線路側の安全柵を残す。
for(let x=-19;x<=-17;x++)for(let y=0;y<3;y++)cut(x,y,32);
for(let x=-19;x<=-17;x++)cut(x,6,38);
point(-17.5,2.8,32.5,'山手線・京浜東北線 ↑','#f6efb5',.85);
point(-17.5,8.5,42.5,'YAMANOTE / KEIHIN-TOHOKU PLATFORM','#e1ffd3',1);
for(const z of [40,44,48,52,56])coin(-18,6,z);
// 山手線・東側ホーム階段（中央改札付近から登れる）。
for(let i=0;i<5;i++)for(let x=-7;x<=-5;x++){
 const z=54-i;for(let y=0;y<=i;y++)put(x,y,z,'stair','station');
 if(i>=2&&i<4)cut(x,4,z);cut(x,5,z);
}
point(-5.5,2.8,55.5,'山手線ホーム ↑','#f6efb5',.85);
for(const z of [40,44,48])coin(-6,6,z);
// 総武線高層ホームへ。北口駅前から地上10段、上層床と天井を階段に合わせ開ける。
for(let i=0;i<9;i++)for(let z=37;z<=39;z++){
 const x=-42+i;for(let y=0;y<=i;y++)put(x,y,z,'stair','station');
 if(i>=2&&i<4)cut(x,4,z);
 cut(x,9,z);
}
// 6段目以降の床が低い屋根と重なる所は、上り段を床として保持する。
for(let i=5;i<9;i++)for(let z=37;z<=39;z++)put(-42+i,4,z,'stair','station');
point(-43.5,2.9,38.5,'総武線ホーム ↑','#ffe6a3',.85);
point(-27.5,12.4,38.5,'JR SOBU PLATFORM','#fff6b3',1);
for(let x=-29;x<=35;x+=8)coin(x,10,38);
// 南側のホームへは駅南口から別系統でアクセス。
for(let i=0;i<9;i++)for(let z=48;z<=50;z++){
 const x=19+i;for(let y=0;y<=i;y++)put(x,y,z,'stair','station');
 if(i>=2&&i<4)cut(x,4,z);
 cut(x,9,z);
}
point(18.5,2.8,49.5,'総武線 南側ホーム ↑','#ffe6a3',.85);
point(31.5,12.4,49.5,'SOBU / EASTBOUND','#fff6b3',1);
for(let x=28;x<=36;x+=4)coin(x,10,49);

// 停車中の車両。実車のロゴ・特定形式を模写せず、色帯と窓によって路線を識別できる造形。
// 山手線の車両は上層の総武線デッキに触れない北・南の区間、総武線はホーム間の線路だけ。
// 地理・階段の物理ブロックには変更を加えず、乗降できない景観物として設置する。
function trainCars(axis,segments,lane,stripe,area){
 const floor=axis==='z'?7:11;
 for(const [a,b] of segments)for(let along=a;along<=b;along++){
  const transverse=axis==='z'?railX(along)+(lane==='west'?-2:1):(lane==='north'?41:45);
  const front=along===a||along===b,door=(along-a)%5===2;
  for(let i=0;i<2;i++){
   const x=axis==='z'?transverse+i:along,z=axis==='z'?along:transverse+i;
   for(let y=floor;y<=floor+3;y++){
    let mat=y===floor?'trainBody':y===floor+1?stripe:y===floor+2?'trainWindow':'trainRoof';
    if(door&&!front&&y===floor+2)mat='trainBody';
    if(front&&y===floor+1)mat='trainBody';
    if(front&&y===floor&&i===0)mat='cream';
    put(x,y,z,mat,area);
   }
  }
 }
}
// 2両ずつ、連結部に1ブロックの空間。側面に窓・銀色のドア、前面にライト。
trainCars('z',[[18,25],[27,36]],'west','trainGreen','train-yamanote');
trainCars('z',[[51,57],[59,64]],'east','trainGreen','train-yamanote');
trainCars('x',[[-42,-30],[-28,-16]],'north','trainYellow','train-sobu');
trainCars('x',[[9,21],[23,38]],'south','trainYellow','train-sobu');
point(railX(34)-2.12,9.35,34.5,'山手線 / YAMANOTE','#e4ffc1',.82);
point(railX(55)+3.12,9.35,55.5,'山手線 / YAMANOTE','#e4ffc1',.82);
point(-22.5,13.35,40.9,'総武線 / SOBU','#ffefad',.82);
point(30.5,13.35,47.1,'総武線 / SOBU','#ffefad',.82);

// ビル共通造形。道路側入口と小さな内装、反対側に抜けられる開口、色分けした庇。
function shop(spec){
 const {id,short,label,x1,x2,z1,z2,h=7,front='S',theme='red',wall='concrete',entry=null,back=true,kind='electronics'}=spec;
 const cx=Math.floor((x1+x2)/2),cz=Math.floor((z1+z2)/2);
 const door=entry??(front==='N'||front==='S'?cx:cz);
 const match=(x,z,y,opposite=false)=>{
  const dir=opposite?{N:'S',S:'N',W:'E',E:'W'}[front]:front;
  return y<3&&(dir==='S'?z===z2&&Math.abs(x-door)<=1:dir==='N'?z===z1&&Math.abs(x-door)<=1:dir==='W'?x===x1&&Math.abs(z-door)<=1:x===x2&&Math.abs(z-door)<=1);
 };
 for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++){
  const edge=x===x1||x===x2||z===z1||z===z2;
  if(edge)for(let y=0;y<h;y++)if(!match(x,z,y)&&!(back&&match(x,z,y,true))){
   const column=(x===x1||x===x2?z-z1:x-x1)%4===0;
   put(x,y,z,y===3||y===h-1?theme:!column&&y%4!==3?'glass':wall,id);
  }
  put(x,h,z,'silver',id);
 }
 const [sx,sz]=front==='S'?[door+.5,z2+1.09]:front==='N'?[door+.5,z1-.09]:front==='E'?[x2+1.09,door+.5]:[x1-.09,door+.5];
 point(sx,3.8,sz,label,['navy','dark','green','burgundy'].includes(theme)?'#f7f7ef':'#fff9d0');
 // 店内のカウンター・ディスプレイ。入り口から店奥のレジまで2幅以上の導線を確保。
 const wide=x2-x1,deep=z2-z1;
 if(wide>=7&&deep>=7){
  if(kind==='burger'||kind==='soba'){
   const zz=front==='N'?z2-2:z1+2,xx=x1+2;
   for(let x=xx;x<=Math.min(x2-2,xx+3);x++){put(x,0,zz,'wood',id);if(x%2===0)put(x,1,zz,'dark',id)}
   point(xx+2,1.9,zz+(front==='N'?-.1:1.1),'ORDER / レジ','#ffedac',.75);
   for(let z=z1+3;z<=z2-3;z+=3)for(let x=x2-3;x<=x2-2;x++)put(x,0,z,'tan',id);
  }else{
   for(let z=z1+2;z<=z2-2;z+=3)for(let x=x1+2;x<=x1+Math.min(3,wide-2);x++){
    put(x,0,z,'wood',id);put(x,1,z,(x+z)%2?'dark':theme,id)
   }
   if(x2-x1>=10)for(let z=z1+3;z<=z2-3;z+=4){put(x2-2,0,z,'cream',id);put(x2-2,1,z,'glassLight',id)}
  }
 }
 for(let x=cx-1;x<=cx+1;x++)if(!blockTable.has(key(x,0,cz))&&!blockTable.has(key(x,1,cz)))coin(x,0,cz);
 if(short)addLandmark(id,label,short,x1,x2,z1,z2,'#66778a');
}

// 中央通り両側の電気店・中古部品・裏路地。架空ショップを混ぜて店舗間を歩ける。
const shops=[
 {id:'parts-a',label:'PC パーツ / PARTS',x1:-50,x2:-45,z1:-55,z2:-45,h:10,front:'W',theme:'trimBlue'},
 {id:'retro-a',label:'RETRO PC',x1:-50,x2:-45,z1:-41,z2:-34,h:8,front:'W',theme:'burgundy'},
 {id:'camera-a',label:'CAMERA / 中古',x1:-50,x2:-45,z1:-29,z2:-20,h:11,front:'W',theme:'amber'},
 {id:'audio-a',label:'Hi-Fi SOUND',x1:-50,x2:-45,z1:-14,z2:-6,h:10,front:'W',theme:'navy'},
 {id:'belle',short:'TECH',label:'テックプラザ',x1:-64,x2:-59,z1:-14,z2:-6,h:13,front:'E',theme:'glassBlue'},
 {id:'arcade-a',label:'GAME STATION',x1:-64,x2:-59,z1:-29,z2:-21,h:9,front:'E',theme:'pink'},
 {id:'junk-a',label:'JUNK / 電子部品',x1:-64,x2:-59,z1:-41,z2:-34,h:7,front:'E',theme:'orange'},
 {id:'retro-b',label:'8bit REPAIR',x1:-64,x2:-59,z1:-55,z2:-45,h:8,front:'E',theme:'green'},
 {id:'electric-b',label:'ELECTRONICS',x1:-38,x2:-22,z1:-55,z2:-47,h:10,front:'S',theme:'amber'},
 {id:'bic-like',short:'家電',label:'電気街大型家電店',x1:-50,x2:-44,z1:5,z2:18,h:16,front:'W',theme:'red'},
 {id:'parts-b',label:'半導体・抵抗・工具',x1:-64,x2:-59,z1:5,z2:14,h:8,front:'E',theme:'green'},
 {id:'pc-a',label:'COMPUTER SHOP',x1:-64,x2:-59,z1:18,z2:28,h:12,front:'E',theme:'trimBlue'},
 {id:'world-a',label:'GADGET WORLD',x1:-50,x2:-44,z1:25,z2:32,h:8,front:'W',theme:'lilac'},
 {id:'soba',short:'そば',label:'富士そば風 / SOBA',x1:-50,x2:-44,z1:52,z2:59,h:6,front:'W',theme:'navy',kind:'soba',back:false},
 {id:'radio',short:'RADIO',label:'ラジオ会館風 電波・模型',x1:-41,x2:-26,z1:52,z2:59,h:18,front:'N',theme:'amber'},
 {id:'burger',short:'BURGER',label:'バーガーキング風 / BURGER',x1:53,x2:63,z1:52,z2:59,h:8,front:'E',theme:'burgundy',kind:'burger',back:false},
 {id:'conv',label:'CONVENIENCE',x1:31,x2:41,z1:-39,z2:-30,h:7,front:'W',theme:'green'},
 {id:'eastshops',label:'AKIBA CAFE / KARAOKE',x1:64,x2:65,z1:8,z2:24,h:9,front:'E',theme:'pink'},
 {id:'repair',label:'DIGITAL REPAIR',x1:32,x2:43,z1:-25,z2:-16,h:10,front:'W',theme:'trimBlue'},
 {id:'book-old',label:'古書・技術書',x1:46,x2:62,z1:-39,z2:-28,h:7,front:'S',theme:'ochre'},
 {id:'hotel-east',label:'CITY HOTEL',x1:46,x2:62,z1:-23,z2:-9,h:21,front:'S',theme:'navy'},
];
for(const s of shops)shop(s);

// 大型ビル：上部は都市の背景形状、地上のロビーや店舗は中に入れる。
function tower({id,label,short,x1,x2,z1,z2,h,theme='glassBlue',foot='S'}){
 shop({id,label,short,x1,x2,z1,z2,h:7,theme,front:foot,wall:'silver',back:true});
 for(let x=x1+1;x<x2;x++)for(let z=z1+1;z<z2;z++){
  if(x!==x1+1&&x!==x2-1&&z!==z1+1&&z!==z2-1)continue;
  for(let y=8;y<h;y++)put(x,y,z,y%5===2?'silver':((x+z)%5===0?'glassLight':'glassBlue'),id);
 }
 fill(x1+1,x2-1,h,z1+1,z2-1,'concrete',id);
 point((x1+x2)/2+.5,8.1,foot==='S'?z2+.1:z1-.1,label,'#f0fafb');
}
tower({id:'udx',label:'秋葉原UDX風',short:'UDX',x1:-38,x2:-19,z1:-42,z2:-7,h:44,foot:'S'});
tower({id:'daibiru',label:'ダイビル風',short:'DAI',x1:-39,x2:-24,z1:7,z2:19,h:36,foot:'S'});
tower({id:'fsi',label:'富士ソフト風 / IT PLAZA',short:'FS',x1:6,x2:21,z1:-39,z2:-6,h:47,foot:'S'});
// アキバブリッジ風歩道デッキ。駅前広場からUDX南側へつなぐ（階段は両端）。
for(let z=24;z>=-5;z--)for(let x=-23;x<=-19;x++){
 const y=z>20?24-z:z<0?z+5:4;
 if(y<0)continue;
 for(let yy=0;yy<=y;yy++)put(x,yy,z,yy===y?'tile':'concrete','skywalk');
 if(x===-23||x===-19)put(x,y+1,z,'rail','skywalk');
}
point(-20.5,7.2,12,'AKIBA BRIDGE','#e6f1ff',.85);

// 中央改札北側のハンバーガー店。実店舗のブランド画像は使わず、店舗名風の文字と食事席。
shop({id:'mcd',short:'FOOD',label:'マクドナルド風 / BURGERS',x1:3,x2:22,z1:7,z2:18,h:8,front:'S',theme:'red',kind:'burger',back:true});
// remm風ホテル：現実の受付階は6Fだが、ゲームでは2F相当を受付とする。
shop({id:'remm',short:'HOTEL',label:'レム風 / CITY HOTEL',x1:4,x2:25,z1:53,z2:61,h:26,front:'N',theme:'glassBlue',kind:'hotel',back:false});
for(let x=5;x<=24;x++)for(let z=54;z<=60;z++)if(!(x>=21&&z>=55&&z<=58))put(x,4,z,'tile','remm');
// 1Fから階段を進み受付のある2Fへ。
for(let dz=0;dz<4;dz++)for(let x=21;x<=23;x++)for(let y=0;y<=dz;y++)put(x,y,55+dz,'stair','remm');
for(let x=8;x<=14;x++)put(x,5,59,'wood','remm');
for(let x=10;x<=12;x++){put(x,6,59,'cream','remm');}
point(11.5,7.5,58.8,'2F FRONT / 受付','#e7f9ff',.9);
for(let x=9;x<=13;x+=2)coin(x,5,57);

// 量販店：実際に移動できる9フロア、1F入口→4Fオーディオ→7F旧書店風→8F飲食→9F展望。
// 実店舗の内装を複製せず、売場の品目を異なる色と棚の形状で表す。
const Y={x1:32,x2:62,z1:5,z2:35},yodo='akiba-mall';
const floorNames=[
 ['1F MOBILE / PC','trimBlue'],['2F PC PARTS / ACCESSORY','mint'],
 ['3F CAMERA / WATCH','pink'],['4F AUDIO / TV / MUSIC','navy'],
 ['5F HOME APPLIANCES','silver'],['6F GAME / TOYS','orange'],
 ['7F BOOKS / SPECIALTY','ochre'],['8F RESTAURANTS','red'],
 ['9F GOLF / SKY TERRACE','green']
];
const floorY=f=>f*5; // f=0 が1F。足の位置（床ブロックはfloorY-1）
const stairHole=(x,z,from)=>from>=0&&(from%2===0?x>=55&&x<=57&&z>=9&&z<=12:x>=59&&x<=61&&z>=10&&z<=13);
for(let f=0;f<9;f++){
 const base=floorY(f),[name,theme]=floorNames[f];
 if(f>0)for(let x=Y.x1;x<=Y.x2;x++)for(let z=Y.z1;z<=Y.z2;z++){
  if(!stairHole(x,z,f-1))put(x,base-1,z,f===6?'tan':'tile',yodo);
 }
 if(f===0)paint(Y.x1+1,Y.x2-1,Y.z1+1,Y.z2-1,'tile');
 for(let x=Y.x1;x<=Y.x2;x++)for(let z=Y.z1;z<=Y.z2;z++){
  const edge=x===Y.x1||x===Y.x2||z===Y.z1||z===Y.z2;if(!edge)continue;
  for(let j=0;j<4;j++){
   const entrance=f===0&&j<3&&((x===Y.x1&&z>=17&&z<=24)||(z===Y.z2&&x>=44&&x<=50)||(x===Y.x2&&z>=17&&z<=24));
   if(entrance)continue;
   if(f===8&&j>=2)continue; // 屋外展望部。低い安全柵。
   put(x,base+j,z,j===3?theme:j===1||j===2?'glassLight':'silver',yodo);
  }
 }
 // 階段は4段+上階の着地点。床穴と次階の別レーンにより頭上の干渉を回避。
 if(f<8)for(let i=0;i<4;i++){
  const z=f%2===0?9+i:13-i,xa=f%2===0?55:59;
  for(let x=xa;x<=xa+2;x++)for(let y=base;y<=base+i;y++)put(x,y,z,'stair',yodo);
 }
 point(53.5,base+2.6,16.5,name,'#ffffea',1);
 for(const [x,z] of [[36+f%3,15+f],[46+f%4,25+f%6],[52-f%3,30-f%5]])coin(x,base,z);
 // 9階の屋外練習スペースは開放的に、8階の飲食フロアはテーブル島に。
 if(f===8){
  for(let x=35;x<=48;x++)for(let z=21;z<=31;z++)put(x,base-1,z,'grass',yodo);
  for(let i=0;i<4;i++){put(38+i*3,base,27,'white',yodo);put(38+i*3,base+1,27,'green',yodo)}
  point(44.5,base+2.5,20,'GOLF / VIEW DECK','#eefade',1);
 }else if(f===7){
  for(let x=37;x<=50;x+=4)for(let z=15;z<=29;z+=5){put(x,base,z,'wood',yodo);put(x+1,base,z,'wood',yodo)}
  for(let z=18;z<=26;z++){put(34,base,z,'cream',yodo);if(z%3===0)put(34,base+1,z,'dark',yodo)}
 }else if(f===6){
  // 旧有隣堂7Fに着想を得た架空書店。通路幅3、背表紙を4色で表現。
  for(let x=36;x<=48;x+=4)for(let z=10;z<=29;z++)if(z<=17||z>=22){
   put(x,base,z,'wood',yodo);put(x,base+1,z,'book'+String(1+((x+z)%4)),yodo);
  }
  point(42.5,base+2.9,20.2,'BOOKS / 懐かしの書店','#fff3cf',1);
  for(let x=37;x<=45;x+=4)coin(x,base,20);
 }else{
  // 広い通路を挟んだ展示島。TV・モニタ・カメラ・ゲーム機を色／高さで区別。
  for(let x=36;x<=48;x+=4)for(let z=10;z<=30;z+=5){
   put(x,base,z,'cream',yodo);put(x+1,base,z,'cream',yodo);
   const m=f===3?'black':f===2?'dark':f===5?'pink':theme;
   put(x,base+1,z,m,yodo);if(f===3||f===4)put(x+1,base+1,z,m,yodo);
  }
 }
}
point(31.8,3.7,20.5,'ヨドバシAkiba風 / ELECTRONICS','#fff6cc',1.1);
point(47.5,3.7,35.2,'ELECTRONICS / 1–9F','#fff6cc',1.1);
point(62.2,3.7,20.5,'ELECTRONICS / EAST ENTRANCE','#fff6cc',.9);
point(58.5,2.7,16,'階段 / STAIRS','#ffde7a',.8);
addLandmark(yodo,'ヨドバシAkiba風 9階建て','YODO',Y.x1,Y.x2,Y.z1,Y.z2,'#598591');

// 樹木・ベンチ・小広場。店舗や路地を塞がない。
function tree(x,z){
 for(let y=0;y<3;y++)put(x,y,z,'trunk','park');
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)put(x+dx,3,z+dz,'leaf','park');put(x,4,z,'leaf','park');
}
paint(32,62,-55,-47,'grass');
for(const [x,z] of [[34,-51],[43,-51],[52,-51],[60,-51],[-31,30],[-21,30],[24,30],[-60,34]])tree(x,z);
for(const [x,z] of [[-31,32],[-24,32],[20,26],[40,-49],[53,-49]])for(let dx=0;dx<=2;dx++)put(x+dx,0,z,'wood','park');
point(48,3,-52,'練塀町ポケット公園','#e4f5da',.75);
addLandmark('pocketpark','練塀町ポケット公園','PARK',32,62,-55,-47,'#45794c');

// 地区西縁に4×4の40区画を設ける。街路・電気街の既存構造と干渉しない。
const plots=[];
for(let z=-77;z<=37;z+=6)for(let x=-78;x<=-72;x+=6)if(plots.length<40)plots.push({x,z});
for(const p of plots){paint(p.x,p.x+3,p.z,p.z+3,'grass');}
point(-70.5,3,-2,'PLAYER BUILD DISTRICT','#bdf4ee',.9);
addLandmark('development','プレイヤー建築区','BUILD',-79,-68,-78,41,'#466d71');

// 平地に12個のジャンプ台。店内には置かず、主要ルートの途中で別エリアに跳べる。
const padSpec=[
 [-54,-71,0,1],[-54,-38,0,1],[-54,11,0,-1],[-54,30,0,-1],
 [-35,27,1,0],[-22,33,1,0],[1,29,1,0],[28,30,0,-1],
 [27,-31,0,1],[69,-39,0,1],[69,26,0,-1],[69,56,0,-1],
];
const trampolines=padSpec.map(([x,z,dx,dz],i)=>({id:'trampoline'+i,x:x+.5,y:0,z:z+.5,kind:'trampoline',dx,dz}));
const approaches=[[-54,-8],[-54,28],[-39,36],[-19,35],[9,36],[28,20],[63,36],[27,-10],[69,35],[15,51],[52,50],[-47,51]];
// Coin slots with two clear standing blocks and actual floor support, for host's
// vertical-aware scatter. Do not accidentally embed a reward in a shelf.
const validCoin=c=>{
 const x=Math.floor(c.x),z=Math.floor(c.z),y=Math.floor(c.y);
 return !blockTable.has(key(x,y,z))&&!blockTable.has(key(x,y+1,z))&&(y===0?!riverCell(x,z):blockTable.has(key(x,y-1,z)));
};
const validCoins=coinSpots.filter(validCoin);
export const AKIBA_MAP=Object.freeze({id:'akiba',label:'秋葉原 / 電気街',blocks:Object.freeze([...blockTable.values()]),landmarks:Object.freeze(landmarks),trampolines:Object.freeze(trampolines),riverCell,riverDepth:5,riverDepthAt:(x,z)=>riverCell(x,z)?5:0,stairsAt:(x,y,z)=>blockTable.get(key(x,y,z))?.material==='stair',plots:Object.freeze(plots),approaches:Object.freeze(approaches),coinSpots:Object.freeze(validCoins),signs:Object.freeze(signs),groundColor:(x,z)=>groundTable.get(keyXZ(x,z))||null,worldNote:'現実の秋葉原の道路・鉄道・主な施設の位置関係を縮尺圧縮したゲーム用の独自マップ。店舗・ホテルの内部、7F書店、2F受付は独自の演出です。'});
export const AKIBA_FLOOR_NAMES=Object.freeze(floorNames.map(v=>v[0]));
