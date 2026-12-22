// ---- E: TIME WARP. For 6 s everything except you and your ball (hoops, nets, and any opponent) drops to slow motion while YOU and your ball keep full speed. Cyan vignette, speed lines, a ghost trail and a ticking clock ring on the ball. ----
const WARP={on:false,t:0,k:0,DUR:6,SLOW:0.3,rot:0,tr:[],lp:null,ln:[]};
const warpS=()=>1-(1-WARP.SLOW)*WARP.k;
const worldS=warpS; // time scale for EVERYTHING except you and your ball (hoops, nets, stone effect). Any future opponent must step with dt*worldS() so he is slowed too.
function startWarp(){
 if(WARP.on)return;
 WARP.on=true;WARP.t=0;WARP.k=0;WARP.tr=[];WARP.lp=null;WARP.ln=[];
 for(let i=0;i<30;i++)WARP.ln.push({x:Math.random()*1400,y:Math.random()*VH,l:90+Math.random()*240,v:500+Math.random()*1000});
 dkShake(3);say('Time Warp: everything slows down except you and your ball')}
function stepWarp(dt){
 if(!WARP.on)return;
 WARP.t+=dt;WARP.rot+=dt;const t=WARP.t;
 WARP.k=t<0.35?(u=>u*u*(3-2*u))(t/0.35):t<WARP.DUR?1:Math.max(0,1-(t-WARP.DUR)/0.5);
 if(t>=WARP.DUR+0.5){WARP.on=false;WARP.k=0;WARP.tr=[];return}
 const b=sball;
 if(b&&(b.ph==='air'||b.ph==='net'||b.ph==='fall')){if(!WARP.lp||Math.hypot(b.x-WARP.lp.x,b.y-WARP.lp.y)>16){WARP.tr.push({x:b.x,y:b.y,rot:b.rot,t:0});WARP.lp={x:b.x,y:b.y}}}else WARP.lp=null;
 for(const q of WARP.tr)q.t+=dt;WARP.tr=WARP.tr.filter(q=>q.t<0.7);
 for(const l of WARP.ln){l.x-=l.v*dt;if(l.x+l.l<0){l.x=1400+Math.random()*200;l.y=Math.random()*VH}}}
function drawWarp(){ // world space: ghost trail + clock ring around the ball
 if(WARP.k<=0.01)return;const k=WARP.k,tm=WARP.rot,ok=BALLIMG.complete&&BALLIMG.naturalWidth;
 ctx.save();
 for(const q of WARP.tr){const u=1-q.t/0.7;ctx.globalAlpha=0.32*u*k;if(ok){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.rot);ctx.drawImage(BALLIMG,-BR,-BR,BR*2,BR*2);ctx.restore()}
  ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(110,200,255,'+(0.55*u*k)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q.x,q.y,BR*(1+0.35*(1-u)),0,7);ctx.stroke();ctx.globalCompositeOperation='source-over'}
 ctx.globalAlpha=1;
 const b=sball;
 if(b&&b.ph!=='rest'&&b.ph!=='roll'){
  ctx.globalCompositeOperation='lighter';ctx.translate(b.x,b.y);
  const R=BR+18;ctx.strokeStyle='rgba(140,215,255,'+(0.7*k)+')';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,R,0,7);ctx.stroke();
  for(let i=0;i<12;i++){const a=i*Math.PI/6,l=i%3?5:10;ctx.beginPath();ctx.moveTo(Math.cos(a)*R,Math.sin(a)*R);ctx.lineTo(Math.cos(a)*(R+l),Math.sin(a)*(R+l));ctx.stroke()}
  ctx.strokeStyle='rgba(255,255,255,'+(0.9*k)+')';ctx.lineWidth=2.5;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(tm*1.6-1.57)*(R-4),Math.sin(tm*1.6-1.57)*(R-4));ctx.stroke(); // clock hand
  ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(tm*0.2-1.57)*(R*0.6),Math.sin(tm*0.2-1.57)*(R*0.6));ctx.stroke()}
 ctx.restore()}
function drawWarpScreen(){ // screen space: vignette, speed lines, label
 if(WARP.k<=0.01)return;const k=WARP.k;
 ctx.save();
 const g=ctx.createRadialGradient(700,320,200,700,320,820);g.addColorStop(0,'rgba(60,150,255,0)');g.addColorStop(1,'rgba(40,120,255,'+(0.34*k)+')');ctx.fillStyle=g;ctx.fillRect(0,0,1400,VH);
 ctx.fillStyle='rgba(120,190,255,'+(0.07*k)+')';ctx.fillRect(0,0,1400,VH);
 ctx.strokeStyle='rgba(190,230,255,'+(0.22*k)+')';ctx.lineWidth=1.5;ctx.lineCap='round';
 for(const l of WARP.ln){ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(l.x+l.l,l.y);ctx.stroke()}
 ctx.textAlign='left';ctx.font='bold 14px system-ui';ctx.fillStyle='rgba(150,215,255,.95)';
 ctx.fillText('TIME WARP '+Math.max(0,Math.ceil(WARP.DUR-WARP.t))+'s',14,WELL.on?170:150);
 ctx.restore()}
