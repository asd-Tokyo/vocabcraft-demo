// VocabCraft original sound design. All cues synthesized locally; music is the
// original instrumental track from the VocabCraft demonstration video.
export const audioFlags=(game)=>({effects:game?.effectsEnabled!==false,bgm:game?.bgmEnabled!==false});
const STORAGE_KEY='vocabcraft.audio.preferences.v1';
function localPreferences(){const local={effects:true,bgm:true},volume={effects:100,bgm:100};try{const saved=JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY)||'null');for(const k of ['effects','bgm']){if(typeof saved?.local?.[k]==='boolean')local[k]=saved.local[k];const v=saved?.volume?.[k];if(typeof v==='number'&&Number.isFinite(v))volume[k]=Math.max(0,Math.min(100,Math.round(v)))}}catch{}return {local,volume}}
export class ArenaAudio {
 constructor(){this.ctx=null;this.fx=null;this.music=null;this.track=null;this.buffer=null;this.loading=null;this.failed=false;this.config={effects:true,bgm:true};Object.assign(this,localPreferences());this.mode='idle';this.hidden=false;}
 async unlock(){
  try{
   if(!this.ctx){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;this.ctx=new C();const c=this.ctx;this.fx=c.createGain();this.music=c.createGain();const limiter=c.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=6;this.fx.connect(limiter);this.music.connect(limiter);limiter.connect(c.destination);this.fx.gain.value=0;this.music.gain.value=0;}
   if(this.ctx.state==='suspended')await this.ctx.resume();this.refresh();
  }catch{} // Audio failure must not affect gameplay.
 }
 allowed(kind){return this.config[kind]&&this.local[kind]&&!this.hidden;}
 setGame(game){const next=audioFlags(game);if(next.effects===this.config.effects&&next.bgm===this.config.bgm)return;this.config=next;this.refresh();}
 savePreferences(){try{globalThis.localStorage?.setItem(STORAGE_KEY,JSON.stringify({local:this.local,volume:this.volume}))}catch{}}
 toggle(kind){if(!this.config[kind])return;this.local[kind]=!this.local[kind];this.savePreferences();this.refresh();}
 setVolume(kind,value){if(!Object.hasOwn(this.volume,kind)||!this.config[kind]||typeof value!=='number'||!Number.isFinite(value))return;this.volume[kind]=Math.max(0,Math.min(100,Math.round(value)));this.savePreferences();this.refreshGains();}
 refreshGains(){if(!this.ctx)return;try{const t=this.ctx.currentTime;this.fx.gain.setTargetAtTime(this.allowed('effects')?.78*this.volume.effects/100:0,t,.012);this.music.gain.setTargetAtTime(this.allowed('bgm')&&this.mode!=='idle'?(this.mode==='world'?.17:.045)*this.volume.bgm/100:0,t,.04)}catch{}}
 setMode(mode){if(this.mode!==mode){this.mode=mode;this.refresh();}}
 setHidden(hidden){this.hidden=hidden;this.refresh();}
 reset(){this.lastDuelResult=null;this.failed=false;this.mode='idle';this.config=audioFlags(null);this.refresh();}
 refresh(){
  if(!this.ctx)return;
  try{const c=this.ctx,t=c.currentTime;
   this.refreshGains();
   if(this.allowed('bgm')&&this.mode!=='idle'&&c.state==='running'){if(this.buffer)this.startMusic();else if(!this.loading&&!this.failed){this.loading=fetch(new URL('./arena-bgm.mp3',import.meta.url)).then(r=>{if(!r.ok)throw Error('music');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(b=>{this.buffer=b;this.refresh()}).catch(()=>{this.failed=true}).finally(()=>{this.loading=null})}}
   else if(this.track){this.track.stop();this.track.disconnect();this.track=null;}
  }catch{}
 }
 startMusic(){if(this.track||!this.buffer||!this.allowed('bgm')||this.mode==='idle')return;const s=this.ctx.createBufferSource();s.buffer=this.buffer;s.loop=true;s.connect(this.music);s.start();this.track=s;}
 tone(hz,dur,amp=.12,offset=0,type='sine',end=hz){const c=this.ctx,t=c.currentTime+offset,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);if(end!==hz)o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(this.fx);o.start(t);o.stop(t+dur+.01);o.onended=()=>{o.disconnect();g.disconnect()};}
 play(kind){
  if(!this.allowed('effects')||this.volume.effects===0||!this.ctx||this.ctx.state!=='running')return;
  try{
   const coin={gold:[1046,.38,[1,2.02,2.97,4.1],[.15,.08,.035,.012]],silver:[720,.24,[1,2.73,4.04],[.15,.05,.02]],copper:[365,.15,[1,1.59,2.82],[.17,.07,.018]]}[kind];
   if(coin){coin[2].forEach((ratio,i)=>this.tone(coin[0]*ratio,coin[1]/(1+i*.22),coin[3][i]));return;}
   const notes={near:[520,700],incoming:[900,620,900],sent:[740,440],quiz:[660,880],correct:[784,1047,1319],wrong:[392,294],start:[523,698,831],victory:[523,698,831,1047],duel:[780,1040],freeze:[990,660,440],portal:[440,880,1320],treasure:[660,880,1174],finish:[659,880,1174]}[kind];
   if(notes){notes.forEach((hz,i)=>this.tone(hz,.19,.13,i*.073));return;}
   if(kind==='blue'||kind==='red'){this.tone(kind==='red'?135:105,.46,.17,0,'triangle',kind==='red'?88:74);return;}
   if(kind==='catch'){this.tone(680,.45,.21,0,'triangle',104);this.tone(280,1.05,.10,.40,'triangle',110);return;}
   if(kind==='land'||kind==='build'||kind==='dig'){this.tone(kind==='build'?128:kind==='dig'?180:125,.16,.16,0,'triangle',66);return;}
   if(kind==='jump'){this.tone(180,.35,.13,0,'triangle',780);return;}
   // A short water impact: falling pitch plus decaying filtered noise. No external sound.
   if(kind==='splash'){const c=this.ctx,n=Math.floor(c.sampleRate*.42),buf=c.createBuffer(1,n,c.sampleRate),v=buf.getChannelData(0);for(let i=0;i<n;i++)v[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();src.buffer=buf;filter.type='lowpass';filter.frequency.setValueAtTime(1900,c.currentTime);filter.frequency.exponentialRampToValueAtTime(450,c.currentTime+.4);gain.gain.value=.24;src.connect(filter);filter.connect(gain);gain.connect(this.fx);src.start();src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect()};this.tone(160,.27,.18,0,'triangle',50);return;}

  }catch{}
 }
}
