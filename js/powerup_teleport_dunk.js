// ---- Z: teleport-dunk. He dissolves in a beam of light, reappears in front of the net and slams it down. ----
let tp=null;
// scan-line position (screen y): out = sweeps down the character and erases it, in = sweeps down and reveals it
function tpY(){const p=Math.min(1,tp.t/(tp.ph==='out'?0.5:0.4)),e=p*p*(3-2*p);
 if(tp.ph==='out'){const a=A[state];return GROUND-a.contact-hy+a.h*e}
 return tp.y1-320+700*e}
function startTeleport(){if(tp||dunk||thr||shotOn)return;if(!(drib||jball)){say('Teleport needs the ball');return}tp={t:0,ph:'out'}}   // no ball = nothing happens (and the cooldown is not used)
function stepTp(dt){tp.t+=dt;
 if(tp.ph==='out'){keys.l=keys.r=false;vx=0;
  if(tp.t>=0.5){tp.ph='in';tp.t=0;takeAll();jball=false;drib=false;jbuf=false;sball=null;HR.sbn.out=0;HL.sbn.out=0;dunkFailAim=null;face=1;
   startDunk({x:RX-DUNK.standX-120,hy:260}); // appears right in front of the net, already in the air, and goes straight into the dunk
   tp.x1=x;tp.y1=GROUND-hy-170;dkShake(3)}}
 else if(tp.t>0.6)tp=null}
function drawTp(){if(!tp||(tp.ph==='in'&&tp.t>=0.4))return;
 const y=tpY(),cx=tp.ph==='out'?x:tp.x1,hw=95,fl=0.7+0.3*Math.sin(tp.t*140);
 ctx.save();ctx.globalCompositeOperation='lighter';
 const g=ctx.createLinearGradient(cx-hw,0,cx+hw,0);g.addColorStop(0,'rgba(90,220,255,0)');g.addColorStop(.5,'rgba(190,245,255,'+fl+')');g.addColorStop(1,'rgba(90,220,255,0)');
 ctx.fillStyle=g;ctx.fillRect(cx-hw,y-1,hw*2,2);
 ctx.fillStyle='rgba(90,220,255,'+(0.10*fl)+')';ctx.fillRect(cx-hw*0.7,y-9,hw*1.4,18);
 for(let i=0;i<3;i++){const sd=Math.floor(tp.t*40)*7+i*13,r=Math.abs(Math.sin(sd*12.9898)*43758.5453)%1,r2=Math.abs(Math.sin(sd*78.233)*12345.6789)%1;
  ctx.fillStyle='rgba(150,235,255,'+(0.5*fl)+')';ctx.fillRect(cx-hw+r*hw*2,y+(r2-.5)*26,8+r*26,2)}
 ctx.restore()}