// ---- MENUS & MODES: Main Menu (menu.html) -> Character Selection (select.html) -> match. Tournament = the qualifying grid, Quick Match = random teams, Training = just you and the ball.
// Every change of screen is a transition: the old screen's elements fly off, the new screen's fly in over the same arena (go()). ----
let menuOn=true;const MF={mode:'menu',cfg:null};
{
 const mf=document.getElementById('menuFrame'),sf=document.getElementById('selFrame'),cv=document.getElementById('c'),cf=document.getElementById('credFrame'),rf=document.getElementById('resFrame'),mtf=document.getElementById('matchFrame'),FR={menu:mf,select:sf,cred:cf,results:rf,match:mtf},
  sleep=ms=>new Promise(r=>setTimeout(r,ms)),post=(f,m)=>f.contentWindow.postMessage(m,'*');
 const st=document.createElement('style');st.textContent='.hlBox{display:none;position:fixed;inset:0;z-index:90;background:#070b2e url(img/arena.webp) center/cover;color:#fff;font:800 30px system-ui,sans-serif;flex-direction:column;align-items:center;justify-content:center;gap:22px;text-align:center;text-shadow:0 3px 14px rgba(0,0,0,.85)}'+
  '#credBox>*{transition:transform .65s cubic-bezier(.7,0,.25,1),opacity .55s}#credBox.t-off .c1{transform:translateY(-150vh)}#credBox.t-off .c2{transform:translateY(150vh)}#credBox.t-off .c3{transform:translateY(160vh)}';document.head.appendChild(st);
 const box=(id,html)=>{const d=document.createElement('div');d.id=id;d.className='hlBox';d.innerHTML=html;document.body.appendChild(d);return d},
  ld=box('loadBox','<div class="ldTag" id="ldTag">MATCH</div><div class="ldRow"><div class="ldT ldL"><img id="ldA" alt=""><b id="ldAn"></b><small id="ldAs"></small></div><div class="ldVs">VS</div><div class="ldT ldR" id="ldBox"><img id="ldB" alt=""><b id="ldBn"></b><small id="ldBs"></small></div></div><div class="ldBar"><i id="ldFill"></i></div><div id="loadTx">GETTING READY</div>'),
  cr=null;
 const fs=()=>{return;try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(()=>{if(navigator.keyboard&&navigator.keyboard.lock)navigator.keyboard.lock(['Escape']).catch(()=>{})}).catch(()=>{})}catch(e){}};   // full screen on the first click (Esc stays free for pause)
{const l=document.createElement('style');l.textContent=`
#loadBox{background:radial-gradient(ellipse at 50% 40%,#2a1a8a 0%,#14084a 55%,#070b2e 100%);font-family:Montserrat,system-ui,sans-serif;gap:0;overflow:hidden;text-shadow:none}
#loadBox::before,#loadBox::after{content:"";position:absolute;top:-10%;bottom:-10%;width:34%;transform:skewX(-14deg);opacity:.5}
#loadBox::before{left:-8%;background:linear-gradient(180deg,rgba(47,123,255,.55),rgba(47,123,255,0))}
#loadBox::after{right:-8%;background:linear-gradient(180deg,rgba(255,192,31,.45),rgba(255,192,31,0))}
.ldTag{position:relative;padding:8px 26px;border:2px solid rgba(255,255,255,.85);border-radius:8px;background:rgba(18,8,64,.85);font-size:18px;font-weight:800;font-style:italic;letter-spacing:4px;animation:ldUp .5s cubic-bezier(.2,.8,.2,1) both}
.ldRow{position:relative;display:flex;align-items:center;justify-content:center;gap:5vw;margin:4vh 0 5vh;width:100%}
.ldT{display:flex;flex-direction:column;align-items:center;gap:10px;width:30vw;max-width:440px}
.ldT img{width:min(24vw,34vh);height:min(24vw,34vh);object-fit:contain;filter:drop-shadow(0 12px 22px rgba(0,0,0,.5))}
.ldT b{font-size:clamp(20px,2.6vw,36px);font-weight:800;font-style:italic;letter-spacing:.5px;text-transform:uppercase}
.ldT small{font-size:clamp(11px,1.1vw,15px);font-weight:700;letter-spacing:3px;color:#c9d2ff}
.ldL{animation:ldInL .65s cubic-bezier(.2,.8,.2,1) both}.ldR{animation:ldInR .65s cubic-bezier(.2,.8,.2,1) both}
.ldVs{font-size:clamp(46px,7vw,100px);font-weight:900;font-style:italic;color:#ffd45a;text-shadow:0 8px 30px rgba(255,212,90,.45);animation:ldPop .5s .3s cubic-bezier(.2,.8,.2,1) both}
.ldBar{position:relative;width:min(560px,60vw);height:10px;background:rgba(255,255,255,.14);transform:skewX(-30deg);overflow:hidden;animation:ldUp .5s .2s both}
.ldBar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2f7bff,#ffc01f);transition:width .25s ease-out}
#loadTx{position:relative;margin-top:16px;font-size:14px;font-weight:700;letter-spacing:5px;color:#c9d2ff}
@keyframes ldInL{from{opacity:0;transform:translateX(-45vw) skewX(-14deg)}to{opacity:1;transform:none}}
@keyframes ldInR{from{opacity:0;transform:translateX(45vw) skewX(14deg)}to{opacity:1;transform:none}}
@keyframes ldUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
@keyframes ldPop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){#loadBox *{animation:none!important}}`;document.head.appendChild(l)}
 setTimeout(()=>{try{HLSkin.warm()}catch(e){}},6000);   // pre-load the character engine while you are in the menus
 let view='menu',busy=false,outDone=null,resCb=null,pend=null;
 async function go(to,pre){
  if(busy)return false;busy=true;const from=view;if(to!=='game')menuOn=true;
  try{
   if(FR[from]){await new Promise(res=>{const t=setTimeout(res,1200);outDone=()=>{clearTimeout(t);res()};post(FR[from],{hlOut:1})});FR[from].style.display='none'}
   if(FR[to]){const f=FR[to];if(pre)post(f,pre);
    if(from==='game'){f.style.transition='none';f.style.opacity='0'}else f.style.opacity='1';
    f.style.display='block';
    if(from==='game'){void f.offsetWidth;f.style.transition='opacity .45s ease';f.style.opacity='1'}
    post(f,{hlIn:1});f.focus();try{f.contentWindow.focus()}catch(e){}}
   else if(to==='load'){ld.style.opacity='1';ld.style.display='flex'}
   else if(to==='game'){try{draw(performance.now())}catch(e){}ld.style.transition='opacity .55s ease';ld.style.opacity='0';await sleep(580);ld.style.display='none';ld.style.transition='';try{if(window.HLHowTo&&HLHowTo.need())await HLHowTo.show()}catch(e){}menuOn=false;CD.t=3;cv.focus()}
   view=to}
  finally{busy=false}return true}
 window.goMenu=()=>{MF.mode='menu';MF.cfg=null;return go('menu')};
 async function begin(c){
  if(c.ctx==='tournament'&&c.tournament&&!c.tournament.next){await go('menu');return}   // tournament already over
  const $=i=>document.getElementById(i),dflt=CLUB.d||CLUB.me.src,fill=$('ldFill'),tx=$('loadTx'),two=!!c.opp,prog=(a,b)=>p=>{fill.style.width=Math.round((a+(b-a)*p)*100)+'%'};   // loading screen: who plays whom
  $('ldTag').textContent=(c.ctx==='tournament'?'TOURNAMENT':c.ctx==='quick'?'QUICK MATCH':'TRAINING')+(two?' - '+LV[Math.max(0,Math.min(LV.length-1,c.diff|0))].name.toUpperCase():'');
  $('ldA').src=c.meLogo||dflt;$('ldAn').textContent=c.clubName||'You';$('ldAs').textContent=String(c.meName||'YOU').toUpperCase();
  $('ldBox').style.display=two?'':'none';document.querySelector('.ldVs').style.display=two?'':'none';
  if(two){$('ldB').src=c.oppLogo||dflt;$('ldBn').textContent=c.oppName||'Opponent';$('ldBs').textContent='RIVAL'}
  fill.style.transition='none';fill.style.width='0';void fill.offsetWidth;fill.style.transition='';tx.textContent='GETTING READY';
  if(!await go('load'))return;
  try{await HLSkin.apply(c.me,'p',c.meKey,prog(0,two?.5:1));if(c.opp){tx.textContent='BUILDING OPPONENT';await HLSkin.apply(c.opp,'c',c.oppKey,prog(.5,1))}}catch(e){console.error(e)}
  fill.style.width='100%';tx.textContent='TIP OFF!';
  CLUB.d=CLUB.d||CLUB.me.src;CLUB.me.src=c.meLogo||CLUB.d;CLUB.opp.src=c.oppLogo||CLUB.d;   // club logos on the scoreboard
  MF.mode=c.ctx;MF.cfg=c;CLN.en=c.ctx!=='training';CLN.lvl=Math.max(0,Math.min(LV.length-1,c.diff|0));
  newGame();await go('game');HLSkin.finish()}   // crying / rejoicing frames are finished in the background once the match runs
 window.matchEnd=async()=>{   // the final whistle (called after the winner banner) -> Match Result screen (tournament AND quick match)
  if(MF.mode==='training'){newGame();CD.t=3;return}
  pend=null;
  if(MF.mode==='tournament'){   // hand the score to the bracket now; if that was your LAST match of the tournament it answers with the results data
   pend=await new Promise(res=>{resCb=res;post(sf,{hlResult:{me:GAME.p,opp:GAME.c}});setTimeout(()=>res(null),800)});resCb=null}
  if(MF.mode==='quick')post(sf,{hlPreRandom:1});
  const c=MF.cfg||{},A=STATS.p,B=STATS.c,pc=s=>s.fga?Math.round(s.fgm/s.fga*100):0;
  try{window.YTP&&YTP.score(GAME.p)}catch(e){}
  go('match',{hlMatch:{label:'FULL TIME',next:MF.mode==='tournament',
   a:{name:c.clubName||'You',logo:CLUB.me.src,pts:GAME.p,sub:'YOU - '+String(c.meName||'').toUpperCase()},
   b:{name:c.oppName||'Opponent',logo:CLUB.opp.src,pts:GAME.c,sub:'RIVAL - '+LV[CLN.lvl].name.toUpperCase()},
   stats:[['Field goals',A.fgm,B.fgm],['Shots',A.fga,B.fga],['3-pointers',A.tp,B.tp],['Shooting %',pc(A),pc(B),'%']]}})};
 addEventListener('message',e=>{const d=e.data||{};
  if(d.hlPre){const q=d.hlPre;setTimeout(()=>{try{if(q.me)HLSkin.apply(q.me,'p',q.meKey,()=>{},true);HLSkin.apply(q.opp,'c',q.oppKey,()=>{},true)}catch(e){}},1800);return}   // build the next match's characters in the background (after the result screen has swiped in)
  if(d.hlMatchAct){const a=d.hlMatchAct;   // buttons of the Match Result screen
   if(a==='menu')goMenu();
   else if(MF.mode==='tournament'){if(pend&&pend.results)go('results',{hlResults:pend.results});else go('select')}   // NEXT -> results screen if the tournament is over, otherwise the tournament grid for the next match
   else post(sf,{hlRandom:1});   // quick match: PLAY AGAIN = another random match
   return}
  if(d.hlOutDone){if(outDone)outDone();return}
  if(d.hlApplied){if(resCb){const f=resCb;resCb=null;f(d)}return}
  if(d.hlResAct){if(d.hlResAct==='again')go('select',{hlCtx:'tournament'});else go('menu');return}
  if(d.hlMenu){fs();const a=d.hlMenu;if(a==='tournament'||a==='training')go('select',{hlCtx:a});else if(a==='quick-match')post(sf,{hlRandom:1});else if(a==='credits')go('cred');else if(a==='credits-back')go('menu')}
  else if(d.hlBack)go('menu');
  else if(d.hlStart){fs();begin(d.hlStart)}});
}