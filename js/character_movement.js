function stepActor(dt){
 if(stnI>0)stnI-=dt;if(stn)stepStun(dt);
 const cr=myCry();let W=0; // a basket was scored: first finish the jump/dunk and LAND (cr.w = still waiting), then freeze on the ground while the cry / rejoice plays
 if(cr&&cr.w){if(state!=='jump'&&!dunk&&!shotOn&&!hy)cr.w=0;else{W=1;sprT=0}}
 if(cr&&!cr.w){vx=0;jbuf=0;return}
 const dir=(shotOn||W)?0:(keys.r?1:0)-(keys.l?1:0);
 if(!thr){const ft=faceTarget();if((drib||jball)&&!dunk)face=1;else if(ft)face=ft;else if(sprT>0)face=sprD;else if(dir)face=dir}
 const jmp=state==='jump',air=jmp&&jt<jAT;if(sprT<=0&&cdT>0)cdT-=dt;if(dlT>0)dlT-=dt;if(tooClose>0)tooClose-=dt;if(noShotT>0)noShotT-=dt;
 const acc=air?AACC:GACC,dec=air?ADEC:GDEC;
 if(shotOn)vx*=Math.exp(-7*dt);
 else if(sprT>0&&!air){sprT-=dt;if(sprT<=0)cdT=SPRCD;vx+=sprD*SPRACC*dt;vx=Math.max(-SPRV,Math.min(SPRV,vx));}
 else if(dir){const turn=Math.sign(vx)===-dir?2:1;if(Math.abs(vx)<MAXV||Math.sign(vx)!==dir)vx+=dir*acc*turn*dt;}
 else{const d=dec*dt;vx=Math.abs(vx)<=d?0:vx-Math.sign(vx)*d;}
 if(sprT<=0&&Math.abs(vx)>MAXV&&dir){vx-=Math.sign(vx)*(air?500:3000)*dt;if(Math.abs(vx)<MAXV)vx=Math.sign(vx)*MAXV}
 x+=vx*dt*aS();
 if(shotOn)stepShot(dt);
 else if(jmp){jt+=dt;let tA;if(jt<jAT){const p=jt/jAT;hy=4*HP*jH*p*(1-p);tA=T0+(T1-T0)*p;}else if(!W&&(keys.j||jbuf)){startJump(dir);hy=0;tA=T0;}else if(jt<jAT+(dir?0.09:LAND)){hy=0;tA=T1+(35-T1)*Math.min(1,(jt-jAT)/LAND);}else{hy=0;if(jball){jball=false;drib=true}setState((dir||Math.abs(vx)>40)?'run':'idle');tA=-1}animT=tA<0?(state==='run'?6*A.run.ms:0):tA/0.75*A.jump.ms;}
 else{
   if(!W&&(keys.j||jbuf)){startJump(dir);}
   else if(sprT>0){setState('sprint');animT+=(sprD!==face?-1:1)*dt*1000*Math.max(0.7,(pin?SPRV:Math.abs(vx))/SPRV*1.15);if(animT<0)animT+=A.sprint.frames.length*A.sprint.ms*1000;sdT+=dt;}
   else if(dir||Math.abs(vx)>40){setState(drib?'rundribble':'run');{const bk=Math.sign(Math.abs(vx)>40?vx:dir)!==face;animT+=(bk?-1:1)*dt*1000*Math.min(drib?2:99,Math.max(0.5,(pin?MAXV:Math.abs(vx)*aS())/300));if(animT<0)animT+=A.run.frames.length*A.run.ms*1000}}
   else if(drib){setState('dribble');animT+=dt*1000;}
   else{setState('idle');animT+=dt*1000;}
 }
 {const px=x;x=Math.max(120,Math.min(WORLD-120,x));pin=px!==x;if(pin)vx=0;}
 if(ghostT>0)ghostT-=dt;
  if(tp)stepTp(dt);if(!stn)tryPickup();if(dunk){stepDunk(dt);jt=dunk?0.4:jAT+LAND+0.01;vx=0}rimVel+=(-900*(rimOff-rimEq)-40*rimVel)*dt;rimOff+=rimVel*dt;if(thr)stepThrow(dt);if(stl)stepSteal(dt);
}
