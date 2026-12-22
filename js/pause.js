// ---- PAUSE: Esc / P / the Pause button (or the tab going to the background) freezes the game and shows the Basketball Legends pause menu (pause.html, in an overlay iframe) ----
let paused=false;
const STATS={p:{fga:0,fgm:0,tp:0},c:{fga:0,fgm:0,tp:0}};   // match stats shown on the pause screen (p = you, c = the clone)
function statsReset(){for(const k of['p','c'])STATS[k].fga=STATS[k].fgm=STATS[k].tp=0}
{
 const fr=document.getElementById('pauseFrame'),cv=document.getElementById('c');
 const pct=s=>s.fgm?Math.round(Math.min(1,s.fgm/Math.max(s.fga,s.fgm))*100):0;
 function pushData(){
  const t=Math.max(0,Math.ceil(GAME.time)),a=STATS.p,b=STATS.c;
  try{fr.contentWindow.postMessage({hlData:{home:{score:GAME.p},away:{score:GAME.c},clock:Math.floor(t/60)+':'+String(t%60).padStart(2,'0'),
   stats:[{label:'Field goal %',home:pct(a),away:pct(b),unit:'%'},{label:'3-pointers',home:a.tp,away:b.tp},{label:'Baskets',home:a.fgm,away:b.fgm}]}},'*')}catch(e){}}
 function setPause(v){
  if(v===paused)return;paused=v;
  if(v){keys.l=keys.r=keys.j=false;pushData();cv.classList.add('paused');fr.style.display='block';fr.contentWindow.postMessage({hlFocus:1},'*');fr.focus()}
  else{fr.style.display='none';cv.classList.remove('paused');cv.focus()}}
 addEventListener('message',e=>{const a=e.data&&e.data.hlPause;if(!a)return;
  if(a==='resume')setPause(false);
  else if(a==='restart'){setPause(false);newGame();SFX.play('whistle')}
  else if(a==='menu'){setPause(false);goMenu()}});   // back to the Main Menu
 addEventListener('keydown',e=>{if(!menuOn&&(e.code==='Escape'||e.code==='KeyP')&&!e.repeat){e.preventDefault();setPause(!paused)}});
 // (removed)
 const pb=document.getElementById('bp');if(pb)pb.addEventListener('pointerdown',e=>{setPause(true);e.preventDefault()});
}
