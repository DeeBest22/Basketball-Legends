function launchBall(sx,sy){SFX.play('shot_release',0.8);STATS[CLN.on?'c':'p'].fga++;const aim=pickAim(Math.abs(RX-sx)),dx=Math.max(110,RX+aim.e-sx),ty=LIPY;
 let H=90+0.08*Math.abs(dx),vx=0,vy=0;
 for(let k=0;k<80;k++){const yp=Math.min(sy,ty)-H;vy=-Math.sqrt(2*SG*(sy-yp));const tu=-vy/SG,td=Math.sqrt(2*(ty-yp)/SG);vx=dx/(tu+td);if(Math.atan2(SG*td,Math.abs(vx))>=aim.ang||H>1500)break;H+=25} // arc high enough to drop steeply into the rim
 sball={x:sx,y:sy,vx:vx,vy:vy,rot:0,w:-9,ph:'air',sq:0,rt:0,age:0,d:Math.abs(RX-x),by:CLN.on?'c':'p'};HR.sbn.out=0;HL.sbn.out=0}
function updBall(dt){const b=sball;if(!b)return;b.rt=(b.ph==='roll'||b.ph==='rest')?b.rt+dt:0;if(b.sq>0)b.sq=Math.max(0,b.sq-dt*7);if(b.ph==='rest')return;
 b.age=(b.age||0)+dt;const n=Math.max(1,Math.ceil(dt/0.006)),h=dt/n;
 for(let k=0;k<n;k++){
  const MB=b.x<WORLD/2;if(MB){mirB(b);MIRB=true}
  if(b.ph==='air'||b.ph==='net'||b.ph==='fall'){
   b.vy+=SG*h;
   if(b.ph==='net'){b.vx*=Math.exp(-12*h);b.vy*=Math.exp(-2.4*h);b.x+=(RX-b.x)*Math.min(1,14*h);b.w*=Math.exp(-3*h)} // the net funnels the ball to the middle and slows it
   b.x+=b.vx*h;b.y+=b.vy*h;b.rot+=b.w*h;
   if(b.ph==='air'&&!dry&&(MIRB?(b.by==='c'&&PUC[1].k>0):WELL.k>0))wellPull(b,h);
   if(b.ph==='air')rimBoard(b,h); // rim lips + backboard; a ball that drops through the opening becomes 'net'
   if(b.ph==='net'){b.nt=1;const ay=(b.y-(RY-258*HS))/HS,wd=Math.max(6,HoopNetLib.restHalfWidth(ay)*HS-BR*0.95);b.x=Math.max(RX-wd,Math.min(RX+wd,b.x));if(b.y>NETB+BR*0.5){b.ph='fall';b.vx=-45}}
   if(b.ph!=='net'&&b.y>=GROUND-BR&&b.vy>0){b.y=GROUND-BR;if(b.vy>240){if(!dry)SFX.play('bounce',Math.min(1,b.vy/1500));b.vy*=-0.56;b.vx*=0.85;b.sq=1;b.w=b.vx/BR}else{b.vy=0;b.ph='roll'}}
  }
  if(b.ph==='roll'){b.vx*=Math.exp(-1.8*h);b.rot+=b.vx/BR*h;b.x+=b.vx*h;b.y=GROUND-BR;if(Math.abs(b.vx)<6){b.vx=0;b.ph='rest'}}
  if(b.ph!=='net'){if(b.x<130){b.x=130;b.vx=Math.abs(b.vx)*0.4}else if(b.x>WORLD-130){b.x=WORLD-130;b.vx=-Math.abs(b.vx)*0.4}} // keep the loose ball on the court so it can always be picked up
  if(MB){mirB(b);MIRB=false}
 }}
function drawBallShadow(){const b=sball;if(!b)return;const k=Math.max(0.3,1-Math.max(0,GROUND-BR-b.y)/900);ctx.fillStyle='rgba(0,0,0,'+(0.1+0.14*k)+')';ctx.beginPath();ctx.ellipse(b.x,GROUND+1,28*k+4,6*k+1,0,0,7);ctx.fill()}
function drawShotBall(){const b=sball;if(!b||!BALLIMG.complete||!BALLIMG.naturalWidth)return;const sy=1-0.18*b.sq,sx=1+0.1*b.sq;ctx.save();ctx.translate(b.x,b.y+BR*(1-sy));ctx.scale(sx,sy);ctx.rotate(b.rot);ctx.drawImage(BALLIMG,-BR,-BR,BR*2,BR*2);ctx.restore()}
function sdBall(){ // ball centre in sprint-sprite local px, kept right under the front hand: the hand pushes it down, it hits the floor and comes straight back up into the hand
  const sp=A.sprint,fa=animT/sp.ms,n=Math.floor(fa/SDP),u=fa/SDP-n,f=fa-Math.floor(fa/24)*24,yg=sp.contact-BR-3,sm=v=>v*v*(3-2*v);
  const i=Math.floor(f),j=(i+1)%24,w=f-i,hx=SDH[i][0]+(SDH[j][0]-SDH[i][0])*w,hy=SDH[i][1]+(SDH[j][1]-SDH[i][1])*w;
  const yt=SDTOP+SDK*(hy-215.5); // ball height while the hand is on it
  const s2=u<SDTI?Math.pow(u/SDTI,2):Math.pow(1-(u-SDTI)/(1-SDTI),2); // 0 = in the hand, 1 = on the floor: accelerates down, decelerates up into the hand
  const sq=Math.max(0,1-Math.abs(u-SDTI)/0.05),sy=1-0.18*sq,sx=1+0.1*sq;
  let lx=hx-sp.ax+SDOX+SDPUSH*Math.sin(Math.PI*u),ly=yt+(yg-yt)*s2+BR*(1-sy);
  if(sdB&&sdT<SDBL){const v=sm(sdT/SDBL);lx=sdB[0]+(lx-sdB[0])*v;ly=sdB[1]+(ly-sdB[1])*v} // glide from the ball's last run-dribble position
  return{x:lx,y:ly,sx:sx,sy:sy,rot:(n+u)*2.4,k:s2,hx:hx-sp.ax,hy:hy}
}
