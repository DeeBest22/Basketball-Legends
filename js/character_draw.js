function drawActorShadow(){
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,GROUND+8,48*Math.max(0.15,1-hy/700),9*Math.max(0.15,1-hy/700),0,0,7);ctx.fill();
 const sb=(state==='sprint'&&drib)?sdBall():null;
  if(sb){const sc=1-0.3*(1-sb.k);ctx.fillStyle='rgba(0,0,0,'+(0.12+0.13*sb.k)+')';ctx.beginPath();ctx.ellipse(x+face*sb.x,GROUND+1,30*sc,6*sc,0,0,7);ctx.fill()}
}
function drawActorBody(){
 const cr=myCry();if(cr && !cr.w && imgs[cr.a||'cry']){  // whoever just conceded a basket (you or the clone) cries: skeletal 'cry' animation (works with every skin)
  const an=cr.a||'cry',ca=A[an],ci=imgs[an][Math.min(Math.floor(cr.t*1000/ca.ms),ca.frames.length-1)];
  if(ci&&ci.complete&&ci.naturalWidth){ctx.save();ctx.translate(x,GROUND-ca.contact-hy);ctx.scale(face,1);ctx.drawImage(ci,-ca.ax,0,ca.w,ca.h);ctx.restore();lastDraw={im:ci,a:ca,hy:hy,face:face};return}
 }
 const sb=(state==='sprint'&&drib)?sdBall():null;
 const a=A[state],n=a.frames.length;let i=Math.floor(animT/a.ms);
 i=state==='jump'?Math.min(i,n-1):((i%n)+n)%n;
 const im=imgs[state][i];
 if(dunk&&rigOK()){const ri=tp&&tp.ph==='in'&&tp.t<0.4;if(ri){ctx.save();ctx.beginPath();ctx.rect(0,-10000,10000,10000+tpY());ctx.clip()}drawDunk();if(ri)ctx.restore()}
 else if(thr&&rigOK()){drawRig()}
 else if(stn&&rigOK()&&state!=='jump'){drawStunned()}
 else if(stl&&rigOK()&&state!=='jump'&&state!=='sprint'){drawSteal()}
 else if(loaded===total&&im){ctx.save();const out=tp&&tp.ph==='out';if(out){ctx.beginPath();ctx.rect(0,tpY(),10000,10000);ctx.clip();ctx.globalAlpha=Math.sin(tp.t*160)>-0.6?1:0.55}ctx.translate(x+(out?Math.round(Math.sin(Math.floor(tp.t*45)*91.7)*5):0),GROUND-a.contact-hy);ctx.scale(face,1); // scan-line wipe with a slight glitch while teleporting
 
  if(state==='jump'&&jball&&BALLIMG.complete&&BALLIMG.naturalWidth){const hp=JH[i],t0=Math.max(0,Math.min(1,(310-hp[1])/150)),t=t0*t0*(3-2*t0),ox=BOX+(BOXU-BOX)*t,oy=BOY+(BOYU-BOY)*t;ctx.drawImage(BALLIMG,hp[0]-(a.ax||AX)+ox-BR,hp[1]+oy-BR,BR*2,BR*2)}
  ctx.drawImage(im,-(a.ax||AX),0,a.w,a.h);
  if(sb&&BALLIMG.complete&&BALLIMG.naturalWidth){ctx.save();ctx.translate(sb.x,sb.y);ctx.scale(sb.sx,sb.sy);ctx.rotate(sb.rot);ctx.drawImage(BALLIMG,-BR,-BR,BR*2,BR*2);ctx.restore();
   ctx.save();ctx.beginPath();ctx.arc(sb.hx,sb.hy,SDHR,0,7);ctx.clip();ctx.drawImage(im,-(a.ax||AX),0,a.w,a.h);ctx.restore()} // ball in front of the body, fist back on top of it
  ctx.restore();lastDraw={im:im,a:a,hy:hy,face:face};}
 else{ctx.fillStyle='#fff';ctx.font=(20/VS)+'px system-ui';ctx.fillText('Loading '+loaded+'/'+total,20/VS,GROUND-GSY/VS+70/VS)}
 if(stl&&rigOK()&&(state==='jump'||state==='sprint'))drawStealHand();
 if(stn&&rigOK()&&state==='jump')drawStunAir();
 if(dbg){ctx.strokeStyle='#0f0';ctx.lineWidth=1/VS;ctx.beginPath();ctx.moveTo(x,GROUND-120);ctx.lineTo(x,GROUND+20);ctx.moveTo(0,GROUND);ctx.lineTo(WORLD,GROUND);ctx.stroke()}
}
