// ---- BALL PROTECTION: the clone knows you will try to slap the ball away. It watches your distance and your slap, and answers with a burst
// (a sprinting ball carrier cannot be stripped or stunned), a jump over the slap, backing off to keep a gap, or an early shot. Runs in the clone's window.
function aiProtect(dt,L,o,px,pvx){ // true = this frame was spent protecting the ball
 const ai=CLN.ai,d=px-x,ad=Math.abs(d),inF=d*o.face,closing=d>0?-pvx:pvx;
 const can=!o.stn&&!o.thr&&!o.dunk&&!o.shotOn&&!o.tp&&o.state!=='jump';                       // you could still go for the ball
 const slapping=can&&!!(o.stl&&!o.stl.hit)&&inF>-90&&inF<265;                                  // your slap is on its way and would reach him
 ai.pT=(ai.pT||0)-dt;ai.dgCd=(ai.dgCd||0)-dt;
 if(!slapping)ai.seen=false;else if(!ai.seen){ai.seen=true;ai.rx=Math.random()<Math.min(.95,.32+L.steal*1.0)}   // does he notice this slap in time? (better on harder levels)
 if(sprT>0)return false;
 // 1) he saw the slap coming: sprint out of it, or jump over it
 if(slapping&&ai.rx){ai.rx=false;
  if(cdT<=0){face=d<0?1:-1;startSprint(face);ai.pT=.5;ai.pm='';return true}                      // turn and burst away from the slap
  if(ai.dgCd<=0){keys.j=true;ai.dodge=1;ai.dgCd=1.1;ai.pT=.4;ai.pm='';return true}}
 // 2) you are closing in: keep away from you
 const threat=can&&ad<360&&closing>140&&inF>-150;                       // you are really running at him (a player just standing there is no threat)
 if(!threat){if(ai.pT<=0)ai.pm='';return false}
 if(ai.pT<=0){ai.pm='';const r=Math.random();
  if(d<0){                                                            // you are chasing him from behind: sprint for the rim
   if(cdT<=0&&r<.15+L.sprint*.7){startSprint(1);ai.pT=.5;return true}
   ai.pT=.3}
  else{                                                               // you are between him and the rim
   if((x<=LX+330||r<.15)&&ai.dgCd<=0){keys.j=true;ai.dodge=1;ai.dgCd=1.1;ai.pT=.5;return true}       // cornered (or a fake): jump over you
   if(RX-x<780&&r<.4&&Math.abs(vx)<120){ai.pm='shoot';ai.pT=.3}                                       // close enough: get the shot off early
   else{ai.pm='back';ai.pT=.45+Math.random()*.35}}}                                                   // otherwise back off and keep a gap
 if(ai.pm==='shoot'){face=1;if(ai.style<0.55)keys.j=true;else shootNow();return true}
 if(ai.pm==='back'&&x>LX+300){ai.mv=-1;ai.dirT=.2;keys.l=true;
  if(cdT<=0&&ad<230&&Math.random()<dt*3){face=-1;startSprint(-1)}           // burst away from you
  return true}
 return false}
function aiPower(dt,L,o,px){ if(!CPUON)return; // runs inside the clone's window: x, drib, jball, state ... are the clone's; o = you
 const have=drib||jball,air=state==='jump',oHave=!!(o.drib||o.jball),b=sball,now=performance.now();
 for(const c of CPUA){if(!(c.t0==null||now-c.t0>=PUCD*1000)||PU[c.i].on())continue;
  let r=0;
  switch(c.key){
   case 'S':r=have?0.5:0;break;                                                                          // gravity well: bend its shots in
   case 'R':r=have&&!air?0.4:0;break;                                                                    // high jump
   case 'Q':r=((have&&x<RX-600)||(!have&&oHave)||(!have&&b&&Math.abs(b.x-x)>500))?0.35:0;break;         // surge: run
   case 'E':r=(have||oHave)?0.22:0;break;                                                                // time warp
   case 'A':r=oHave?0.4:0;break;                                                                         // stone: your hoop is blocked while you attack
   case 'Z':r=(have&&!air&&x<RX-650)?0.2:0;break;                                                        // teleport dunk
  }
  if(r&&Math.random()<r*(0.5+0.5*L.sprint)*dt){PU[c.i].o();if(PU[c.i].on())c.t0=now}}}
// ---- the AI brain. Runs INSIDE the clone's mirrored world: it attacks the right hoop (RX), defends the left one (LX). ----
function aiPlan(L){
  const ai=CLN.ai,r=Math.random();
  if(r<L.three){ai.plan='three';ai.tx=RX-THREE-45-Math.random()*60}
  else if(r<L.three+(1-L.three)*L.dunk){ai.plan='dunk';ai.jd=380+Math.random()*80;ai.tx=RX-ai.jd}
  else{ai.plan='mid';ai.tx=RX-(330+Math.random()*250)}
  ai.style=Math.random()}
function aiThink(dt){
  const L=LV[CLN.lvl],o=CLN.s,ai=CLN.ai,px=WORLD-o.x,pvx=-o.vx;   // you, as seen from the clone's mirrored world
  keys.l=keys.r=keys.j=false;
  ai.stealCd-=dt;ai.hold+=dt;ai.dirT-=dt;
  if(dunk||tp||shotOn||thr){ai.mv=0;return}                     // committed to a shot / dunk: just let the animation play
  aiPower(dt,L,o,px);
  const have=drib||jball,b=sball,air=state==='jump';
  // slap-stun: if you are within reach (and not already stunned / protected) the clone slaps you too
  if(!have&&!air&&!stl&&ai.stealCd<=0&&!o.stn&&!(o.stnI>0)&&!o.thr&&!o.dunk&&!o.shotOn&&!o.tp&&Math.abs(o.hy-hy)<150&&(px-x)*face>-40&&(px-x)*face<190&&Math.random()<0.06+L.steal*0.1){ai.stealCd=L.stealCd*(0.8+Math.random()*0.5);startSteal(L.steal)}
  if(have&&!ai.had){ai.had=true;ai.hold=0;aiPlan(L)}
  if(!have)ai.had=false;
  // Smooth point-to-point motion (no bang-bang): it only starts moving when the target is further than a dead zone, keeps going in ONE direction,
  // and stops by itself once its braking distance reaches the target. A short pause after each start/stop means it can never flicker left/right.
  const go=(tx,start)=>{start=start||60;const d=tx-x,brake=vx*vx/(2*GDEC);
    if(ai.mv===0){if(Math.abs(d)>start&&ai.dirT<=0){ai.mv=Math.sign(d);ai.dirT=0.25}}
    else if(Math.sign(d)!==ai.mv||Math.abs(d)<=Math.max(start*0.4,brake*0.9+6)){ai.mv=0;ai.dirT=0.25}
    if(ai.mv>0)keys.r=true;else if(ai.mv<0)keys.l=true;
    return ai.mv===0&&Math.abs(d)<=start};
  const sprintTo=d=>{if(!air&&sprT<=0&&cdT<=0&&Math.abs(d)>520&&Math.random()<L.sprint)startSprint(Math.sign(d))};
  if(air)ai.mv=0;else ai.dodge=0;
  if(have){
    if(!air&&(x>RX-150||ai.hold>12)&&ai.plan!=='dunk'){ai.plan='dunk';ai.jd=400;ai.tx=x}   // too close to the rim to shoot, or stuck: go up and dunk
    if(!air&&!(ai.plan==='dunk'&&x>ai.tx-220)&&aiProtect(dt,L,o,px,pvx))return;               // you want to steal it: protect the ball first
    if(air){                                                    // in the air with the ball: dunk when in range, otherwise release at the top of the jump
      keys.r=ai.plan==='dunk'&&x<RX-60;
      if(jball){
        if(ai.plan==='dunk'||RX-x<350){if(canDunk())shootNow()}
        else if(jt/jAT>=0.5&&face===1&&x<=RX-150&&(!ai.dodge||RX-x<=THREE+140))shootNow()}
      return}
    if(ai.plan==='dunk'){                                       // drive: run at the rim, take off, slam
      if(x>=ai.tx)keys.j=true;else sprintTo(ai.tx-x);
      keys.r=x<RX-60;return}
    const arrived=go(ai.tx,30);
    if(!arrived){sprintTo(ai.tx-x);return}
    if(Math.abs(vx)>=60)return;                                 // let him come to a stop before shooting
    face=1;                                                     // turn to the hoop instantly (no key presses, so nothing flickers)
    if(ai.style<0.55)keys.j=true;                               // jump shot
    else shootNow();                                            // set shot
    return}
  // ---- no ball ----
  if(b&&b.ph!=='net'){                                          // loose ball: go get it (it may be airborne, so lead it)
    const bx=b.x+b.vx*(b.ph==='roll'||b.ph==='rest'?0.15:0.3),d=bx-x;
    go(bx,25);sprintTo(d);
    if(!air&&Math.abs(b.x-x)<130&&b.ph==='air'&&b.y<GROUND-420&&b.vy>-200&&(b.age||0)>0.3)keys.j=true;   // jump for a high rebound
    if(b.by==='p'&&b.ph==='air'&&!b.rolled&&Math.abs(b.x-x)<170&&b.y<GROUND-420){b.rolled=1;if(!air&&Math.random()<L.block)keys.j=true}  // rim protection
    return}
  if(o.drib&&!o.thr&&!o.shotOn&&!o.dunk){                       // you have the ball: defend, stay between you and the left hoop, try to steal
    const gap=px-x;let tx=Math.max(LX+260,px-85+pvx*0.3);if(gap<-20)tx=px+pvx*0.3;   // aim slightly ahead of where you are going
    go(tx,60);sprintTo(px-x);
    if(Math.abs(gap)<105&&ai.stealCd<=0&&o.state!=='jump'){ai.stealCd=L.stealCd*(0.8+Math.random()*0.5);startSteal(L.steal)}
    return}
  const shooting=o.thr||o.shotOn||(o.state==='jump'&&o.jball);  // you are shooting: sometimes jump to contest it
  if(shooting&&!ai.contested&&Math.abs(px-x)<230&&!air){ai.contested=true;if(Math.random()<L.block)keys.j=true}
  if(!shooting)ai.contested=false;
  go(WORLD/2+300,60)}

function stepClone(dt){
  if(!CLN.en)return;
  const n0=fxs.length;
  swapActor();
  try{
    if(sball)mirB(sball);
    if(!stn&&GAME.pause<=0&&GAME.over<=0)aiThink(dt);else keys.l=keys.r=keys.j=false;
    stepActor(dt);
    if(GAME.pause<=0&&GAME.over<=0&&CD.t<=0)sfxDrib(SFXC,dt,0.75);   // opponent dribble sound (its state is swapped in here)
    stepStone(RDT);stepWell(RDT);stepWarp(RDT);stepSurge(RDT);stepRocket(RDT);   // its power-ups (STONE/WELL/... are its own copies right now)
  }finally{if(sball)mirB(sball);swapActor()}
  for(let i=n0;i<fxs.length;i++){const e=fxs[i];e.x=WORLD-e.x;e.f=-(e.f||1)}   // effects the clone made were created in the mirrored world
}

// ---- drawing the clone: same sprites, drawn in the mirrored world, plus a cyan ring + tag so you can tell it from you ----
function drawThreeLines(){
  ctx.save();ctx.strokeStyle='rgba(255,255,255,.6)';ctx.fillStyle='rgba(255,255,255,.75)';ctx.lineWidth=3/VS;ctx.font='bold '+(12/VS)+'px system-ui';ctx.textAlign='center';
  for(const X of[RX-THREE,LX+THREE]){ctx.beginPath();ctx.moveTo(X,GROUND-4);ctx.lineTo(X,GROUND+24);ctx.stroke()}
  ctx.restore()}
function drawPlayerRing(){ctx.save();ctx.strokeStyle='rgba(80,210,255,.85)';ctx.lineWidth=4/VS;ctx.beginPath();ctx.ellipse(x,GROUND+8,58,12,0,0,7);ctx.stroke();ctx.restore()} // marks YOU
function drawClone(){
  if(!CLN.en)return;
  swapActor();
  try{ctx.save();ctx.translate(WORLD,0);ctx.scale(-1,1);
    drawSurge();drawActorShadow();drawActorBody();drawTp();
    if(sball)mirB(sball);drawWell();if(sball)mirB(sball);
    ctx.restore()}
  finally{swapActor()}}
function drawHud(){
  ctx.save();drawScoreboard();
  ctx.textAlign='left';drawPowerHud();
  if(GAME.toastT>0){ctx.textAlign='center';ctx.font='bold 26px system-ui';ctx.lineWidth=6;ctx.strokeStyle='rgba(0,0,0,.75)';ctx.fillStyle='#fff';ctx.globalAlpha=Math.min(1,GAME.toastT*2);ctx.strokeText(GAME.toast,700,200);ctx.fillText(GAME.toast,700,200)}
  ctx.restore()}

