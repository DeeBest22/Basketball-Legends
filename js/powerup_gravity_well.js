// ---- S: GRAVITY WELL. A gravity field wraps the hoop for 10 s. You still aim and shoot, but shots that come in close get bent toward the opening: near misses, rim-outs and backboard bounces are pulled back to centre. ----
const WELL={on:false,t:0,cd:0,k:0,DUR:10,CD:0,R:300,rot:0,rip:[],orb:[],ripT:0,KP:55,KD:13,LIFT:16000,sp:[],fade:null,lastB:null,wasLock:false};
const wellEase=u=>{u=Math.max(0,Math.min(1,u));return 1+2.70158*Math.pow(u-1,3)+1.70158*Math.pow(u-1,2)}; // ease-out with a little overshoot
const wellC=()=>({x:RX,y:LIPY-20});
function startWell(){
 if(WELL.on)return;
 WELL.on=true;WELL.t=0;WELL.k=0;WELL.rip=[];WELL.ripT=0;WELL.orb=[];WELL.sp=[];WELL.fade=null;WELL.wasLock=false;WELL.rip.push(30,70); // activation shockwave
 dkShake(3);
 for(let i=0;i<36;i++)WELL.orb.push({a:Math.random()*6.283,r:40+Math.random()*(WELL.R-40),w:1.6+Math.random()*1.4});
 say('Gravity Well: your shots bend into the hoop')}
function wellPull(b,h){ // called every physics step for a ball in the air: spring + damper that draws it to the hoop's centre line
 b.wp=0;if(b.y>LIPY+40)return;const c=wellC(),d=Math.hypot(RX-b.x,c.y-b.y);if(d>WELL.R)return;
 const f=(1-d/WELL.R)*(MIRB?PUC[1].k:WELL.k);b.wp=f;
 if(b.y<=LIPY+4)b.vx+=((RX-b.x)*WELL.KP-b.vx*WELL.KD)*f*h;
 if(b.vy>0&&b.y>LIPY-BR-110&&b.x<RX-RR+BR)b.vy-=WELL.LIFT*f*h} // a ball about to clank off the front of the rim is lifted over it
function stepWell(dt){
 if(WELL.cd>0)WELL.cd-=dt;
 if(!WELL.on)return;
 WELL.t+=dt;WELL.rot+=dt;const t=WELL.t;
 WELL.k=t<0.6?wellEase(t/0.6):t<WELL.DUR?1:Math.max(0,1-(t-WELL.DUR)/0.5);
 if(t>=WELL.DUR+0.5){WELL.on=false;WELL.cd=WELL.CD;WELL.k=0;return}
 WELL.ripT-=dt;if(WELL.ripT<=0&&WELL.k>0.5){WELL.ripT=0.6;WELL.rip.push(WELL.R)}
 for(let i=WELL.rip.length-1;i>=0;i--){WELL.rip[i]-=240*dt;if(WELL.rip[i]<34)WELL.rip.splice(i,1)}
 for(const o of WELL.orb){o.r-=(26+o.w*14)*dt*(1+0.8*(1-o.r/WELL.R));o.a+=o.w*dt*(0.6+2.2*(1-o.r/WELL.R));if(o.r<30){o.r=WELL.R*(0.75+Math.random()*0.25);o.a=Math.random()*6.283}}
 const b=sball;if(b&&b.ph==='net'&&!b.wburst){b.wburst=1;WELL.rip.push(WELL.R*0.6,WELL.R*0.85);dkShake(2)} // the field ripples when you score
 // laser lock-on: the first frame the ball is inside the field the emitter locks onto it
 const lock=!!(b&&b.ph==='air'&&b.wp>0.02);
 if(lock){if(!b.lk){b.lk=1;b.lt=0;WELL.rip.push(WELL.R*0.55);hitstop=Math.max(hitstop,0.07)}b.lt+=dt;WELL.lastB={x:b.x,y:b.y};
  let n=dt*140;while(n>0){if(Math.random()<n)WELL.sp.push({x:b.x+(Math.random()-.5)*14,y:b.y+(Math.random()-.5)*14,vx:(Math.random()-.5)*60,vy:(Math.random()-.5)*60,t:0,m:0.35+Math.random()*0.25,r:2+Math.random()*3});n-=1}}
 else if(WELL.wasLock&&WELL.lastB)WELL.fade={x:WELL.lastB.x,y:WELL.lastB.y,t:0}; // beam snaps off
 WELL.wasLock=lock;
 if(WELL.fade){WELL.fade.t+=dt;if(WELL.fade.t>0.25)WELL.fade=null}
 for(const q of WELL.sp){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt}WELL.sp=WELL.sp.filter(q=>q.t<q.m)}
function wellBeam(x1,y1,x2,y2,k,tm){ // laser from the emitter (x1,y1) to the ball (x2,y2): glow, core, two weaving strands and energy packets flowing toward the hoop
 const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
 ctx.lineCap='round';
 ctx.strokeStyle='rgba(150,110,255,'+(0.18*k)+')';ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 ctx.strokeStyle='rgba(190,160,255,'+(0.5*k)+')';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,'+(0.95*k)+')';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 ctx.strokeStyle='rgba(220,195,255,'+(0.75*k)+')';ctx.lineWidth=1.6;
 for(let s=0;s<2;s++){ctx.beginPath();for(let i=0;i<=28;i++){const u=i/28,o=Math.sin(u*Math.PI*7+tm*16+s*Math.PI)*10*Math.sin(u*Math.PI);const px=x1+dx*u+nx*o,py=y1+dy*u+ny*o;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke()}
 ctx.fillStyle='rgba(255,255,255,'+(0.95*k)+')';
 for(let i=0;i<6;i++){const u=1-((tm*1.7+i/6)%1);ctx.beginPath();ctx.arc(x1+dx*u,y1+dy*u,2.5+2.5*(1-u),0,7);ctx.fill()}}
function drawWell(){if(WELL.k<=0.01)return;const k=Math.min(1,WELL.k),c=wellC(),R=WELL.R*k,tm=WELL.rot;
 ctx.save();ctx.translate(c.x,c.y);ctx.globalCompositeOperation='lighter';
 // light column rising from the hoop
 const pc=0.7+0.3*Math.sin(tm*5),cg=ctx.createLinearGradient(0,-760,0,0);cg.addColorStop(0,'rgba(170,140,255,0)');cg.addColorStop(1,'rgba(190,160,255,'+(0.3*k*pc)+')');ctx.fillStyle=cg;ctx.fillRect(-4,-760,8,760);
 // the field
 const g=ctx.createRadialGradient(0,0,8,0,0,R);g.addColorStop(0,'rgba(150,100,255,0)');g.addColorStop(.55,'rgba(120,80,255,'+(0.07*k)+')');g.addColorStop(.92,'rgba(150,120,255,'+(0.2*k)+')');g.addColorStop(1,'rgba(170,150,255,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R,0,7);ctx.fill();
 ctx.strokeStyle='rgba(190,165,255,'+(0.35*k)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,R*0.97,0,7);ctx.stroke();
 for(const r of WELL.rip){const q=r/WELL.R;ctx.strokeStyle='rgba(200,175,255,'+(0.5*k*q)+')';ctx.lineWidth=1+3*q;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke()}
 for(const o of WELL.orb){const q=1-o.r/WELL.R,x0=Math.cos(o.a)*o.r,y0=Math.sin(o.a)*o.r,x1=Math.cos(o.a-0.18)*(o.r+6),y1=Math.sin(o.a-0.18)*(o.r+6);
  ctx.strokeStyle='rgba(205,185,255,'+(0.55*k*(0.3+q))+')';ctx.lineWidth=1.2+1.8*q;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x0,y0);ctx.stroke()}
 const pu=0.75+0.25*Math.sin(tm*6);ctx.strokeStyle='rgba(230,215,255,'+(0.7*k*pu)+')';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,24,RR*k,16*k,0,0,7);ctx.stroke();
 ctx.translate(-c.x,-c.y);
 // ball trail
 for(const q of WELL.sp){const u=1-q.t/q.m;ctx.fillStyle='rgba(210,185,255,'+(0.8*u)+')';ctx.beginPath();ctx.arc(q.x,q.y,q.r*(0.4+0.6*u),0,7);ctx.fill()}
 // laser lock-on
 const b=sball,lock=b&&b.lk&&b.ph==='air'&&b.wp>0.02;
 if(lock){const w=Math.min(1,0.4+b.wp*2),lt=b.lt||0;
  wellBeam(c.x,c.y,b.x,b.y,w,tm);
  const bg=ctx.createRadialGradient(b.x,b.y,2,b.x,b.y,64);bg.addColorStop(0,'rgba(225,205,255,'+(0.65*w)+')');bg.addColorStop(1,'rgba(150,100,255,0)');ctx.fillStyle=bg;ctx.fillRect(b.x-64,b.y-64,128,128);
  const rr=BR+8+34*Math.max(0,1-lt*6); // target brackets close in on the ball, then spin
  ctx.strokeStyle='rgba(255,255,255,'+(0.9*w)+')';ctx.lineWidth=3;
  for(let i=0;i<4;i++){const a=tm*3+i*Math.PI/2;ctx.beginPath();ctx.arc(b.x,b.y,rr,a,a+0.55);ctx.stroke()}
  ctx.strokeStyle='rgba(200,170,255,'+(0.5*w)+')';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(b.x,b.y,rr+8,0,7);ctx.stroke()}
 else if(WELL.fade){const u=1-WELL.fade.t/0.25;wellBeam(c.x,c.y,WELL.fade.x,WELL.fade.y,u*0.8,tm)}
 ctx.restore()}
