// ---- Q: LIGHTNING SURGE. For 7 s you move 1.7x faster (running, sprinting and in the air), leave glowing afterimages and crackle with lightning. ----
const SURGE={on:false,t:0,k:0,DUR:7,MUL:1.7,tm:0,gh:[],gt:0,bolts:[],bt:0,ring:0,tint:new Map()};
const surgeS=()=>1+(SURGE.MUL-1)*SURGE.k; // multiplier on horizontal speed
function startSurge(){
 if(SURGE.on)return;
 SURGE.on=true;SURGE.t=0;SURGE.k=0;SURGE.gh=[];SURGE.bolts=[];SURGE.gt=0;SURGE.bt=0;SURGE.ring=0.0001;
 dkShake(3);say('Lightning Surge: you move 1.7x faster')}
function surgeTint(im,a){ // a yellow silhouette of the current sprite, cached per frame image
 let c=SURGE.tint.get(im);
 if(!c){c=document.createElement('canvas');c.width=a.w;c.height=a.h;const g=c.getContext('2d');g.drawImage(im,0,0,a.w,a.h);g.globalCompositeOperation='source-in';g.fillStyle='rgb(255,226,90)';g.fillRect(0,0,a.w,a.h);SURGE.tint.set(im,c)}
 return c}
function surgeBolt(cx,cy,R){ // one jagged bolt starting on the body and forking outward
 const a=Math.random()*6.283,pts=[];let px=cx+Math.cos(a)*R*0.3,py=cy+Math.sin(a)*R*0.5;const n=5+Math.floor(Math.random()*3),L=R*(0.7+Math.random()*0.8);
 pts.push([px,py]);for(let i=1;i<=n;i++){const u=i/n;px=cx+Math.cos(a)*(R*0.3+L*u)+(Math.random()-.5)*34;py=cy+Math.sin(a)*(R*0.5+L*u)+(Math.random()-.5)*34;pts.push([px,py])}
 return{pts:pts,t:0,m:0.09+Math.random()*0.08}}
function stepSurge(dt){
 if(!SURGE.on)return;
 SURGE.t+=dt;SURGE.tm+=dt;const t=SURGE.t;
 SURGE.k=t<0.25?(u=>u*u*(3-2*u))(t/0.25):t<SURGE.DUR?1:Math.max(0,1-(t-SURGE.DUR)/0.4);
 if(t>=SURGE.DUR+0.4){SURGE.on=false;SURGE.k=0;SURGE.gh=[];SURGE.bolts=[];return}
 if(SURGE.ring>0){SURGE.ring+=dt;if(SURGE.ring>0.5)SURGE.ring=0}
 const d=lastDraw;
 if(d&&(Math.abs(vx)>120||hy>5)){SURGE.gt-=dt;if(SURGE.gt<=0){SURGE.gt=0.035;SURGE.gh.push({x:x,hy:hy,face:face,im:d.im,a:d.a,t:0})}}
 for(const g of SURGE.gh)g.t+=dt;SURGE.gh=SURGE.gh.filter(g=>g.t<0.35);
 if(d){SURGE.bt-=dt;if(SURGE.bt<=0){SURGE.bt=0.05;const cy=GROUND-d.a.contact-hy+d.a.h*0.5;SURGE.bolts.push(surgeBolt(x,cy,d.a.h*0.45));if(Math.random()<0.5)SURGE.bolts.push(surgeBolt(x,cy,d.a.h*0.45))}}
 for(const b of SURGE.bolts)b.t+=dt;SURGE.bolts=SURGE.bolts.filter(b=>b.t<b.m)}
function drawSurge(){ // world space, drawn behind the character
 if(SURGE.k<=0.01)return;const k=SURGE.k;ctx.save();
 for(const g of SURGE.gh){const u=1-g.t/0.35;ctx.globalAlpha=0.5*u*k;ctx.save();ctx.translate(g.x,GROUND-g.a.contact-g.hy);ctx.scale(g.face,1);ctx.drawImage(surgeTint(g.im,g.a),-(g.a.ax||AX),0,g.a.w,g.a.h);ctx.restore()}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
 if(SURGE.ring>0){const q=SURGE.ring/0.5;ctx.strokeStyle='rgba(255,230,110,'+(0.8*(1-q))+')';ctx.lineWidth=6*(1-q)+1;ctx.beginPath();ctx.ellipse(x,GROUND+4,40+260*q,8+34*q,0,0,7);ctx.stroke()}
 for(const b of SURGE.bolts){const u=1-b.t/b.m;
  for(const [w,c] of[[9,'rgba(255,190,40,'+(0.22*u*k)+')'],[4,'rgba(255,235,120,'+(0.6*u*k)+')'],[1.8,'rgba(255,255,255,'+(0.95*u*k)+')']]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();b.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()}}
 ctx.restore()}
function drawSurgeHud(){
 if(SURGE.k<=0.01)return;
 ctx.save();ctx.textAlign='left';ctx.font='bold 14px system-ui';ctx.fillStyle='rgba(255,226,100,.95)';
 ctx.fillText('LIGHTNING SURGE '+Math.max(0,Math.ceil(SURGE.DUR-SURGE.t))+'s',14,150+20*((WELL.on?1:0)+(WARP.k>0.01?1:0)));ctx.restore()}
