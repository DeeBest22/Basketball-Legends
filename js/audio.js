const CROWD_CUT=[1.5,3];   // only used when the game is opened straight from disk (no local server): seconds skipped at the start / end of the crowd file to hide a fade
const SYNTH_FALLBACK=false;   // false = if a sound file is missing, play NOTHING (so you can see what is missing). true = play the old built-in synthesized sounds instead.
// ---- PER-SOUND VOLUME: 1 = normal, 2 = twice as loud, 0.5 = half. Change a number, save, refresh (Ctrl+F5). Values above ~1.5 can distort a file that is already loud. ----
const VOL={steal_swipe:1.8,slap_hit:1.3,dunk_slam:1.2,rim_hit:1,board_hit:1,swish:1,rim_in:1,bank_in:1,bounce:1,dribble:1,shot_release:1,whistle:1,buzzer:1,
 cheer_score:1,crowd_groan:1,near_miss:1,stun:1,tick:1,jump:1,land:1,sprint:1,powerup:1,pickup:1,click:1};
const MUSICV=0.55;   // background music level (0-1). Raise if too low, lower if too loud. Music file: sounds/music_1.mp3
const CROWDV=0.5;   // crowd background level (was 0.28): raise it for a louder crowd, lower it for a quieter one
// ---- AUDIO: plays sounds/<name>.mp3 (made by tools/generate_sounds.js with ElevenLabs). If a file is missing, a built-in synthesized fallback plays instead, so the game is never silent. ----
const SFX=(()=>{
 let AC=null,master,crowdG,musicG,musicSrc=null,musicEl=null,musicLvl=0,crowdSrc=null,crowdEl=null,crowdSwell=0,crowdOn=false,mute=false,hold=false,musicOff=false;const buf={},aud={},tried={},found={};
 const NAMES={bounce:2,dribble:2,rim_hit:3,board_hit:2,swish:2,rim_in:2,bank_in:1,dunk_slam:2,shot_release:1,whistle:1,steal_swipe:2,slap_hit:1,stun:1,
  cheer_score:2,crowd_groan:1,near_miss:2,crowd_loop:1,music:1,buzzer:1,tick:1,jump:1,land:1,sprint:1,powerup:1,pickup:1,click:1};
 function init(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=mute?0:0.9;master.connect(AC.destination);crowdG=AC.createGain();crowdG.gain.value=0;crowdG.connect(master);musicG=AC.createGain();musicG.gain.value=0;musicG.connect(master);
  for(const n in NAMES)for(let i=1;i<=NAMES[n];i++)load(n+'_'+i)}catch(e){}}
 function load(k){if(tried[k])return;tried[k]=1;const ex=['mp3','wav','ogg','m4a'],c=[];for(const e of ex)c.push('sounds/'+k+'.'+e);if(/_1$/.test(k))for(const e of ex)c.push('sounds/'+k.replace(/_1$/,'')+'.'+e);   // e.g. swish_1.mp3, then swish.mp3
  (function tr(i){if(i>=c.length)return;const u=c[i],el=new Audio();el.preload='auto';el.addEventListener('canplaythrough',()=>{if(!aud[k]){aud[k]=el;found[k]=u;if(k==='crowd_loop_1')crowdReady();else if(k==='music_1'){if(musicLvl>0)startMusic()}else dec(k,u)}},{once:true});el.addEventListener('error',()=>tr(i+1),{once:true});el.src=u;el.load()})(0)}
 const lead={};
 function dec(k,u){if(!AC)return;fetch(u).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>AC.decodeAudioData(a)).then(b=>{buf[k]=b;lead[k]=onset(b);if(k==='music_1'&&musicEl){try{musicEl.pause()}catch(e){}musicEl=null;musicSrc=null;if(musicLvl>0)startMusic()}}).catch(()=>{})}   // needs http; from disk the slower <audio> fallback is used
 function onset(b){const d=b.getChannelData(0);let pk=0;for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>pk)pk=a}const th=Math.max(0.005,pk*0.06),n=Math.min(d.length,b.sampleRate);for(let i=0;i<n;i++)if(Math.abs(d[i])>=th)return Math.max(0,i/b.sampleRate-0.004);return 0}   // seconds of silence before the first real sound
 function crowdReady(){if(crowdOn)startCrowd();   // also decode the crowd file so its faded / dipping parts can be skipped (needs http; silently skipped when opened from disk)
  fetch(found.crowd_loop_1).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>AC.decodeAudioData(a)).then(b=>{buf.crowd_loop_1=b;if(crowdEl){try{crowdEl.pause()}catch(e){}crowdEl=null;crowdSrc=null;if(crowdOn)startCrowd()}}).catch(()=>{})}
 function report(){const m=[],f=[];for(const n in NAMES)for(let k,i=1;i<=NAMES[n];i++){k=n+'_'+i;(found[k]||buf[k]?f:m).push(k)}return{found:f,missing:m,folder:new URL('sounds/',location.href).href}}
 function overlay(){let d=document.getElementById('sfxDbg');if(d){d.remove();return}d=document.createElement('div');d.id='sfxDbg';d.style.cssText='position:fixed;left:8px;top:8px;z-index:9999;max-width:90vw;max-height:90vh;overflow:auto;background:rgba(0,0,0,.85);color:#fff;font:12px/1.4 monospace;padding:10px;border-radius:6px;white-space:pre-wrap';
  const r=report();d.textContent='SOUND CHECK (F9 closes)  |  exact timing: '+(Object.keys(buf).length?'ON':'OFF - open the game through a local server (see instructions)')+'\nThe game looks for files in:\n'+r.folder+'\n\nFOUND '+r.found.length+':\n'+(r.found.map(k=>k+'  <- '+found[k]).join('\n')||'(none)')+'\n\nMISSING '+r.missing.length+':\n'+r.missing.join(', ');
  const bx=document.createElement('div');bx.style.cssText='margin-top:10px;display:flex;flex-wrap:wrap;gap:4px';const hd=document.createElement('div');hd.textContent='TEST A SOUND (click to play):';hd.style.cssText='margin-top:10px;width:100%';d.appendChild(hd);
  for(const n in NAMES){if(n==='music'||n==='crowd_loop')continue;const b=document.createElement('button');b.textContent=n;b.style.cssText='font:12px monospace;padding:3px 6px;cursor:pointer';b.onclick=()=>{api.play(n,1)};bx.appendChild(b)}
  d.appendChild(bx);document.body.appendChild(d)}
 addEventListener('keydown',e=>{if(e.code==='F9'){e.preventDefault();overlay()}});
 setTimeout(()=>{if(typeof console!=='undefined')console.log('[SFX]',report())},4000);
 const dribbleHas=()=>aud.dribble_1||aud.dribble_2||buf.dribble_1||buf.dribble_2;
 const pickName=n=>{const a=[];for(let i=1;i<=NAMES[n];i++)if(aud[n+'_'+i]||buf[n+'_'+i])a.push(n+'_'+i);return a.length?a[Math.floor(Math.random()*a.length)]:n+'_1'};   // only picks variants whose file really exists
 // --- fallback synthesis ---
 function noise(d){const b=AC.createBuffer(1,Math.max(1,AC.sampleRate*d|0),AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;return b}
 function tone(f0,f1,d,type,v,t0){const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t0+d);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(0.0001,t0+d);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+d)}
 function nz(d,f,q,v,t0,type,f1){const s=AC.createBufferSource();s.buffer=noise(d);const fl=AC.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.setValueAtTime(f,t0);if(f1)fl.frequency.exponentialRampToValueAtTime(f1,t0+d);fl.Q.value=q;const g=AC.createGain();g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(0.0001,t0+d);s.connect(fl);fl.connect(g);g.connect(master);s.start(t0)}
 function synth(n,v){const t=AC.currentTime;
  switch(n){
   case'bounce':tone(150,70,0.14,'sine',0.9*v,t);nz(0.05,900,1,0.25*v,t);break;
   case'dribble':tone(170,85,0.1,'sine',0.6*v,t);nz(0.04,1200,1,0.15*v,t);break;
   case'rim_hit':tone(620,560,0.5,'triangle',0.35*v,t);tone(1240,1100,0.35,'sine',0.2*v,t);nz(0.04,3000,2,0.3*v,t);break;
   case'board_hit':tone(220,150,0.2,'square',0.18*v,t);nz(0.08,700,1,0.4*v,t);break;
   case'swish':nz(0.45,3500,0.8,0.5*v,t,'bandpass',1500);break;
   case'rim_in':tone(600,540,0.3,'triangle',0.25*v,t);nz(0.4,3000,0.8,0.4*v,t+0.1,'bandpass',1500);break;
   case'bank_in':nz(0.07,600,1,0.4*v,t);nz(0.4,3200,0.8,0.4*v,t+0.08,'bandpass',1500);break;
   case'dunk_slam':tone(90,40,0.45,'sine',1*v,t);nz(0.25,500,0.7,0.6*v,t);tone(700,600,0.6,'triangle',0.3*v,t);break;
   case'shot_release':nz(0.12,2500,1,0.15*v,t,'highpass');break;
   case'whistle':{const o=AC.createOscillator(),o2=AC.createOscillator(),m=AC.createOscillator(),mg=AC.createGain(),tr=AC.createOscillator(),tg=AC.createGain(),g=AC.createGain(),mix=AC.createGain();   // referee whistle: two close pitches (the pea beating), a fast flutter, loud and ~1 s long
    o.type='sine';o2.type='sine';o.frequency.value=2850;o2.frequency.value=3080;m.frequency.value=34;mg.gain.value=110;m.connect(mg);mg.connect(o.frequency);mg.connect(o2.frequency);
    tr.frequency.value=26;tg.gain.value=0.35;tr.connect(tg);tg.connect(mix.gain);mix.gain.value=0.65;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.1*v,t+0.03);g.gain.setValueAtTime(1.1*v,t+0.75);g.gain.exponentialRampToValueAtTime(0.0001,t+1.0);
    o.connect(mix);o2.connect(mix);mix.connect(g);g.connect(master);for(const x of[o,o2,m,tr]){x.start(t);x.stop(t+1.05)}break}
   case'steal_swipe':nz(CROWDV,500,1.5,0.7*v,t,'bandpass',4500);break;
   case'slap_hit':nz(0.08,1800,1,0.7*v,t);tone(300,120,0.12,'square',0.2*v,t);break;
   case'stun':tone(800,200,0.5,'sawtooth',0.15*v,t);break;
   case'cheer_score':for(let i=0;i<3;i++)nz(1.8,1200+i*400,0.6,0.35*v,t+i*0.08,'bandpass',900+i*300);for(let i=0;i<6;i++)nz(0.05,2500,3,0.3*v,t+0.2+Math.random()*1.2);break;
   case'near_miss':nz(1.3,650,0.8,0.35*v,t,'bandpass',1150);tone(320,440,1.1,'sawtooth',0.07*v,t);break;
   case'crowd_groan':tone(220,110,1.1,'sawtooth',0.12*v,t);nz(1.2,500,0.6,0.25*v,t,'bandpass',300);break;
   case'buzzer':tone(220,220,1.1,'sawtooth',0.4*v,t);tone(225,225,1.1,'square',0.2*v,t);break;
   case'tick':tone(880,880,0.12,'sine',0.35*v,t);break;
   case'jump':nz(0.1,900,1,0.2*v,t,'bandpass',1800);break;
   case'land':tone(120,60,0.12,'sine',0.5*v,t);nz(0.06,400,1,0.25*v,t);break;
   case'sprint':nz(0.3,1500,0.7,0.35*v,t,'bandpass',3500);break;
   case'powerup':tone(400,1600,0.45,'triangle',0.3*v,t);tone(600,2400,0.45,'sine',0.15*v,t+0.05);break;
   case'pickup':tone(260,140,0.08,'sine',0.4*v,t);break;
   case'click':tone(1000,700,0.05,'square',0.15*v,t);break}}
 // --- crowd bed: loops continuously while a match is on ---
 // The recording may fade in/out or dip in the middle: find the longest stretch where the level is steady (>=80% of the median loudness) and loop ONLY that, so the crowd never fades or dips.
 function steady(b){const d=b.getChannelData(0),W=Math.max(1,Math.floor(b.sampleRate*0.25)),n=Math.floor(d.length/W),r=[];
  for(let i=0;i<n;i++){let s=0;for(let j=i*W;j<(i+1)*W;j++)s+=d[j]*d[j];r.push(Math.sqrt(s/W))}
  if(n<8)return null;const med=r.slice().sort((x,y)=>x-y)[n>>1],th=med*0.8;let bs=0,bl=0,cs=-1;
  for(let i=0;i<=n;i++){const ok=i<n&&r[i]>=th;if(ok&&cs<0)cs=i;if(!ok&&cs>=0){if(i-cs>bl){bl=i-cs;bs=cs}cs=-1}}
  if(bl*0.25<5)return null;return[bs*0.25+0.1,(bs+bl)*0.25-0.1]}   // [loopStart, loopEnd] seconds; null = loop the whole file
 function startCrowd(){if(!AC||crowdSrc)return;if(!buf.crowd_loop_1&&aud.crowd_loop_1){crowdEl=aud.crowd_loop_1;crowdEl.loop=true;crowdEl.volume=CROWDV;crowdEl.currentTime=CROWD_CUT[0];crowdEl.play().catch(()=>{});setInterval(()=>{if(crowdEl&&crowdEl.duration&&crowdEl.currentTime>crowdEl.duration-CROWD_CUT[1])crowdEl.currentTime=CROWD_CUT[0]},80);crowdSrc=crowdEl;return}let s;if(buf.crowd_loop_1){s=AC.createBufferSource();s.buffer=buf.crowd_loop_1;s.loop=true;const lp=steady(buf.crowd_loop_1);if(lp){s.loopStart=lp[0];s.loopEnd=lp[1];s.connect(crowdG);s.start(0,lp[0]);crowdSrc=s;return}}else{if(!SYNTH_FALLBACK)return;s=AC.createBufferSource();s.buffer=noise(4);s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=0.5;const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=0.35;lg.gain.value=250;lfo.connect(lg);lg.connect(f.frequency);lfo.start();s.connect(f);f.connect(crowdG);s.start();crowdSrc=s;return}
  s.connect(crowdG);s.start();crowdSrc=s}
 // --- background music: loops for the whole session; quieter in menus / when paused ---
 function startMusic(){if(!AC||musicSrc)return;if(buf.music_1){const s=AC.createBufferSource();s.buffer=buf.music_1;s.loop=true;s.connect(musicG);s.start();musicSrc=s}else if(aud.music_1){musicEl=aud.music_1;musicEl.loop=true;musicEl.volume=musicOff?0:Math.min(1,musicLvl);musicEl.play().catch(()=>{});musicSrc=musicEl}}
 function stopCrowd(){if(crowdSrc){try{crowdEl?crowdEl.pause():crowdSrc.stop()}catch(e){}crowdSrc=null}}
 const api={
  init,report,
  music(l){init();if(!AC)return;musicLvl=l;if(l>0)startMusic();const t=AC.currentTime,e=musicOff?0:l;musicG.gain.cancelScheduledValues(t);musicG.gain.setTargetAtTime(e,t,musicOff?0.05:0.6);if(musicEl)musicEl.volume=Math.min(1,e)},
  toggleMusic(){musicOff=!musicOff;api.music(musicLvl);return musicOff},
  get musicOff(){return musicOff},
  play(n,v,rate){if(mute)return;if(n==='dribble'&&!dribbleHas())n='bounce';init();if(!AC)return;if(AC.state==='suspended')AC.resume();v=(v==null?1:v)*(VOL[n]==null?1:VOL[n]);const k=pickName(n);
   if(buf[k]){const s=AC.createBufferSource();s.buffer=buf[k];if(rate)s.playbackRate.value=rate;else s.playbackRate.value=0.95+Math.random()*0.1;const g=AC.createGain();g.gain.value=v;s.connect(g);g.connect(master);s.start(0,lead[k]||0)}else if(aud[k]){const e=aud[k].cloneNode();e.volume=Math.min(1,v*0.9);e.play().catch(()=>{})}else if(SYNTH_FALLBACK)synth(n,v)},
  // crowd: on=true while playing a match; level swells for a moment after a basket (cheer) then settles
  crowd(on,swell){init();if(!AC)return;if(AC.state==='suspended')AC.resume();crowdOn=on;if(on){startCrowd()}else{crowdSwell=0;setTimeout(()=>{if(!crowdOn)stopCrowd()},900)}
   const t=AC.currentTime;crowdG.gain.cancelScheduledValues(t);crowdG.gain.setTargetAtTime(on?(swell||CROWDV):0,t,0.4);if(crowdEl&&(!on||!crowdSwell))crowdEl.volume=Math.min(1,on?(swell||CROWDV)*1.1:0)},
  swell(v,sec){if(!AC||!crowdOn)return;if(crowdEl){crowdSwell=1;crowdEl.volume=Math.min(1,v);setTimeout(()=>{crowdSwell=0;if(crowdOn&&crowdEl)crowdEl.volume=Math.min(1,CROWDV*1.1)},sec*1000)}const t=AC.currentTime;crowdG.gain.cancelScheduledValues(t);crowdG.gain.setTargetAtTime(v,t,0.1);crowdG.gain.setTargetAtTime(CROWDV,t+sec,0.8)},
  setMute(m){mute=m;if(master)master.gain.value=m?0:0.9;if(musicEl)musicEl.muted=m;if(crowdEl)crowdEl.muted=m},
  hold(h){hold=h;if(!AC)return;if(h){AC.suspend().catch(()=>{});try{musicEl&&musicEl.pause();crowdEl&&crowdEl.pause()}catch(e){}}else AC.resume().catch(()=>{})}};
 // audio keeper: menus / pause / team-select are <iframe>s, so a click there never reaches this page's own listeners and the browser keeps audio blocked. This retries every 0.4 s
 // (resume the audio engine, restart anything the browser refused to start) until the browser allows it, then keeps the music and crowd running.
 setInterval(()=>{if(!AC||hold)return;if(musicEl)musicEl.muted=mute;if(crowdEl)crowdEl.muted=mute;if(AC.state!=='running')AC.resume().catch(()=>{});
  if(musicLvl>0){if(!musicSrc)startMusic();else if(musicEl&&musicEl.paused)musicEl.play().catch(()=>{})}
  if(crowdOn){if(!crowdSrc)startCrowd();else if(crowdEl&&crowdEl.paused)crowdEl.play().catch(()=>{})}},400);
 for(const ev of['pointerdown','keydown','touchstart','click'])addEventListener(ev,()=>{init();if(AC&&!hold&&AC.state==='suspended')AC.resume()},{passive:true});
 addEventListener('blur',()=>{init();if(AC&&!hold&&AC.state!=='running')AC.resume().catch(()=>{})});
 return api})();
// ---- per-frame audio logic (called from main.js): crowd on/off, countdown ticks, dribble bounces, jump / land / sprint sounds ----
const SFXS={ml:-1,cl:-1,cd:-1,drb:0,sdk:0,st:'',air:false,spr:false,over:false};
function sfxTick(dt){
 if(paused||menuOn)return;
 if(GAME.over>0&&!SFXS.over){SFXS.over=true;SFX.play('buzzer');SFX.play('whistle',0.7)}else if(GAME.over<=0)SFXS.over=false;
 if(cryOrDead())return;
 // dribble: the ball hits the floor while you hold it (sprint dribble uses the exact hand->floor phase, the others a steady rhythm)
 const air=state==='jump'&&hy>0;if(air&&!SFXS.air)SFX.play('jump',0.5);if(!air&&SFXS.air)SFX.play('land',0.6);SFXS.air=air;
 const spr=sprT>0&&state==='sprint';if(spr&&!SFXS.spr)SFX.play('sprint',0.6);SFXS.spr=spr}
function cryOrDead(){return GAME.pause>0}
// dribble bounce sound for whoever is the CURRENT actor (you from main.js, the opponent from stepClone while its state is swapped in). S = that actor's own timers, m = volume multiplier.
// The sound fires on the exact animation frame where the ball is lowest (hits the floor), read from the same ball-path tables (BRD/BDD) the game draws the ball with.
const SFXC={drb:0,sdk:0,fi:-1,st:''},DBC=new Map();
function dribContacts(T){let r=DBC.get(T);if(r)return r;const ys=T.map(p=>p[1]),n=ys.length,mx=Math.max(...ys),hi=ys.map(y=>y>=mx-3);r=[];
 for(let k=0;k<n;k++)if(hi[k]&&!hi[(k+n-1)%n]){let b=k,j=k;while(hi[j]){if(ys[j]>ys[b])b=j;j=(j+1)%n;if(j===k)break}r.push(b)}
 DBC.set(T,r);return r}
function sfxDrib(S,dt,m){
 if(S.fi===undefined){S.fi=-1;S.st=''}
 if(!drib){S.drb=0;S.sdk=0;S.fi=-1;return}
 if(state==='sprint'){const k=sdBall().k;if(k>0.97&&S.sdk<=0.97)SFX.play('dribble',0.9*m);S.sdk=k;S.fi=-1;return}
 const t=state==='rundribble'?[BRD,A.rundribble.ms]:state==='dribble'?[BDD,A.dribble.ms]:null;
 if(!t){S.fi=-1;return}
 const idx=((Math.floor(animT/t[1])%24)+24)%24;
 if(S.st!==state){S.st=state;S.fi=idx;return}
 if(idx!==S.fi&&S.fi>=0){const c=dribContacts(t[0]);let d=(idx-S.fi+24)%24,dir=1;if(d>12){d=24-d;dir=-1}
  for(let q=1;q<=d;q++){if(c.includes((S.fi+dir*q+48)%24)){SFX.play('dribble',(state==='dribble'?0.7:0.75)*m);break}}}
 S.fi=idx}

function sfxPlayerDrib(dt){if(!paused&&!menuOn&&CD.t<=0&&GAME.pause<=0&&GAME.over<=0)sfxDrib(SFXS,dt,1)}
// called at the very top of every frame (even when paused / in a menu / counting down): crowd + music levels and countdown ticks
function sfxState(){const on=!paused&&!menuOn,lv=on&&CD.t<=0.001&&GAME.over<=0?CROWDV:on?CROWDV*0.4:0;if(lv!==SFXS.cl){SFXS.cl=lv;SFX.crowd(lv>0,lv)}
 const ml=menuOn?MUSICV*0.8:paused?MUSICV*0.35:MUSICV;if(ml!==SFXS.ml){SFXS.ml=ml;SFX.music(ml)}
 if(on&&CD.t>0){const n=Math.ceil(CD.t);if(n!==SFXS.cd){SFXS.cd=n;SFX.play('tick',0.8)}}else if(CD.t<=0)SFXS.cd=-1}
