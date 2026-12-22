// ---- SLAP: pressing X without the ball slaps, any time, as often as you like (no ball / no opponent needed). When the hand lands it:
//   - strips the ball out of an opponent's hand (it flies away from him, towards and past you so you can run it down), or
//   - swats any loose ball that is in reach (a ball lying on the floor, bouncing or in the air).
let SLAP_STUN=false;
const STUN_TIME=0.95,STUN_IMMUNE=1.2;    // seconds stunned after your slap / seconds he cannot be stunned again right after he recovers
function slapHit(p){
  SLAP_STUN=false;
  const wx=x+face*(214-AX),wy=GROUND-A.idle.contact-hy+232,o=CLN.s;
  fxs.push({k:3,x:wx,y:wy,t:0,max:0.16,f:face});
  let res=null;
  if(CLN.en&&o&&(o.drib||o.jball)&&!o.thr&&!o.shotOn&&!o.dunk&&!o.tp){        // the opponent is carrying the ball
    const ox=WORLD-o.x,by=GROUND-o.hy-(o.drib?110:210),dx=(ox-x)*face;
    if(dx>-70&&dx<235&&Math.abs(by-wy)<170&&!(o.sprT>0)&&Math.random()<p){   // a sprinting ball carrier cannot be stripped
      o.drib=false;o.jball=false;o.pickLock=false;
      const dv=-(Math.sign(ox-x)||1);
      sball={x:ox+dv*30,y:by,vx:dv*(620+Math.random()*160),vy:-320,rot:0,w:dv*9,ph:'air',sq:0,rt:0,age:0,by:'s'};
      HR.sbn.out=0;HL.sbn.out=0;res='strip'}}
  const b=sball;
  if(!res&&b&&b.ph!=='net'&&(b.x-x)*face>-70&&(b.x-x)*face<235&&Math.abs(b.y-wy)<170){ // loose ball in reach: swat it forward
    b.ph='air';b.age=0;b.vx=face*(650+Math.random()*200);b.vy=-280;b.w=face*10;b.by='s';b.hi=0;res='swat'}
  // a slap that reaches the opponent (with the ball or without it) STUNS him: he cannot move for a couple of seconds
  if(CLN.en&&o&&!o.stn&&!(o.stnI>0)&&!o.thr&&!o.dunk&&!o.shotOn&&!o.tp&&!(o.sprT>0)){   // (a sprinting player cannot be knocked out)
    const dx=(WORLD-o.x-x)*face;
    if(dx>-70&&dx<235&&Math.abs(GROUND-o.hy-150-wy)<210){o.stn={t:0,dur:STUN_TIME};o.vx=0;o.sprT=0;o.jbuf=false;o.stl=null;o.sdB=null;SLAP_STUN=true
      if(o.drib||o.jball){const ox=WORLD-o.x,by=GROUND-o.hy-(o.drib?110:210),dv=-(Math.sign(ox-x)||1); // knocked out while holding the ball: it pops loose instead of vanishing
        o.drib=false;o.jball=false;o.pickLock=false;
        sball={x:ox+dv*30,y:by,vx:dv*(520+Math.random()*140),vy:-300,rot:0,w:dv*9,ph:'air',sq:0,rt:0,age:0,by:'s'};
        HR.sbn.out=0;HL.sbn.out=0;res='strip'}}}
  if(res==='strip'||res==='swat')SFX.play('slap_hit',1);if(SLAP_STUN)SFX.play('stun',0.8);
  return res}

// ---- SLAP ANIMATION (0.21 s): the front hand is lifted high, then whipped DOWN and forward through the ball like a real slap, leaving a smear / wind streaks. ----
// The body is drawn from the same loose pieces as the ground throw (head, torso, shoes, hands); in the air or while sprinting the hand is drawn on top of the normal frame.
const SCONT=0.085,SEND=0.30;   // contact still lands at 0.085 s; the extra time is the follow-through and a smooth recovery
// keyframes (sprite px, y down, +x = forward): t, hand x, hand y, hand rotation, body lean (px), head tilt (rad), 1 = ease-out into this key (fast whip)
// ---- STEAL CHOREOGRAPHY (sprite px, character faces right, t in seconds). Contact with the ball is at SCONT. Phases: anticipation (coil back + hand cocked) ->
// strike (the whole body lunges, front foot steps in, the other arm swings back) -> contact -> follow-through (overshoot) -> settle -> recover. Every channel is a smooth curve.
const STK={
 hx:[[0,142],[.03,150],[.052,162],[.07,192],[.085,214],[.098,221],[.115,228],[.16,213],[.23,172],[.30,142]],            // slapping hand
 hy:[[0,220],[.03,110],[.052,48],[.07,150],[.085,232],[.098,245],[.115,262],[.16,249],[.23,232],[.30,220]],
 hr:[[0,0],[.03,-1.1],[.052,-1.55],[.07,-.25],[.085,.95],[.098,1.1],[.115,1.25],[.16,1.0],[.23,.4],[.30,0]],
 tx:[[0,0],[.04,-5],[.06,-6],[.085,12],[.115,17],[.17,9],[.24,2],[.30,0]],                                          // upper body (pivots about the hips): lean + dip
 ty:[[0,0],[.04,4],[.06,5],[.085,7],[.115,8],[.17,4],[.24,1],[.30,0]],
 tr:[[0,0],[.04,-.08],[.06,-.10],[.085,.17],[.115,.24],[.17,.10],[.24,.02],[.30,0]],
 hdr:[[0,0],[.05,-.05],[.085,.12],[.115,.18],[.18,.06],[.30,0]],                                                    // head: looks at the ball, leads the lean
 hdx:[[0,0],[.06,-2],[.085,3],[.115,5],[.20,1],[.30,0]],
 hdy:[[0,0],[.06,-1],[.085,2],[.115,3],[.20,1],[.30,0]],
 sx:[[0,0],[.05,-2],[.085,9],[.115,12],[.17,5],[.30,0]],                                                            // feet: plant, step in, slide back
 ssy:[[0,1],[.06,.97],[.1,.95],[.17,.98],[.30,1]],                                                                  // crouch
 bx:[[0,0],[.06,2],[.085,-12],[.115,-14],[.2,-4],[.30,0]],                                                          // the other arm swings back for balance
 by:[[0,0],[.06,-2],[.085,-12],[.115,-10],[.2,-3],[.30,0]],
 br:[[0,0],[.06,.1],[.085,-.5],[.115,-.4],[.2,-.1],[.30,0]]};
function trk(K,t){const n=K.length;if(t<=K[0][0])return K[0][1];if(t>=K[n-1][0])return K[n-1][1];let i=0;while(t>=K[i+1][0])i++;   // monotone cubic Hermite: smooth, no wobble between keys
 const t0=K[i][0],t1=K[i+1][0],v0=K[i][1],v1=K[i+1][1],h=t1-t0,u=(t-t0)/h,sl=(v1-v0)/h;
 let m0=i>0?((K[i+1][1]-K[i-1][1])/(K[i+1][0]-K[i-1][0])+sl)/2:sl,m1=i+2<n?((K[i+2][1]-K[i][1])/(K[i+2][0]-K[i][0])+sl)/2:sl;
 if(sl===0){m0=m1=0}else{if(m0*sl<0)m0=0;if(m1*sl<0)m1=0;const lim=3*Math.abs(sl);m0=Math.sign(sl)*Math.min(Math.abs(m0),lim);m1=Math.sign(sl)*Math.min(Math.abs(m1),lim)}
 const u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*v0+(u3-2*u2+u)*h*m0+(-2*u3+3*u2)*v1+(u3-u2)*h*m1}
function stealRaw(t){const o={};for(const k in STK)o[k]=trk(STK[k],t);return o}
function stealP(t){const c=stealRaw(t),pv=stl&&stl.pv;   // a slap started right after another one: blend from where the last one was so nothing snaps
 if(pv&&t<0.07){const u=Math.min(1,t/0.07),w=u*u*(3-2*u);for(const k in c)c[k]=pv[k]+(c[k]-pv[k])*w}return c}
function skf(t){const q=stealP(t);return[t,q.hx,q.hy,q.hr,q.tx,q.hdr,0]}   // hand pose for the smear / ghost hands / hand sprite
function startSteal(p){
  if(stn||thr||dunk||shotOn||tp||drib||jball)return false;              // (with the ball in hand X shoots instead)
  if(stl&&stl.t<SCONT)return false;                                     // a new slap can start as soon as the hand has landed
  if(!rigOK()){SFX.play('steal_swipe',0.9);slapHit(p);return true}
  const pv=stl&&stl.t>0.03?stealP(stl.t):null;
  stl={t:0,a:state==='run'?Math.abs(animT):0,m:Math.abs(vx)>40?1:0,hit:false,p:p,pv};SFX.play('steal_swipe',0.9);return true}
function stepStun(dt){   // runs at the start of the stunned actor's step: no input at all, the body just stands there and wobbles
  stl=null;keys.l=keys.r=keys.j=false;jbuf=false;sprT=0;sdB=null;
  if(state!=='jump')vx=0;
  stn.t+=dt;if(stn.t>=stn.dur){stn=null;stnI=STUN_IMMUNE;if(!CLN.on){keys.l=physKeys.l;keys.r=physKeys.r;keys.j=physKeys.j}}}
function stepSteal(dt){
  if(drib||jball||thr||dunk||tp||shotOn){stl=null;return}
  const dir=(keys.r?1:0)-(keys.l?1:0),mv=Math.abs(vx)>40||dir;
  stl.t+=dt;stl.m+=((mv?1:0)-stl.m)*Math.min(1,dt*10);
  if(mv){const bk=Math.sign(Math.abs(vx)>40?vx:dir)!==face;stl.a+=(bk?-1:1)*dt*1000*Math.min(99,Math.max(0.5,(pin?MAXV:Math.abs(vx))/300));if(stl.a<0)stl.a+=24*A.run.ms*1000}
  if(!stl.hit&&stl.t>=SCONT){
    stl.hit=true;const r=slapHit(stl.p);
    }
  if(stl&&stl.t>=SEND)stl=null}
function stealHand(im,w,px,py,rot,al){ctx.save();ctx.globalAlpha=al;ctx.translate(px,py);ctx.rotate(rot);ctx.drawImage(im,-w[1]/2,-w[2]/2);ctx.restore()}
function stealFx(ox,oy){   // AIR SLASH: a curved, tapered crescent trails the hand (soft glow + bright core + two fine wind curls), then a shockwave ring, spray and air puffs where it lands (sprite px)
  const t=stl.t;if(t<0.04)return;
  const fade=t<0.115?1:Math.max(0,1-(t-0.115)/0.12);
  for(let g=1;g<=3;g++){const tt=t-g*0.009;if(tt>0.045&&tt<0.14){const q=skf(tt);stealHand(rg.hS,RIG.hS,q[1]+ox,q[2]+oy,q[3],0.3/g)}}                 // faint after-images of the hand
  if(t>0.05&&fade>0){
    const t0=Math.max(0.046,t-0.095),P=[];for(let tt=t0;tt<t;tt+=0.004){const q=skf(tt);P.push([q[1]+ox,q[2]+oy])}{const q=skf(t);P.push([q[1]+ox,q[2]+oy])}
    const n=P.length;
    if(n>3&&Math.hypot(P[n-1][0]-P[0][0],P[n-1][1]-P[0][1])>6){
      const nrm=i=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;return[-dy/L,dx/L]};
      const ribbon=(W,bulge,off,al,head,tail,blur,glow)=>{   // tapered band along the path: 0 width at the tail, W at the hand; the centre line bows into a crescent
        const Lf=[],Rt=[];for(let i=0;i<n;i++){const f=i/(n-1),[nx,ny]=nrm(i),sh=off+Math.sin(Math.PI*f)*bulge,w=W*Math.pow(f,1.2)/2;Lf.push([P[i][0]+nx*(sh+w),P[i][1]+ny*(sh+w)]);Rt.push([P[i][0]+nx*(sh-w),P[i][1]+ny*(sh-w)])}
        const gr=ctx.createLinearGradient(P[0][0],P[0][1],P[n-1][0],P[n-1][1]);gr.addColorStop(0,tail);gr.addColorStop(.55,head.replace('A',al*0.55*fade));gr.addColorStop(1,head.replace('A',al*fade));
        ctx.save();ctx.fillStyle=gr;if(blur){ctx.shadowColor=glow;ctx.shadowBlur=blur}
        ctx.beginPath();Lf.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));for(let i=n-1;i>=0;i--)ctx.lineTo(Rt[i][0],Rt[i][1]);ctx.closePath();ctx.fill();ctx.restore()};
      ribbon(52,20,0,.32,'rgba(150,215,255,A)','rgba(150,215,255,0)',16,'rgba(120,200,255,.9)');   // soft glow
      ribbon(32,18,0,.9,'rgba(255,255,255,A)','rgba(210,235,255,0)',0);                          // the crescent
      ribbon(8,15,3,1,'rgba(255,255,255,A)','rgba(255,255,255,0)',0);                              // bright core edge
      ribbon(4,24,-17,.6,'rgba(235,248,255,A)','rgba(235,248,255,0)',0);                          // wind curls
      ribbon(3,9,16,.5,'rgba(235,248,255,A)','rgba(235,248,255,0)',0)}}
  if(t>=SCONT&&t<SCONT+0.18){   // impact: flash, expanding shockwave rings, a spray of lines and a few air puffs
    const u=(t-SCONT)/0.18,q=skf(SCONT),q0=skf(SCONT-0.012),cx=q[1]+ox,cy=q[2]+oy,dir=Math.atan2(q[2]-q0[2],q[1]-q0[1]),inv=1-u;
    ctx.save();
    if(u<0.4){const gr=ctx.createRadialGradient(cx,cy,0,cx,cy,34);gr.addColorStop(0,'rgba(255,255,255,'+(0.7*(1-u/0.4))+')');gr.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(cx,cy,34,0,7);ctx.fill()}
    ctx.lineCap='round';
    for(let k=0;k<2;k++){const r=(8+(u-k*0.12)*52);if(r<=8)continue;ctx.strokeStyle='rgba(255,255,255,'+(Math.pow(inv+k*0.08,1.6)*(k?0.5:0.85))+')';ctx.lineWidth=Math.max(0.6,(5-k*2)*inv);ctx.beginPath();ctx.ellipse(cx,cy,r,r*0.58,dir-1.2,0,7);ctx.stroke()}
    for(let i=0;i<9;i++){const an=dir+(-1.15+i*0.2875),r0=10+u*18,r1=r0+8+u*24;ctx.strokeStyle='rgba(255,255,255,'+(0.9*inv)+')';ctx.lineWidth=0.8+2.6*inv*(1-Math.abs(i-4)/6);ctx.beginPath();ctx.moveTo(cx+Math.cos(an)*r0,cy+Math.sin(an)*r0);ctx.lineTo(cx+Math.cos(an)*r1,cy+Math.sin(an)*r1);ctx.stroke()}
    for(let i=0;i<8;i++){const an=dir-1.3+i*0.37+((i*53)%7)*0.03,d=14+u*(30+((i*37)%11)),rad=Math.max(0.4,(3.2-((i*29)%5)*0.45)*inv);ctx.fillStyle='rgba(235,248,255,'+(0.6*inv)+')';ctx.beginPath();ctx.arc(cx+Math.cos(an)*d,cy+Math.sin(an)*d,rad,0,7);ctx.fill()}
    ctx.restore()}
}
function stealFront(ox,oy){const k=skf(stl.t),u=Math.max(0,Math.min(1,(stl.t-0.035)/0.04));   // fist -> open slapping hand
  if(u<1)stealHand(rg.hF,RIG.hF,k[1]+ox,k[2]+oy,k[3],1-u);
  if(u>0)stealHand(rg.hS,RIG.hS,k[1]+ox,k[2]+oy,k[3],u)}
function drawSteal(){   // standing / walking: whole body from loose pieces, animated as a skeleton (feet, hips, torso, neck/head, both arms)
  const m=stl.m,r=(((Math.floor(stl.a/A.run.ms))%24)+24)%24,o=RIG.offs[r],ox=o[2]*m,oy=o[3]*m,hx=o[0]*m,hy2=o[1]*m,T=RIG.torso,H=RIG.head,p=stealP(stl.t);
  ctx.save();ctx.translate(x,0);ctx.scale(face,1);ctx.translate(-x,0);          // the loose-piece body is drawn facing right, then flipped to face
  ctx.save();ctx.translate(x-AX,GROUND-A.idle.contact-hy);
  const sh=m>0.5?[rg.run[r],RIG.run[r]]:[rg.shoes,RIG.shoes],sw=sh[0].width,shh=sh[0].height;
  ctx.save();ctx.translate(sh[1][1]+sw/2+p.sx,sh[1][2]+shh);ctx.scale(1,p.ssy);ctx.drawImage(sh[0],-sw/2,-shh);ctx.restore();       // feet plant and step into it, squashing a little
  const hipx=T[1]+ox+rg.torso.width/2,hipy=T[2]+oy+rg.torso.height*0.92;
  ctx.save();ctx.translate(hipx+p.tx,hipy+p.ty);ctx.rotate(p.tr);ctx.translate(-hipx,-hipy);                                        // everything above the hips lunges / leans together
  ctx.drawImage(rg.torso,T[1]+ox,T[2]+oy);
  ctx.save();ctx.translate(H[1]+hx+74+p.hdx,H[2]+hy2+157+p.hdy);ctx.rotate(p.hdr);ctx.drawImage(rg.head,-74,-157);ctx.restore();     // head pivots at the neck
  stealHand(rg.hB,RIG.hB,50+ox+p.bx,218+oy+p.by,p.br,1);                                                                          // the other arm swings back to balance
  stealFx(ox,oy);stealFront(ox,oy);
  ctx.restore();ctx.restore();ctx.restore()}
function drawStealHand(){   // jumping / sprinting: the normal frame is already drawn, so only the slapping hand and its effects go on top
  ctx.save();ctx.translate(x,0);ctx.scale(face,1);ctx.translate(-x,0);ctx.translate(x-AX,GROUND-A.idle.contact-hy);
  stealFx(0,0);stealFront(0,0);ctx.restore()}
// ---- STUNNED look: dizzy spiral eyes drawn OVER his eyes (they spin the whole time), a swaying body with drooping hands, and stars circling the head ----
const EYEC=new WeakMap(),EYEDEF=[[66,78,22,22],[112,78,22,22]];   // fallback eye circles (cx,cy,rx,ry on the head piece) for the default character
function eyeBoxes(img){   // find the two eyes of THIS character's head by looking for the two white eyeballs in the face (every skin/head has its eyes somewhere else)
  if(!img)return EYEDEF;if(img.complete===false)return EYEDEF;let r=EYEC.get(img);if(r)return r;r=EYEDEF;
  try{const w=img.width||img.naturalWidth,h=img.height||img.naturalHeight;if(!w||!h)return EYEDEF;
   const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);const d=g.getImageData(0,0,w,h).data,lab=new Int32Array(w*h),L=[];
   const wh=i=>{const o=i*4,R=d[o],G=d[o+1],B=d[o+2];return d[o+3]>180&&R>185&&G>185&&B>185&&Math.max(R,G,B)-Math.min(R,G,B)<40};
   for(let y=0;y<h*0.8;y++)for(let x=0;x<w;x++){const i=y*w+x;if(lab[i]||!wh(i))continue;const id=L.length+1,st=[i];lab[i]=id;let x0=x,x1=x,y0=y,y1=y,n=0;
    while(st.length){const j=st.pop(),jx=j%w,jy=(j-jx)/w;n++;if(jx<x0)x0=jx;if(jx>x1)x1=jx;if(jy<y0)y0=jy;if(jy>y1)y1=jy;
     for(const k of[j-1,j+1,j-w,j+w]){if(k<0||k>=w*h||lab[k]||Math.abs((k%w)-jx)>1||!wh(k))continue;lab[k]=id;st.push(k)}}
    L.push({x0,x1,y0,y1,n})}
   let M=L.filter(o=>o.n>=12);                                            // merge pieces of one eyeball (the iris or a glint can cut it in two)
   for(let ch=1;ch;){ch=0;out:for(let i=0;i<M.length;i++)for(let j=i+1;j<M.length;j++){const a=M[i],b=M[j];if(a.x0-3<=b.x1&&b.x0-3<=a.x1&&a.y0-3<=b.y1&&b.y0-3<=a.y1){M[i]={x0:Math.min(a.x0,b.x0),x1:Math.max(a.x1,b.x1),y0:Math.min(a.y0,b.y0),y1:Math.max(a.y1,b.y1),n:a.n+b.n};M.splice(j,1);ch=1;break out}}}
   M=M.filter(o=>{const ar=(o.x1-o.x0+1)/(o.y1-o.y0+1);return ar>0.45&&ar<2.3&&o.x1-o.x0>=4});   // eyeballs are roundish (teeth and highlights are thin strips)
   let best=null,bs=0;
   for(let i=0;i<M.length;i++)for(let j=i+1;j<M.length;j++){const a=M[i],b=M[j],ay=(a.y0+a.y1)/2,by=(b.y0+b.y1)/2,ax=(a.x0+a.x1)/2,bx=(b.x0+b.x1)/2;
    if(Math.abs(ay-by)>h*0.15||Math.abs(ax-bx)<w*0.1||Math.abs(ax-bx)>w*0.8||Math.max(a.n,b.n)>3.5*Math.min(a.n,b.n))continue;const sc=(a.n+b.n)*(1.5-(ay+by)/2/h);if(sc>bs){bs=sc;best=[a,b]}}
   if(best){best.sort((a,b)=>a.x0-b.x0);const hs=best.reduce((m,o)=>m+Math.max(o.x1-o.x0+1,o.y1-o.y0+1)/2,0)/2,sep=Math.abs((best[1].x0+best[1].x1)-(best[0].x0+best[0].x1))/2,R=Math.min(hs*2.45+3,sep/2-0.5);   // both eyes get the SAME round size, big enough to hide eyebrow + eye (but never overlapping each other)
    r=best.map(o=>[(o.x0+o.x1+1)/2,(o.y0+o.y1+1)/2-R*0.4,R,R])}
   try{console.log('[eyes]',w+'x'+h,best?'found':'NOT found, using default',JSON.stringify(r.map(e=>e.map(v=>Math.round(v)))))}catch(e){}
  }catch(e){r=EYEDEF}
  EYEC.set(img,r);return r}
function dizzyEye(cx,cy,rx,ry,t,dir){   // dazed eye: white eyeball with a small pupil rolling slowly round the edge (dir=1 clockwise, -1 anticlockwise: the two eyes roll in opposite directions)
  const pr=Math.min(rx,ry)*0.4,orx=rx-pr-1.5,ory=ry-pr-1.5,a=t*dir*15,px=cx+Math.cos(a)*orx,py=cy+Math.sin(a)*ory;
  ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,6.283);ctx.fillStyle='#fff';ctx.fill();ctx.clip();
  ctx.fillStyle='#241006';ctx.beginPath();ctx.arc(px,py,pr,0,6.283);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px-pr*0.3,py-pr*0.3,pr*0.28,0,6.283);ctx.fill();ctx.restore();
  ctx.strokeStyle='#1a0a06';ctx.lineWidth=2.2;ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,6.283);ctx.stroke()}
function dizzyStars(t,cx,cy){
  for(let i=0;i<3;i++){const a=t*5.5+i*2.094,sx=cx+Math.cos(a)*56,sy=cy+Math.sin(a)*13,sc=0.8+0.3*Math.sin(a);
    ctx.save();ctx.translate(sx,sy);ctx.rotate(t*3+i);ctx.fillStyle='#ffd23f';ctx.strokeStyle='#8a5a00';ctx.lineWidth=1.6;ctx.beginPath();
    for(let k=0;k<10;k++){const r=(k%2?3.4:8)*sc,an=k*Math.PI/5-Math.PI/2;ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r)}
    ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}}
function drawStunned(){   // standing stunned: whole body from loose pieces so the head and hands can sway
  const t=stn.t,env=Math.min(1,t/0.1)*Math.min(1,(stn.dur-t)/0.4),T=RIG.torso,H=RIG.head;
  const w=Math.sin(t*7.5)*env,w2=Math.sin(t*7.5+0.9)*env,bob=Math.sin(t*15)*env,tx=w*7,ty=5*env+bob*1.2,hx=tx*1.6,tilt=w2*0.16;
  ctx.save();ctx.translate(x,0);ctx.scale(face,1);ctx.translate(-x,0);
  ctx.save();ctx.translate(x-AX,GROUND-A.idle.contact-hy);
  ctx.drawImage(rg.shoes,RIG.shoes[1],RIG.shoes[2]);
  ctx.drawImage(rg.torso,T[1]+tx,T[2]+ty);
  ctx.save();ctx.translate(H[1]+hx+74,H[2]+ty*1.2+157);ctx.rotate(tilt);ctx.drawImage(rg.head,-74,-157);
  if(t<stn.dur-0.15){const E=eyeBoxes(rg.head);dizzyEye(E[0][0]-74,E[0][1]-157,E[0][2],E[0][3],t,1);dizzyEye(E[1][0]-74,E[1][1]-157,E[1][2],E[1][3],t,-1)}   // eyes found on THIS head piece
  ctx.restore();
  stealHand(rg.hB,RIG.hB,50+tx*0.8,228+ty+w2*5,w*0.35,1);                                    // hands hang loose and swing
  stealHand(rg.hF,RIG.hF,142+tx*0.8,228+ty-w2*5,-w*0.35,1);
  if(env>0.05){ctx.globalAlpha=Math.min(1,env*1.5);dizzyStars(t,84+hx,6+ty*1.2);ctx.globalAlpha=1}
  ctx.restore();ctx.restore()}
function drawStunAir(){   // stunned while still in the air: normal frame, just the circling stars on top
  ctx.save();ctx.translate(x,GROUND-hy-A.idle.contact);ctx.globalAlpha=0.95;dizzyStars(stn.t,0,10);ctx.restore()}
function stealAction(){startSteal(1)}      // X with no ball in your hand: slap
function playerSteal(){if(!CLN.on)startSteal(1)}