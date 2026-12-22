// ---- scoring: the ball dropping through the net ('net' phase) of either hoop ----
function scoreCheck(){
  const b=sball;if(!b||!(b.ph==='net'||b.nt)||b.sc||dry)return;b.sc=1;
  const left=b.x<WORLD/2;
  if(left&&oppHoopBlocked()){ // stone hoop: nothing goes in, the ball bounces off
    b.ph='air';b.sc=0;b.nt=0;b.hi=0;b.y=LIPY-BR-4;b.vy=-Math.abs(b.vy)*0.4-250;b.vx=160+Math.random()*120;toast('STONE HOOP - NO BASKET');return}
  if(!left&&(PUC[0].ph===1||PUC[0].ph===2)){b.ph='air';b.sc=0;b.nt=0;b.hi=0;b.y=LIPY-BR-4;b.vy=-Math.abs(b.vy)*0.4-250;b.vx=-(160+Math.random()*120);toast('STONE HOOP - NO BASKET');return}
  if(GAME.pause>0||GAME.over>0)return;
  if(!CLN.en){if(!left){GAME.p+=b.d>=THREE?3:2;sfxScore(b,true)}return}
  const pts=b.d>=THREE?3:2;{const s=STATS[left?'c':'p'];s.fgm++;if(pts===3)s.tp++}
  if(left){GAME.c+=pts;GAME.last='c';cry={t:0,dur:1.92,w:1};cryC={t:0,dur:2.16,a:'rejoice',w:1}}else{GAME.p+=pts;try{window.YTP&&YTP.score(GAME.p)}catch(e){}GAME.last='p';cry={t:0,dur:2.16,a:'rejoice',w:1};cryC={t:0,dur:1.92,w:1}}
  GAME.pause=2.4;sfxScore(b,!left);if(GAME.bz>0){GAME.bzHit=1;GAME.bzT0=performance.now()}}   // scored after the clock hit 0 with the ball already in the air = BUZZER BEATER
const FD={t:0},CD={t:0};   // FD = fade-in after the blackout, CD = 3 s countdown before a match
function gameStep(dt){
  if(GAME.toastT>0)GAME.toastT-=dt;if(FD.t>0)FD.t-=dt;
  for(const c of [cry,cryC])if(c&&c.w){c.wt=(c.wt||0)+dt;if(c.wt>2.5)c.w=0}   // failsafe: never wait longer than 2.5 s to land
  if(cry&&!cry.w){cry.t+=dt;if(cry.t>=cry.dur)cry=null}
  if(cryC&&!cryC.w){cryC.t+=dt;if(cryC.t>=cryC.dur)cryC=null}
  STL.p-=dt;STL.c-=dt;STL.pc-=dt;
  if(!CLN.on&&(drib||jball)&&sball&&sball.ph!=='net')sball=null;   // ONE BALL: if it is in your hands there can never also be a loose one
  if(GAME.over>0){GAME.over-=dt;if(GAME.over<=0)matchEnd();return}
  if(GAME.pause>0){GAME.pause-=dt;if(GAME.pause<=0){GAME.pause=0;if(GAME.bz>0||GAME.bzHit){GAME.bz=0;GAME.bzHit=0;timeUp();if(GAME.over<=0){setupPositions(GAME.last==='c'?'p':'c');FD.t=0.4;SFX.play('whistle')}}else{setupPositions(GAME.last==='c'?'p':'c');FD.t=0.4;SFX.play('whistle')}}}
  else if(GAME.bz>0){GAME.bz-=dt;const b=sball;if(GAME.bz<=0||!b||b.ph==='roll'||b.ph==='rest'){GAME.bz=0;timeUp()}}   // grace after the buzzer: wait for the ball in the air to go in (or to miss)
  else if(CLN.en&&GAME.time>0){GAME.time-=dt;if(GAME.time<=0){GAME.time=0;const b=sball;if(b&&!b.sc&&(b.ph==='air'||b.ph==='net'||b.ph==='fall')&&(b.by==='p'||b.by==='c'))GAME.bz=4;else timeUp()}}}
// full time: the winner celebrates, the loser cries (held for the whole 'over' time, so at least 3 s on screen)
function timeUp(){if(GAME.p===GAME.c&&MF.mode==='tournament'){GAME.time=30;try{scorePopup('overtime')}catch(e){toast('OVERTIME')}}else{GAME.time=0;GAME.over=5;try{scorePopup(GAME.p>GAME.c?'won':GAME.c>GAME.p?'lost':'draw')}catch(e){}GAME.msg=GAME.p>GAME.c?'YOU WIN!':GAME.c>GAME.p?((MF.cfg&&MF.cfg.oppName||'THE CLONE').toUpperCase()+' WINS!'):'DRAW!';
  if(GAME.p!==GAME.c){const pw=GAME.p>GAME.c;cry=pw?{t:0,dur:5,a:'rejoice',w:1}:{t:0,dur:5,w:1};cryC=pw?{t:0,dur:5,w:1}:{t:0,dur:5,a:'rejoice',w:1}}}}
// ---- big countdown (3, 2, 1 pictures, then GO) and the BUZZER BEATER banner, drawn on the canvas ----
const CDI={};for(const k of['3','2','1','go','won','lost','draw']){const i=new Image();i.src='img/cd_'+k+'.png';CDI[k]=i}
function cdPic(k,cx,cy,h,sc,al){const im=CDI[k];if(!im.complete||!im.naturalWidth)return;const hh=h*sc,ww=hh*im.naturalWidth/im.naturalHeight;ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,al));ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=24;ctx.drawImage(im,cx-ww/2,cy-hh/2,ww,hh);ctx.restore()}
function drawCDfx(post){const now=performance.now(),e=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
  if(!post&&CD.t>0){const n=Math.max(1,Math.ceil(CD.t)),p=1-(CD.t-(n-1));cdPic(String(n),700,300,250,1.45-0.45*e(p*3.2),p>0.85?(1-p)/0.15:1)}
  if(post&&CD.g0){const t=(now-CD.g0)/1000;if(t<1.1)cdPic('go',700,300,190,t<0.18?0.5+2.8*t:1+0.05*Math.sin(t*8),t>0.8?(1.1-t)/0.3:1);else CD.g0=0}
}


// ---- score sounds: the net sound depends on HOW the ball went in; then the crowd erupts (or groans if the opponent scored) ----
function sfxScore(b,mine){const k=b.dsl?'dunk_slam':b.rh?'rim_in':b.bb?'bank_in':'swish';SFX.play(k,1);
 setTimeout(()=>{SFX.play('cheer_score',mine?1:0.9);SFX.swell(1.1,3)},280);scoreFx(b,mine)}