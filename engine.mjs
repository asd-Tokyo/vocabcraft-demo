export const MATERIALS=[{id:'wood',name:'木材',price:1,top:'#d3a363',left:'#a57847',right:'#865e37'},{id:'stone',name:'石材',price:2,top:'#b4c1c7',left:'#87959d',right:'#68767f'},{id:'gem',name:'宝石',price:3,top:'#70ded8',left:'#32a4ad',right:'#247b92'}];
export const normalize=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export function csvRows(s){
 s=String(s??'').replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false,closed=false,line=1,start=1;
 const fail=reason=>{throw Error(line+'行目：'+reason)};
 const push=()=>{row.push(cell);cell='';closed=false};
 const end=()=>{push();if(row.length>1||row[0].trim()){Object.defineProperty(row,'line',{value:start});rows.push(row)}row=[]};
 for(let i=0;i<s.length;i++){const c=s[i];
  if(quoted){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else{cell+=c;if(c==='\n'||(c==='\r'&&s[i+1]!=='\n'))line++}continue}
  if(c===','){push();continue}
  if(c==='\r'||c==='\n'){if(c==='\r'&&s[i+1]==='\n')i++;end();line++;start=line;continue}
  if(closed){if(c===' '||c==='\t')continue;fail('引用符の直後にはカンマまたは改行を指定してください。')}
  if(c==='"'){if(cell.trim())fail('引用符を含むセル全体を二重引用符で囲んでください。');cell='';quoted=true}else cell+=c
 }
 if(quoted)fail('CSVの引用符が閉じていません。');end();return rows
}
export function parseCSV(s){let rows=csvRows(s),header=rows.shift(),h=header?.map(normalize);if(!h?.length)throw Error('CSVが空です。見出しと問題を入力してください。');if(h.some(x=>!x)||new Set(h).size!==h.length)throw Error('CSVの見出しに空欄または重複した列があります。');for(const r of rows)if(r.length!==h.length)throw Error(r.line+'行目：列数が見出しと一致しません（'+h.length+'列が必要）。');if(!h?.includes('type')||!h.includes('question')||!h.includes('answer'))throw Error('type,question,answer の列が必要です。');if(rows.length<1||rows.length>300)throw Error('問題数は1〜300問です。');return rows.map((r,i)=>{let get=k=>(r[h.indexOf(k)]??'').trim(),type=get('type').toLowerCase(),question=get('question'),answer=get('answer');if(!['choice','text'].includes(type)||!question||question.length>250||!answer||answer.length>500)throw Error(r.line+'行目の形式・問題・正解を確認してください。');if(type==='choice'){let options=[1,2,3,4].map(n=>get('option'+n));if(options.some(x=>!x||x.length>120)||new Set(options.map(normalize)).size!==4||!/^([1-4])$/.test(answer))throw Error(r.line+'行目：異なる4選択肢と1〜4の正解番号が必要です。');return {type,question,options,answer}}let accepted=answer.split('|').map(x=>x.trim()).filter(Boolean);if(!accepted.length||accepted.some(x=>x.length>120))throw Error(r.line+'行目：記述解答は120文字以内です。');return {type,question,accepted}})}
export function publicQuestion(q){return {type:q.type,question:q.question,...(q.type==='choice'?{options:q.options}:{})}}
export function grade(q,a){return q.type==='choice'?q.answer===String(a):q.accepted.some(x=>normalize(x)===normalize(a))}
export function fresh(name,plot){return{name,plot,coins:0,earned:0,correct:0,attempts:0,built:0,lastAnswered:-1,lastBuild:0,feedback:'',buildFeedback:'',blocks:{}}}
export function award(p,q,a,round){if(!p||p.lastAnswered>=round)return p;let ok=grade(q,a),n=ok?(q.type==='text'?3:2):0;return {...p,lastAnswered:round,attempts:p.attempts+1,correct:p.correct+Number(ok),coins:p.coins+n,earned:p.earned+n,feedback:ok?'正解！ +'+n+' コイン':'不正解。次の問題に挑戦しよう。'}}
export function build(p,request){if(!p||request.seq!==p.lastBuild+1)return p;const {x,y,type,seq}=request,m=MATERIALS.find(x=>x.id===type);let out={...p,lastBuild:seq};if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>3||y<0||y>3||!m){return {...out,buildFeedback:'無効な位置です'}}const key=x+'_'+y,stack=p.blocks?.[key]||[];if(stack.length>=5||p.coins<m.price)return {...out,buildFeedback:stack.length>=5?'高さは5段までです':'コインが足りません'};return {...out,coins:p.coins-m.price,built:p.built+1,blocks:{...p.blocks,[key]:[...stack,type]},buildFeedback:m.name+'を設置！'}}
export function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function rank(world,key='earned'){return Object.entries(world||{}).sort((a,b)=>(b[1][key]||0)-(a[1][key]||0)||b[1].correct-a[1].correct||a[1].plot-b[1].plot)}
export function escapeCSV(v){v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'}
