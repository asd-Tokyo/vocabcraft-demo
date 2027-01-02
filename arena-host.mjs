import {parseArenaCSV,initialGame,stepClock,applyAction,sortedPlayers,totalScore,buildBonus,escapeCSV,shuffle,MAX} from './arena-core.mjs?v=36station';
import {validNickname} from './arena-expansion.mjs?v=36station';
import {firebase,access,roomCode,grantTeacher,revokeTeacher} from './arena-network.mjs?v=31';
const $=id=>document.getElementById(id),say=s=>$('msg').textContent=s;
let f,r,code='',members={},positions={},requests={},game=null,sessions={},deck=[],source=[],subs=[],timer=null,busy=false,stopRequested=false,ticking=false,unlocked=false,resultSaved=false,deckError='',importTouched=false,defaultSource=[],membersLoaded=false,starting=false;
const ready=fetch('arena-sample.csv?v=31').then(r=>{if(!r.ok)throw Error('サンプルCSVを取得できません');return r.text()}).then(s=>{defaultSource=parseArenaCSV(s);if(!importTouched){source=defaultSource;showDeck('標準問題')}}).catch(e=>{if(!importTouched){deckError=e.message;$('deckInfo').textContent='標準問題の読込失敗：'+deckError;say(deckError)}});
const showDeck=name=>$('deckInfo').textContent=name+'：'+source.length+'問';
const copy=x=>JSON.parse(JSON.stringify(x));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function duplicateRoster(roster){const seen=new Map();for(const m of Object.values(roster)){const key=m.name.toLowerCase();if(seen.has(key))return 'ニックネームが重複しています：'+seen.get(key)+' / '+m.name+'。ログイン名をクリックして退出させ、別の名前・番号で再参加してください。';seen.set(key,m.name)}return ''}
function startReason({unlocked,code,busy,game,members,source,deckError,membersLoaded}){
 if(!unlocked)return '教員パスワードを入力してください。';
 if(!code)return '先に「新しいルームを作成」を押してください。';
 if(game)return game.status==='playing'?'大会は開始済みです。':'大会終了。次回はルームを削除して新しく作成してください。';
 if(busy)return '処理中です…';
 if(deckError)return 'CSVの読み込みに失敗：'+deckError+'。正しいCSVを読み込むか「標準問題に戻す」を選んでください。';
 if(!source.length)return '問題CSVを読み込んでください。';
 if(!membersLoaded)return '参加者一覧を同期中です…';
 const roster=Object.values(members);
 if(!roster.length)return '参加者0人：生徒用URLまたはルームコードを共有し、最低1人の参加を待ってください。参加すると開始ボタンが有効になります。';
 if(roster.length>MAX)return '参加上限は40人です。新しいルームで40人以内にしてください。';
 if(roster.some(v=>!validNickname(v.name)))return 'ニックネーム形式が正しくありません。ログイン名をクリックして退出させ、正しい名前で再参加をお願いします。';
 return duplicateRoster(members);
}
function render(){
 $('mapId').disabled=!!game||busy;if(game)$('mapId').value=game.mapId||'normal';
 const finished=game?.status==='finished';$('resultSaveNotice').hidden=!finished;$('resultSaveNotice').textContent=finished?(resultSaved?'成績CSVのダウンロードを開始しました。ファイルを確認してからルームを削除してください。':'大会終了：ルーム削除やタブを閉じる前に「成績CSV保存」を押してください。'):'';$('download').disabled=!game;$('download').classList.toggle('saveRecommended',finished&&!resultSaved);
 $('count').textContent=Object.keys(members).length;const canEject=unlocked&&!!code&&!game&&!busy&&membersLoaded;
 $('rosterHint').textContent=game?'大会開始後は参加者の退出操作はできません。':'大会開始前はログイン名をクリックして退出させられます。正しい名前で再参加できます。';
 $('roster').replaceChildren(...Object.entries(members).map(([uid,m])=>{const el=document.createElement('button');el.type='button';el.textContent=m.name;el.title=canEject?'この参加者を退出させる':'';el.disabled=!canEject;el.onclick=()=>ejectMember(uid,m);return el}));
 const reason=startReason({unlocked,code,busy,game,members,source,deckError,membersLoaded});$('start').disabled=Boolean(reason);$('startStatus').textContent=reason||('準備完了：'+Object.keys(members).length+'人・'+source.length+'問。大会を開始できます。');$('startStatus').classList.toggle('readyStatus',!reason);$('useStandard').disabled=busy||!!game;$('stop').disabled=busy||stopRequested||game?.status!=='playing';$('delete').disabled=busy||game?.status==='playing';$('import').disabled=busy||!!game;$('lockTeacher').disabled=busy||!!code;$('effectsEnabled').disabled=!!game||busy;$('bgmEnabled').disabled=!!game||busy;
 if(game){$('remaining').textContent=Object.keys(game.coins||{}).length;$('generation').textContent=game.generation;let sec=game.status==='finished'?0:Math.max(0,Math.ceil((game.end-f.now())/1000));$('time').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
 const rows=sortedPlayers(game?.players,game?.rankMode).map(([id,p],i)=>{const row=document.createElement('tr');for(const v of [i+1,p.name,totalScore(p),p.earned,p.quizEarned||0,p.fieldEarned||0,buildBonus(p),p.coins,p.correct+' / '+p.attempts,p.picked,p.built,p.removed,p.treasures||0,p.mined||0,p.streak||0]){let cell=document.createElement('td');cell.textContent=v;row.append(cell)}return row});$('ranks').replaceChildren(...rows)
}
function updatePositions(v){const next=v||{},result={};for(const [uid,pos] of Object.entries(next)){const old=positions[uid],dx=old?pos.x-old.x:0,dz=old?pos.z-old.z:0,n=Math.hypot(dx,dz);result[uid]={...pos,...(n>.12?{hx:dx/n,hz:dz/n,headingAt:pos.at}:old&&Number.isFinite(old.hx)?{hx:old.hx,hz:old.hz,headingAt:old.headingAt}:{})}}positions=result}
function watch(p,fn){subs.push(r.watch(p,fn,e=>say('同期エラー：'+e.message)))}
function lobbyRosterData(members){const sorted=Object.entries(members).sort((a,b)=>a[1].joined-b[1].joined||a[0].localeCompare(b[0]));const names={};for(const [i,[,m]] of sorted.slice(0,MAX).entries())names['p'+String(i).padStart(2,'0')]=String(m.name).slice(0,18)||'参加者';return {count:sorted.length,...(sorted.length?{names}:{})}}
function publishLobbyRoster(){if(!r||!code||game||starting)return;const scope=code;return r.set('lobbyRoster',lobbyRosterData(members)).catch(e=>{if(code===scope&&!game&&!starting)say('参加者一覧の同期エラー：'+e.message)})}

async function create(){
 if(!unlocked)throw Error('教員パスワードが必要です');await ready;f=await firebase();const candidate=roomCode(),candidateRef=access(f,candidate),now=f.now();try{await candidateRef.set('meta',{owner:f.uid,created:now,expires:now+7200000,open:true})}catch(e){if(String(e.message).toLowerCase().includes('permission')){unlocked=false;showLocked('認証の有効期限が切れました。再入力してください。');}throw e}code=candidate;r=candidateRef;
 // Demo rooms end if the host disconnects; erase their transient learning records.
 try{await f.d.onDisconnect(r.ref('')).remove()}catch(err){await r.remove('');code='';r=null;throw Error('データ削除の準備ができなかったためルームを終了しました。')}
 $('room').hidden=false;$('code').textContent=code;$('studentLink').href='arena.html?v=36station&room='+code;$('create').disabled=true;
 membersLoaded=false;watch('members',v=>{members=v||{};membersLoaded=true;render();publishLobbyRoster()});watch('positions',updatePositions);watch('requests',v=>requests=v||{});say('ルームを作成しました。');timer=setInterval(tick,150);
}
async function ejectMember(uid,expected){
 if(!unlocked||!code||!r||busy||game||!membersLoaded||!members[uid]||!eq(members[uid],expected))return;
 if(!confirm('「'+expected.name+'」をルームから退出させますか？ 正しい名前で再参加できます。'))return;
 busy=true;render();try{
  const [meta,latest]=await Promise.all([r.get('meta'),r.get('members/'+uid)]);
  if(!meta?.open||meta.owner!==f.uid||game||!eq(latest,expected))throw Error('参加状態が変わりました。最新の一覧から操作してください。');
  await r.remove('members/'+uid);say('「'+expected.name+'」を退出させました。');
 }catch(e){say('退出できませんでした：'+e.message)}finally{busy=false;render()}
}
async function start(){
 if(!unlocked||!code||!r||game)throw Error('新しいルームを作成してから開始してください。');
 if(deckError)throw Error('CSVの読み込みエラーを解消してください。');
 let m=await r.get('members')||{};if(!Object.keys(m).length)throw Error('参加者が0人です。生徒用URLを共有して最低1人の参加を待ってください。');if(Object.keys(m).length>MAX)throw Error('参加人数は1〜40人です。');
 if(!source.length)throw Error('問題CSVを準備してください');const duplicate=duplicateRoster(m);if(duplicate)throw Error(duplicate);
 if(Object.values(m).some(v=>!validNickname(v.name)))throw Error('ニックネームは英字から始まる半角英数字（1〜18文字）の仮名にしてください。');
 const minutes=Number($('minutes').value);if(![5,7,10,15,20,25].includes(minutes))throw Error('大会時間は5・7・10・15・20・25分から選んでください。');
 const custom=$('explore').value==='free',seconds=Number(custom?$('customExplore').value:$('explore').value);
 if(custom&&($('customExplore').value===''||!Number.isInteger(seconds)||seconds<0||seconds>300||(seconds>0&&seconds<10)))throw Error('自由設定は0（無制限）または10〜300秒です。');
 const blueCount=Number($('blueCount').value),redCount=Number($('redCount').value);if($('monsterEnabled').value==='on'&&blueCount+redCount>4)throw Error('青鬼と赤鬼は合計4体までです。');
 // Seal admission before reading the final roster. If a participant joins between the
 // initial check and this write, the final snapshot includes them.
 starting=true;try{const existing=await r.get('game');if(existing){const stored=await r.get('private/deck');if(Array.isArray(stored)&&stored.length)deck=stored;game=existing;sessions=await r.get('sessions')||{};members=m;resultSaved=false;say('大会の開始状態を同期しました。');render();return}await r.update({'meta/open':false});
 m=await r.get('members')||{};if(!Object.keys(m).length||Object.keys(m).length>MAX)throw Error('参加人数は1〜40人です。');
 if(Object.values(m).some(v=>!validNickname(v.name)))throw Error('ニックネーム形式を確認してください。');const latestDuplicate=duplicateRoster(m);if(latestDuplicate)throw Error(latestDuplicate);
 deck=shuffle(source);const next=initialGame(m,f.now(),{minutes,effectsEnabled:$('effectsEnabled').value==='on',bgmEnabled:$('bgmEnabled').value==='on',batchSize:Number($('batch').value),exploreMs:seconds*1000,manualReturn:$('returnMode').value==='manual',quizStartMode:$('quizStartMode').value,rankMode:$('rankMode').value,expansion:true,worldVersion:2,mapId:$('mapId').value||'normal',encounters:true,freezeEnabled:$('freezeEnabled').value==='on',monsterEnabled:$('monsterEnabled').value==='on',monsterInterval:Number($('monsterInterval').value)*1000,blueCount,redCount,duelEnabled:$('duelEnabled').value==='on',shopEnabled:$('shopEnabled').value==='on',eventsEnabled:$('eventsEnabled').value==='on',sabotage:$('sabotage').value==='on'});
 await r.update({'meta/open':false,game:next,'private/deck':deck,lobbyRoster:null});game=next;members=m;sessions={};resultSaved=false;stopRequested=false;say('大会開始！');render()
 }catch(e){try{const remote=await r.get('game');if(remote){const stored=await r.get('private/deck');if(Array.isArray(stored)&&stored.length)deck=stored;game=remote;members=m;sessions=await r.get('sessions')||{};resultSaved=false;say('大会の開始状態を同期しました。');render();return}await r.update({'meta/open':true})}catch(syncError){throw Error('開始状態を確認できません。通信状態を確認してから再試行してください：'+syncError.message)}throw e}finally{starting=false;if(!game)publishLobbyRoster()}
}
function diff(old,next,oldS,nextS){
 const out={};for(const k of ['status','generation','terrainRevision','lootWave','nextLoot','event','eventIndex','nextEvent'])if(!eq(old[k],next[k]))out['game/'+k]=next[k]??null;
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
 if(stopRequested){next.status='finished';for(const id of Object.keys(q))q[id]=null}else stepClock(next,q,deck,now,positions);
 const updates=diff(game,next,sessions,q);if(Object.keys(updates).length){await r.update(updates);game=next;sessions=q}
 if(game.status==='finished'){stopRequested=false;say('大会終了。先に成績CSVを保存してください。')}render()
 }catch(e){say('同期エラー：'+e.message)}finally{ticking=false}
}
function run(id,fn){$(id).onclick=async()=>{if(busy)return;busy=true;$(id).disabled=true;try{await fn()}catch(e){say(e.message)}finally{busy=false;render();if(!code)$('create').disabled=!unlocked}}}
const authMsg=s=>{ $('authMsg').textContent=s };
function showLocked(message=''){unlocked=false;$('teacherAuth').hidden=false;$('teacherTools').hidden=true;$('create').disabled=true;$('teacherPassword').value='';authMsg(message)}
$('teacherPassword').addEventListener('input',e=>e.target.value=e.target.value.replace(/[^0-9]/g,'').slice(0,5));
$('teacherLogin').onsubmit=async e=>{e.preventDefault();if(busy)return;const password=$('teacherPassword').value;if(!/^[0-9]{5}$/.test(password)){authMsg('半角数字5桁を入力してください。');return}busy=true;$('unlockTeacher').disabled=true;authMsg('認証中…');try{f=await firebase();await grantTeacher(f,password);unlocked=true;$('teacherPassword').value='';$('teacherAuth').hidden=true;$('teacherTools').hidden=false;$('create').disabled=false;say('認証しました。');}catch(err){authMsg(String(err?.message).toLowerCase().includes('permission')?'パスワードが違います。':'認証できませんでした。公開版Firebaseの準備・通信環境を確認してください。');$('teacherPassword').value='';$('teacherPassword').focus()}finally{busy=false;$('unlockTeacher').disabled=false;render()}};
$('lockTeacher').onclick=async()=>{if(code||busy)return;busy=true;try{await revokeTeacher(f);showLocked('ロックしました。')}catch(e){say('ロックできませんでした。通信を確認してください。')}finally{busy=false;render()}};
run('create',create);run('start',start);run('import',async()=>{if(game)throw Error('大会開始前に読み込んでください');importTouched=true;try{const file=$('csv').files[0];if(!file||file.size>300000)throw Error('300KB以内のCSVを選択してください');const parsed=parseArenaCSV(await file.text());source=parsed;deckError='';showDeck(file.name);say('CSVを読み込みました（'+source.length+'問）')}catch(e){deckError=e.message;$('deckInfo').textContent='CSV読込失敗：'+deckError;throw e}});
run('useStandard',async()=>{importTouched=true;await ready;if(!defaultSource.length){deckError='標準問題を取得できません';$('deckInfo').textContent=deckError;throw Error(deckError)}source=defaultSource;deckError='';$('csv').value='';showDeck('標準問題');say('標準問題に戻しました')});
$('stop').onclick=()=>{stopRequested=true;$('stop').disabled=true;say('大会終了処理中…');tick()};
$('copy').onclick=async()=>{await navigator.clipboard.writeText($('studentLink').href);say('生徒用URLをコピーしました')};
$('download').onclick=()=>{const rows=[['順位','ニックネーム','総合得点','累計獲得','クイズ獲得','探索獲得','建築点','所持','正解数','回答数','拾ったコイン数','現存建築数','相手撤去数','宝箱','鉱脈','連続正解'],...sortedPlayers(game?.players,game?.rankMode).map(([uid,p],i)=>[i+1,p.name,totalScore(p),p.earned,p.quizEarned||0,p.fieldEarned||0,buildBonus(p),p.coins,p.correct,p.attempts,p.picked,p.built,p.removed,p.treasures||0,p.mined||0,p.streak||0])];const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.map(escapeCSV).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='VocabCraft_Arena_'+code+'.csv';a.click();if(game?.status==='finished'){resultSaved=true;render()}setTimeout(()=>URL.revokeObjectURL(url),5000)};
run('delete',async()=>{if(game?.status==='playing')throw Error('先に大会を終了してください');if(!confirm(game?.status==='finished'&&!resultSaved?'成績CSVをまだ保存していません。このルームと成績データを削除しますか？':'このルームと成績データを削除しますか？'))return;await r.remove('');await f.d.onDisconnect(r.ref('')).cancel().catch(()=>{});clearInterval(timer);for(const unsub of subs)unsub();subs=[];game=null;resultSaved=false;stopRequested=false;starting=false;sessions={};requests={};positions={};members={};membersLoaded=false;code='';$('room').hidden=true;say('ルームを削除しました。')});
$('explore').onchange=()=>{const custom=$('explore').value==='free';$('customExploreLabel').hidden=!custom;$('quizStartMode').disabled=custom&&Number($('customExplore').value)===0};$('customExplore').oninput=()=>$('explore').onchange();$('explore').onchange();
function updateMonsterCounts(){const enabled=$('monsterEnabled').value==='on',sum=Number($('blueCount').value)+Number($('redCount').value);$('monsterInterval').disabled=!enabled;$('blueCount').disabled=!enabled;$('redCount').disabled=!enabled;if(enabled&&sum>4)say('青鬼・赤鬼は合計4体までにしてください。');else if($('msg').textContent.includes('合計4体'))say('');}
$('monsterEnabled').onchange=updateMonsterCounts;$('blueCount').onchange=updateMonsterCounts;$('redCount').onchange=updateMonsterCounts;updateMonsterCounts();
window.addEventListener('beforeunload',e=>{if(game?.status==='playing'||game?.status==='finished'&&!resultSaved){e.preventDefault();e.returnValue=''}});
await ready;render()
