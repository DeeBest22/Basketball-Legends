// ---- SCORE POPUPS + EARTHQUAKE ----
// After every basket (yours or the opponent's) a sticker fades in, holds briefly, then fades out (kept simple and clean):
//   dunk -> DUUUNK!!! or JAM!!!   |   three-pointer -> THREE PO-O-O-INT!!! or FROM DOWNTOWN   |   normal basket -> SCORE!!!
// Whenever ANYONE (you or the opponent) dunks and scores, the whole screen shakes like a small earthquake.
const POP={dunk:['dunk','jam'],three:['three','downtown'],two:['score'],buzzer:['buzzer'],overtime:['overtime'],won:['won'],lost:['lost'],draw:['draw']};
const POP_W={dunk:.30,jam:.24,three:.36,downtown:.33,score:.42,buzzer:.46,overtime:.5,won:.42,lost:.42,draw:.4};   // sticker width as a fraction of the screen width
const POP_Y={dunk:.45,three:.45,two:.45,buzzer:.45,overtime:.45,won:.4,lost:.4,draw:.4};                           // vertical centre as a fraction of the court height
let popEl=null,popDim=null,popTO=0;const popLast={};
(function(){for(const n of['dunk','jam','three','downtown','score','buzzer','overtime','won','lost','draw']){const i=new Image();i.src='img/popups/'+n+'.webp'}})();   // preload so the first one never lags

function scorePopup(kind){
  const list=POP[kind];let n=list[Math.floor(Math.random()*list.length)];
  if(list.length>1&&popLast[kind]===n)n=list.find(x=>x!==n);popLast[kind]=n;    // never show the same sticker twice in a row
  const cv=document.getElementById('c'),r=cv.getBoundingClientRect();
  if(popEl){popEl.remove();clearTimeout(popTO)}if(popDim){popDim.remove();popDim=null}
  const dim=document.createElement('div');dim.className='sfx-dim';dim.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px';document.body.appendChild(dim);popDim=dim;
  const w=r.width*POP_W[n],el=document.createElement('div');el.className='scorefx '+kind;
  el.style.cssText='left:'+(r.left+r.width/2)+'px;top:'+(r.top+r.height*POP_Y[kind])+'px;width:'+w+'px;--u:'+(w/600)+'px';
  let h='';
  h+='<div class="sfx-card"><img src="img/popups/'+n+'.webp" alt="" draggable="false"></div>';
  el.innerHTML=h;document.body.appendChild(el);popEl=el;
  popTO=setTimeout(()=>{if(popEl===el){el.remove();popEl=null}if(popDim===dim){dim.remove();popDim=null}},2000)}

function courtQuake(){const cv=document.getElementById('c'),els=[cv];if(popEl)els.push(popEl);   // the court AND the score sticker tremble together
  for(const e of els){e.classList.remove('quake');void e.offsetWidth;e.classList.add('quake')}
  clearTimeout(courtQuake.t);courtQuake.t=setTimeout(()=>{for(const e of els)e.classList.remove('quake')},1200)}

// called from sfxScore() in scoring.js for every basket; b = the ball, mine = true if you scored (mine is not needed for the shake any more)
function scoreFx(b,mine){
  try{scorePopup(GAME.bz>0?'buzzer':b.dsl?'dunk':b.d>=THREE?'three':'two');if(b.dsl)courtQuake()}   // a basket after the clock ran out (BUZZER BEATER) shows ONLY the buzzer-beater sticker, nothing else
  catch(e){console.error(e)}}