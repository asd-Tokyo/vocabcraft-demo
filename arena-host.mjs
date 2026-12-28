import {parseArenaCSV,initialGame,stepClock,applyAction,sortedPlayers,totalScore,buildBonus,escapeCSV,shuffle,MAX} from './arena-core.mjs?v=16';
import {validNickname} from './arena-expansion.mjs?v=16';
import {firebase,access,roomCode,grantTeacher,revokeTeacher} from './arena-network.mjs?v=16';
const $=id=>document.getElementById(id),say=s=>$('msg').textContent=s;
let f,r,code='',members={},positions={},requests={},game=null,sessions={},deck=[],source=[],subs=[],timer=null,busy=false,stopRequested=false,ticking=false,unlocked=false,resultSaved=false;
const ready=fetch('arena-sample.csv?v=16').then(r=>{if(!r.ok)throw Error('サンプルCSVを取得できません');return r.text()}).then(s=>{source=parseArenaCSV(s);showDeck('標準問題')}).catch(e=>say(e.message));
const showDeck=name=>$('deckInfo').textContent=name+'：'+source.length+'問';
const copy=x=>JSON.parse(JSON.stringify(x));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function render(){
 const finished=game?.status==='finished';$('resultSaveNotice').hidden=!finished;$('resultSaveNotice').textContent=finished?(resultSaved?'成績CSVのダウンロードを開始しました。ファイルを確認してからルームを削除してください。':'大会終了：ルーム削除やタブを閉じる前に「成績CSV保存」を押してください。'):'';$('download').disabled=!game;$('download').classList.toggle('saveRecommended',finished&&!resultSaved);
 $('count').textContent=Object.keys(members).length;$('roster').replaceChildren(...Object.values(members).map(m=>{let el=document.createElement('span');el.textContent=m.name;return el}));
 $('start').disabled=busy||!!game||!Object.keys(members).length||!source.length;$('stop').disabled=busy||game?.status!=='playing';$('delete').disabled=busy||game?.status==='playing';$('import').disabled=busy||!!game;$('lockTeacher').disabled=busy||!!code;
 if(game){$('remaining').textContent=Object.keys(game.coins||{}).length;$('generation').textContent=game.generation;let sec=game.status==='finished'?0:Math.max(0,Math.ceil((game.end-f.now())/1000));$('time').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
 const rows=sortedPlayers(game?.players,game?.rankMode).map(([id,p],i)=>{const row=document.createElement('tr');for(const v of [i+1,p.name,totalScore(p),p.earned,p.quizEarned||0,p.fieldEarned||0,buildBonus(p),p.coins,p.correct+' / '+p.attempts,p.picked,p.built,p.removed,p.treasures||0,p.mined||0,p.streak||0]){let cell=document.createElement('td');cell.textContent=v;row.append(cell)}return row});$('ranks').replaceChildren(...rows)
}
function updatePositions(v){const next=v||{},result={};for(const [uid,pos] of Object.entries(next)){const old=positions[uid],dx=old?pos.x-old.x:0,dz=old?pos.z-old.z:0,n=Math.hypot(dx,dz);result[uid]={...pos,...(n>.12?{hx:dx/n,hz:dz/n}:old&&Number.isFinite(old.hx)?{hx:old.hx,hz:old.hz}:{})}}positions=result}
function watch(p,fn){subs.push(r.watch(p,fn,e=>say('同期エラー：'+e.message)))}
async function create(){
 if(!unlocked)throw Error('教員パスワードが必要です');await ready;f=await firebase();const candidate=roomCode(),candidateRef=access(f,candidate),now=f.now();try{await candidateRef.set('meta',{owner:f.uid,created:now,expires:now+7200000,open:true})}catch(e){if(String(e.message).toLowerCase().includes('permission')){unlocked=false;showLocked('認証の有効期限が切れました。再入力してください。');}throw e}code=candidate;r=candidateRef;
 // Demo rooms end if the host disconnects; erase their transient learning records.
 try{await f.d.onDisconnect(r.ref('')).remove()}catch(err){await r.remove('');code='';r=null;throw Error('データ削除の準備ができなかったためルームを終了しました。')}
 $('room').hidden=false;$('code').textContent=code;$('studentLink').href='arena.html?v=16&room='+code;$('create').disabled=true;
 watch('members',v=>{members=v||{};render()});watch('positions',updatePositions);watch('requests',v=>requests=v||{});say('ルームを作成しました。');timer=setInterval(tick,150);
}
async function start(){
 const m=await r.get('members')||{};if(!Object.keys(m).length||Object.keys(m).length>MAX)throw Error('参加人数は1〜40人です。');
 if(!source.length)throw Error('問題CSVを準備してください');
 if(Object.values(m).some(v=>!validNickname(v.name)))throw Error('ニックネームは英字から始まる半角英数字（1〜18文字）の仮名にしてください。');
 const custom=$('explore').value==='free',seconds=Number(custom?$('customExplore').value:$('explore').value);
 if(custom&&($('customExplore').value===''||!Number.isInteger(seconds)||seconds<0||seconds>300||(seconds>0&&seconds<10)))throw Error('自由設定は0（無制限）または10〜300秒です。');
 const blueCount=Number($('blueCount').value),redCount=Number($('redCount').value);if($('monsterEnabled').value==='on'&&blueCount+redCount>4)throw Error('青鬼と赤鬼は合計4体までです。');
 deck=shuffle(source);const next=initialGame(m,f.now(),{minutes:Number($('minutes').value),batchSize:Number($('batch').value),exploreMs:seconds*1000,manualReturn:$('returnMode').value==='manual',quizStartMode:$('quizStartMode').value,rankMode:$('rankMode').value,expansion:true,worldVersion:2,encounters:true,freezeEnabled:$('freezeEnabled').value==='on',monsterEnabled:$('monsterEnabled').value==='on',blueCount,redCount,duelEnabled:$('duelEnabled').value==='on',shopEnabled:$('shopEnabled').value==='on',eventsEnabled:$('eventsEnabled').value==='on',sabotage:$('sabotage').value==='on'});
 await r.update({'meta/open':false,game:next,'private/deck':deck});game=next;members=m;sessions={};resultSaved=false;say('大会開始！');render()
}
function diff(old,next,oldS,nextS){
 const out={};for(const k of ['status','generation','lootWave','nextLoot','event','eventIndex','nextEvent'])if(!eq(old[k],next[k]))out['game/'+k]=next[k]??null;
 if(!eq(old.encounter,next.encounter)){const a=old.encounter||{},b=next.encounter||{};
  for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(!eq(a[k],b[k])){if(k==='monsters'){for(const id of new Set([...Object.keys(a[k]||{}),...Object.keys(b[k]||{})]))if(!eq(a[k]?.[id],b[k]?.[id]))out['game/encounter/monsters/'+id]=b[k]?.[id]??null}else out['game/encounter/'+k]=b[k]??null;}
 }
 for(const [id,p] of Object.entries(next.players))if(!eq(old.players[id],p))out['game/players/'+id]=p;
 for(const key of ['coins','blocks','holes','loot','barriers']){let a=old[key]||{},b=next[key]||{};if(key==='coins'&&old.generation!==next.generation){out['game/coins']=b;continue}for(const id of new Set([...Object.keys(a),...Object.keys(b)]))if(!eq(a[id],b[id]))out['game/'+key+'/'+id]=b[id]??null}
 for(const id of new Set([...Object.keys(oldS),...Object.keys(nextS)]))if(!eq(oldS[id]??null,nextS[id]??null))out['sessions/'+id]=nextS[id]??null;return out
}
async function tick(){
 if(ticking||busy||!game||game.status!=='playing'){if(game&&!busy)render();return}ticking=true;
 try{let now=f.now(),next=copy(game),q=copy(sessions);next.coins??={};next.blocks??={};next.holes??={};
 // All claims ordered and applied by a single teacher queue. A coin or block can
 // only be consumed once in this authoritative snapshot.
 const list=Object.entries(requests).filter(([uid,a])=>a?.seq===next.players[uid]?.ack+1).sort((a,b)=>a[1].at-b[1].at||a[0].localeCompare(b[0]));
 for(const [uid,req] of list)applyAction(next,q,deck,uid,req,positions[uid],now,Math.random,positions);
 if(stopRequested){next.status='finished';for(const id of Object.keys(q))q[id]=null;stopRequested=false}else stepClock(next,q,deck,now,positions);
 const updates=diff(game,next,sessions,q);if(Object.keys(updates).length){await r.update(updates);game=next;sessions=q}
 if(game.status==='finished')say('大会終了。先に成績CSVを保存してください。');render()
 }catch(e){say('同期エラー：'+e.message)}finally{ticking=false}
}
function run(id,fn){$(id).onclick=async()=>{if(busy)return;busy=true;$(id).disabled=true;try{await fn()}catch(e){say(e.message)}finally{busy=false;render();if(!code)$('create').disabled=!unlocked}}}
const authMsg=s=>{ $('authMsg').textContent=s };
function showLocked(message=''){unlocked=false;$('teacherAuth').hidden=false;$('teacherTools').hidden=true;$('create').disabled=true;$('teacherPassword').value='';authMsg(message)}
$('teacherPassword').addEventListener('input',e=>e.target.value=e.target.value.replace(/[^0-9]/g,'').slice(0,5));
$('teacherLogin').onsubmit=async e=>{e.preventDefault();if(busy)return;const password=$('teacherPassword').value;if(!/^[0-9]{5}$/.test(password)){authMsg('半角数字5桁を入力してください。');return}busy=true;$('unlockTeacher').disabled=true;authMsg('認証中…');try{f=await firebase();await grantTeacher(f,password);unlocked=true;$('teacherPassword').value='';$('teacherAuth').hidden=true;$('teacherTools').hidden=false;$('create').disabled=false;say('認証しました。');}catch(err){authMsg(String(err?.message).toLowerCase().includes('permission')?'パスワードが違います。':'認証できませんでした。公開版Firebaseの準備・通信環境を確認してください。');$('teacherPassword').value='';$('teacherPassword').focus()}finally{busy=false;$('unlockTeacher').disabled=false;render()}};
$('lockTeacher').onclick=async()=>{if(code||busy)return;busy=true;try{await revokeTeacher(f);showLocked('ロックしました。')}catch(e){say('ロックできませんでした。通信を確認してください。')}finally{busy=false;render()}};
run('create',create);run('start',start);run('import',async()=>{if(game)throw Error('大会開始前に読み込んでください');const file=$('csv').files[0];if(!file||file.size>300000)throw Error('300KB以内のCSVを選択してください');source=parseArenaCSV(await file.text());if(source.length>300){source=[];showDeck('問題上限超過');throw Error('公開デモでは300問まで取り込めます')}showDeck(file.name);say('CSVを読み込みました')});
$('stop').onclick=()=>{stopRequested=true;$('stop').disabled=true;tick()};
$('copy').onclick=async()=>{await navigator.clipboard.writeText($('studentLink').href);say('生徒用URLをコピーしました')};
$('download').onclick=()=>{const rows=[['順位','ニックネーム','総合得点','累計獲得','クイズ獲得','探索獲得','建築点','所持','正解数','回答数','拾ったコイン数','現存建築数','相手撤去数','宝箱','鉱脈','連続正解'],...sortedPlayers(game?.players,game?.rankMode).map(([uid,p],i)=>[i+1,p.name,totalScore(p),p.earned,p.quizEarned||0,p.fieldEarned||0,buildBonus(p),p.coins,p.correct,p.attempts,p.picked,p.built,p.removed,p.treasures||0,p.mined||0,p.streak||0])];const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.map(escapeCSV).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='VocabCraft_Arena_'+code+'.csv';a.click();if(game?.status==='finished'){resultSaved=true;render()}setTimeout(()=>URL.revokeObjectURL(url),5000)};
run('delete',async()=>{if(game?.status==='playing')throw Error('先に大会を終了してください');if(!confirm(game?.status==='finished'&&!resultSaved?'成績CSVをまだ保存していません。このルームと成績データを削除しますか？':'このルームと成績データを削除しますか？'))return;await r.remove('');await f.d.onDisconnect(r.ref('')).cancel().catch(()=>{});clearInterval(timer);for(const unsub of subs)unsub();subs=[];game=null;resultSaved=false;sessions={};requests={};positions={};members={};code='';$('room').hidden=true;say('ルームを削除しました。')});
$('explore').onchange=()=>{const custom=$('explore').value==='free';$('customExploreLabel').hidden=!custom;$('quizStartMode').disabled=custom&&Number($('customExplore').value)===0};$('customExplore').oninput=()=>$('explore').onchange();$('explore').onchange();
function updateMonsterCounts(){const enabled=$('monsterEnabled').value==='on',sum=Number($('blueCount').value)+Number($('redCount').value);$('blueCount').disabled=!enabled;$('redCount').disabled=!enabled;if(enabled&&sum>4)say('青鬼・赤鬼は合計4体までにしてください。');else if($('msg').textContent.includes('合計4体'))say('');}
$('monsterEnabled').onchange=updateMonsterCounts;$('blueCount').onchange=updateMonsterCounts;$('redCount').onchange=updateMonsterCounts;updateMonsterCounts();
window.addEventListener('beforeunload',e=>{if(game?.status==='finished'&&!resultSaved){e.preventDefault();e.returnValue=''}});
await ready;render()
