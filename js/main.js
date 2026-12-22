function frame(now){
 sfxState();
 if(paused||menuOn){last=now;requestAnimationFrame(frame);return}
 if(CD.t>0){CD.t-=Math.min(0.05,(now-last)/1000);last=now;if(CD.t<=0){CD.t=0;SFX.play('whistle');CD.g0=performance.now();keys.l=physKeys.l;keys.r=physKeys.r;keys.j=false}try{draw(now);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();drawCDfx(0)}catch(err){console.error(err)}requestAnimationFrame(frame);return}   // PAUSED: game frozen (the last frame stays on the canvas)
 const raw=(now-last)/1000;fps+=((1/Math.max(raw,0.001))-fps)*0.1;let dt=Math.min(0.05,raw);last=now;const rdt=dt;if(hitstop>0){hitstop-=dt;dt*=0.05}shk*=Math.exp(-11*rdt);if(dnkT>0)dnkT-=rdt;
  stepActor(dt*pWS());
 // the whole court fits on screen, so there is no sideways scrolling (cx stays 0); only scroll up if the player or ball would leave the top of the view
 {let hi=GROUND-hy-(state==='jump'?420:320);const b=sball;if(b&&b.rt<1.2&&b.ph!=='air'&&b.ph!=='net')hi=Math.min(hi,b.y-BR);cyS+=(Math.max(0,GROUND-GSY/VS+90-hi)-cyS)*Math.min(1,dt*8)}
 sfxTick(dt);RDT=dt;stepStone(dt*worldS());stepWell(dt);stepWarp(dt);stepSurge(dt);stepRocket(dt);stepClone(dt*worldS());gameStep(dt);updFx(dt);updBall(sball&&sball.by==='c'?dt*worldS():dt*pWS());scoreCheck();updHoop(dt*worldS()*pWS());sfxPlayerDrib(dt);try{draw(now)}catch(err){console.error(err)}requestAnimationFrame(frame);
}
function draw(now){
 // court
 const SXs=(Math.random()-.5)*shk*2,SYs=(Math.random()-.5)*shk*2;ctx.setTransform(DPR,0,0,DPR,0,0);drawArena();ctx.save();ctx.setTransform(DPR*VS,0,0,DPR*VS,-cx*DPR*VS+SXs*DPR,DPR*(GSY-VS*GROUND+VS*cyS)+SYs*DPR); // whole court scaled by VS to fit the screen
 if(dbg)for(let k=1;k<=6;k++){const yy=GROUND-k*150;ctx.fillStyle='rgba(255,255,255,.3)';ctx.fillRect(0,yy,WORLD,1/VS);ctx.fillStyle='rgba(255,255,255,.75)';ctx.font=(13/VS)+'px system-ui';ctx.fillText(k*150+' px',cx+8/VS,yy-4/VS)}
 // hoops: right = yours, left = your opponent's (same art, mirrored about its own centre)
 {const ok=i=>i.complete&&i.naturalWidth,place=(h,fn)=>{ctx.save();if(h.sg<0){ctx.translate(2*h.cx,0);ctx.scale(-1,1)}fn(h.cx,h.cx-615.5*HS,RY-258*HS+(h===HR?rimOff:(h===HL&&CLN.en&&CLN.s?CLN.s.rimOff:0)),h.net);ctx.restore()};
 drawBallShadow();
 for(const h of HOOPS)place(h,(C,X0,Y0)=>{
  // the stand (backboard + support arm) is drawn here, behind the rim
  if((h===HL&&STONE.p>=1)||(h===HR&&PUC[0].p>=1))return; // fully stone: the normal hoop is replaced
  if(ok(STANDIMG))ctx.drawImage(STANDIMG,C+STAND.ox,RY+STAND.oy,STAND.w,STAND.h); // fixed: does not bend with the rim
  if(ok(hoopImgs.back))ctx.drawImage(hoopImgs.back,X0,Y0,1228*HS,1280*HS)});
  drawShotBall(); // between the back of the rim and the net cords, so the ball drops inside the net
 for(const h of HOOPS)place(h,(C,X0,Y0,N)=>{
  if(!(h===HL&&STONE.p>=1)&&!(h===HR&&PUC[0].p>=1)){ctx.save();ctx.translate(X0,Y0);N.drawRopes(ctx,HS,{x0:0,y0:0});ctx.restore();
  if(ok(hoopImgs.front))ctx.drawImage(hoopImgs.front,X0,Y0,1228*HS,1280*HS)}
  if(h===HL)stoneOverlay(C);
   if(h===HR&&PUC[0].p>0){const sp=STONE.p;STONE.p=PUC[0].p;stoneOverlay(C);STONE.p=sp}});
 if(STONE.ph===2){ctx.save();ctx.font='bold '+(15/VS)+'px system-ui';ctx.textAlign='center';ctx.fillStyle='rgba(215,222,235,.9)';ctx.fillText('STONE '+Math.ceil(STONE.HOLD-STONE.t)+'s',LX,NETB+36/VS);ctx.restore()}}
  drawThreeLines();drawClone();drawPlayerRing();drawActorShadow();
 drawFx();drawTp();drawWell();drawWarp();drawSurge();drawRocket();
  drawActorBody();
 ctx.restore();
 ctx.fillStyle='#fff';ctx.font='16px system-ui';ctx.textAlign='left';
  // (old 'RIM-HOIST JAM!' banner removed: the score sticker in score_fx.js replaces it)
  if(tooClose>0){ctx.textAlign='center';ctx.fillText('Too close to the hoop: step back to shoot, or jump and press X to dunk',700,150);ctx.textAlign='left'}
  if(noShotT>0){ctx.textAlign='center';ctx.fillText(noShotMsg,700,172);ctx.textAlign='left'}
  drawWarpScreen();drawCWarpScreen();drawSurgeHud();drawRocketScreen();drawHud();
  if(WELL.on){ctx.save();ctx.textAlign='left';ctx.font='bold 14px system-ui';ctx.fillStyle=WELL.on?'rgba(205,185,255,.95)':'rgba(190,170,240,.75)';ctx.fillText('GRAVITY WELL '+Math.max(0,Math.ceil(WELL.DUR-WELL.t))+'s',14,150);ctx.restore()}

 if(GAME.pause>0&&GAME.pause<0.4&&GAME.over<=0||FD.t>0){const a=GAME.pause>0&&GAME.pause<0.4?1-GAME.pause/0.4:FD.t/0.4;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(0,0,0,'+Math.min(1,a)+')';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore()}
}
requestAnimationFrame(frame);