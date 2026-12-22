// ---- YOUTUBE PLAYABLES BRIDGE: loaded right after the Playables SDK <script> in index.html. Outside YouTube (ytgame missing / not IN_PLAYABLES_ENV) everything below falls back to normal browser behaviour. ----
(function(){
 // YouTube's page rules (CSP) block <iframe src="...">, so each screen (menu, select, pause, ...) is fetched and placed in its frame as srcdoc instead: same pages, same messages, same origin
 addEventListener('DOMContentLoaded',()=>document.querySelectorAll('iframe[data-src]').forEach(f=>fetch(f.dataset.src).then(r=>{if(!r.ok)throw 0;return r.text()}).then(h=>{f.addEventListener('load',()=>{f.dataset.ld=1;if(f.id==='menuFrame'&&window.YTMENU)YTMENU()},{once:true});f.srcdoc=h}).catch(()=>{f.src=f.dataset.src})));
 const yt=window.ytgame,IN=!!(yt&&yt.IN_PLAYABLES_ENV),$=i=>document.getElementById(i);
 let cache={},loaded=!IN,dirty=false,tm=0;
 // Cloud save: progress MUST go through saveData/loadData (not localStorage). HLStore has the same API as localStorage so the menus (select.html) just call parent.HLStore.
 const lsOk=()=>{try{return window.localStorage}catch(e){return null}};
 function flush(){clearTimeout(tm);tm=0;if(!IN||!loaded||!dirty)return;dirty=false;
  try{const s=JSON.stringify({v:1,d:cache});if(s.isWellFormed&&!s.isWellFormed())return;if(new TextEncoder().encode(s).length>3*1024*1024){try{yt.health.logWarning()}catch(e){}return}
   yt.game.saveData(s).catch(()=>{dirty=true})}catch(e){}}
 window.HLStore={
  getItem(k){if(!IN){const l=lsOk();return l?l.getItem(k):null}return Object.prototype.hasOwnProperty.call(cache,k)?cache[k]:null},
  setItem(k,v){if(!IN){const l=lsOk();if(l)l.setItem(k,v);return}cache[k]=String(v);dirty=true;if(!tm)tm=setTimeout(flush,1500)},
  removeItem(k){if(!IN){const l=lsOk();if(l)l.removeItem(k);return}delete cache[k];dirty=true;if(!tm)tm=setTimeout(flush,1500)}};
 // Score: the best single-match score is what YouTube shows, and it is the same value kept in the save ('hooplegends.best')
 window.YTP={score(n){n=Math.floor(+n)||0;if(!IN)return;const b=parseInt(HLStore.getItem('hooplegends.best')||'0',10)||0,v=Math.max(n,b);if(!(v>0)||v>Number.MAX_SAFE_INTEGER)return;if(v>b)HLStore.setItem('hooplegends.best',String(v));try{yt.engagement.sendScore({value:v}).catch(()=>{})}catch(e){}},   // always sends the best score (YouTube keeps the highest), so it always matches the save
  ad(){}};   // ads removed   // interstitial at a natural break (full time)
 if(!IN){addEventListener('DOMContentLoaded',()=>{const l=$('bootLd');if(l)l.remove()});return}
 // Pause / resume: freeze everything (game loop via the pause screen, audio, CSS animations in the menus) between onPause and onResume
 const fz=d=>{try{if(d.getElementById('ytFz'))return;const s=d.createElement('style');s.id='ytFz';s.textContent='*,*::before,*::after{animation-play-state:paused!important;transition:none!important}';d.head.appendChild(s)}catch(e){}},
  uf=d=>{try{const s=d.getElementById('ytFz');if(s)s.remove()}catch(e){}},
  all=f=>{f(document);document.querySelectorAll('iframe').forEach(i=>{try{f(i.contentDocument)}catch(e){}})};
 yt.system.onPause(()=>{try{if(typeof menuOn!=='undefined'&&!menuOn&&!paused)setPause(true)}catch(e){}try{SFX.hold(true)}catch(e){}all(fz);flush()});
 yt.system.onResume(()=>{try{SFX.hold(false)}catch(e){}all(uf)});
 // Audio: follow the YouTube mute setting
 try{SFX.setMute(!yt.system.isAudioEnabled())}catch(e){}
 yt.system.onAudioEnabledChange(en=>{try{SFX.setMute(!en)}catch(e){}});
 // Ready signals: firstFrameReady as soon as the page shell is on screen (called from index.html), THEN, at least two frames later, gameReady once the main menu is loaded and the saved data is in
 let ffr=0,rdy=0,menuOk=0,dataOk=0,wait=0;
 const gr=()=>{if(rdy||wait||!ffr||!menuOk||!dataOk)return;wait=1;requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{rdy=1;const l=$('bootLd');if(l)l.remove();try{yt.game.gameReady()}catch(e){console.error(e)}},100)))};
 const ff=()=>{if(ffr)return;try{yt.game.firstFrameReady();ffr=1}catch(e){console.error(e)}gr()};
 // report the first frame only after the loading screen has really been painted (timer = fallback if frames are throttled)
 window.YTFF=()=>{requestAnimationFrame(()=>requestAnimationFrame(ff));setTimeout(ff,500)};
 window.YTMENU=()=>{menuOk=1;gr()};   // the main menu iframe has really loaded
 addEventListener('DOMContentLoaded',()=>{setTimeout(()=>{ff();menuOk=dataOk=1;gr()},3500)});   // safety net only: counted from when all scripts have run
 yt.game.loadData().then(s=>{try{const o=JSON.parse(s||'null');if(o&&o.d&&typeof o.d==='object')cache=o.d}catch(e){}},()=>{}).then(()=>{loaded=true;dataOk=1;const sf=$('selFrame');if(sf&&Object.keys(cache).length){try{sf.contentWindow.location.reload()}catch(e){}}gr()});
})();
