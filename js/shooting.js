// ---- Jump shot: the shooter jumps (jump sprite, hand cocked beside the head), releases the ball at the top and it arcs into the net ----
const RIMY=RY+25.5,NETB=RIMY+106,SG=3000,SHL=0.14,SHA=0.62,SHN=0.24,SHP=190; // rim plane / bottom of the net (world y), ball gravity, load / air / landing time (s), jump height (px)
// (each hoop keeps its own copy of the ball as its net physics sees it, in net-art units: HR.sbn / HL.sbn)
function jbOff(i){const hp=JH[i],t0=Math.max(0,Math.min(1,(310-hp[1])/150)),t=t0*t0*(3-2*t0);return[hp[0]-AX+BOX+(BOXU-BOX)*t,hp[1]+BOY+(BOYU-BOY)*t]} // ball centre in jump-sprite px: same spot the in-hand ball is drawn
function startShot(){if(shotOn||state==='jump'||sprT>0)return;if(x>RX-150){tooClose=1.6;return}
 face=1;shotOn=true;shotT=0;jball=true;drib=false;jbuf=false;sball=null;HR.sbn.out=0;HL.sbn.out=0;state='jump';animT=2*A.jump.ms;hy=0}
// ---- ONE BALL: it is either in your hand (drib = dribbling, jball = held while jumping / shooting) or loose on the court (sball), never both ----
// The on-screen Dribble / Shoot buttons are TEST buttons: they ignore the rules (they bring the ball to your hand wherever it is), so there is still only ever one ball.
let noShotT=0,noShotMsg='',pickLock=false;
function say(m){if(CLN.on)return;noShotMsg=m;noShotT=1.6}
function dropBall(){ // B while dribbling: put the ball down in front of you (you must step away from it before you can pick it up again)
 sball={x:x+face*44,y:GROUND-BR-70,vx:face*70+vx*0.3,vy:0,rot:0,w:face*3,ph:'fall',sq:0,rt:0};drib=false;pickLock=true;HR.sbn.out=0;HL.sbn.out=0}
function tryPickup(){ // walk over the loose ball (on the floor, you on the ground) to pick it up; you start dribbling it
 if(pickLock&&(!sball||Math.abs(sball.x-x)>100))pickLock=false;
 const b=sball;
 if(GAME.pause>0||GAME.over>0)return; // a basket was just scored: the ball is dead until the next match starts
 if(!b||pickLock||shotOn||thr||dunk||drib||jball||b.ph==='net'||(b.ph==='air'&&(b.age||0)<0.4))return; // age: grace so a ball you just shot is not instantly re-caught
 if(Math.abs(b.x-x)>40+BR||b.y<GROUND-hy-410-BR||b.y>GROUND-hy+BR)return; // any touch of your body (about 80px wide, head to feet), even with the ball still in the air
 sball=null;if(state==='jump')jball=true;else drib=true}
function toggleDribble(force){
 if(dlT>0||shotOn||thr||stn||GAME.pause>0||GAME.over>0||state==='jump')return;
 if(drib){dropBall();return}
 if(force){takeAll();sball=null;drib=true;return}           // test button: the ball jumps into your hand
 if(sball){say('Walk over the ball to pick it up');return}
 if(jball||dunk||tp||(CLN.en&&CLN.s&&(CLN.s.drib||CLN.s.jball||CLN.s.thr||CLN.s.shotOn||CLN.s.dunk||CLN.s.tp)))return;   // the ball is with the opponent (or already yours): never make a second one
 drib=true}
// X (or F / Shoot button): shoot ONLY while the ball is in your hand AND you are facing your own (right-hand) hoop.
// 'Ball in hand' = dribbling, running-dribble, sprint-dribble, or jumping with the ball. Grounded: normal jump shot (a sprint is cancelled first).
// In the air during a jump: the ball is released immediately from the shooting hand. force = the on-screen test button (no ball / facing needed).
function shootNow(force){
 if(shotOn||thr||dunk||stn||GAME.bz>0)return;   // GAME.bz>0 = the buzzer has gone: no NEW shots, only a ball already in the air can still count
 //                             // a shot is already in progress
  if(force)takeAll();
 if(!force){
  if(!(drib||jball)){stealAction();return}
  if(face!==1&&!(x>RX-150&&state==='jump')){say('Face your hoop (right) to shoot');return}}
 if(state==='jump'&&(jball||force)&&!dunk){const f0=face;if(force)face=1;if(canDunk()){startDunkGame();return}face=f0}
 if(x>RX-150){tooClose=1.6;return}                 // same 'too close to the hoop' rule as before
 if(state==='jump'){                                // mid-air: release right now
  if(force)face=1;
  jball=false;drib=false;jbuf=false;
  releaseShot();return}
 if(sprT>0){sprT=0;cdT=SPRCD}                       // shooting out of a sprint-dribble
 startThrow()}
function stepShot(dt){shotT+=dt;const t=shotT;let fr,rel=false;
 if(t<SHL){const p=t/SHL;hy=0;fr=2+10*p*p*(3-2*p)} // load: dip with the ball at the hip
 else if(t<SHL+SHA){const p=(t-SHL)/SHA;hy=4*SHP*p*(1-p);fr=p<0.5?12+25*p:p<0.9?24.5+(p-0.5)*16.25:31+(p-0.9)*63;rel=p>=0.5} // rise with the shooting hand up, release at the top, hold the follow-through
 else{const q=(t-SHL-SHA)/SHN;hy=0;fr=37.33+9.33*Math.min(1,q);rel=true;if(q>=1){if(jball)releaseShot();shotOn=false;jball=false;jbuf=false;state='idle';animT=0;return}}
 animT=fr*A.jump.ms;if(rel&&jball)releaseShot()}
function releaseShot(){jball=false;const a=A.jump,o=jbOff(Math.min(Math.floor(animT/a.ms),47));launchBall(x+face*o[0],GROUND-a.contact-hy+o[1])}
// ---- Shot accuracy: not every shot drops. launchBall aims at a point on the rim plane that is off by a random error, so the ball can swish, clank off the front or back of the rim, hit the lower backboard just above the hoop and bounce back, or fall short / sail long. The clean-shot chance falls with distance (and when you shoot on the move). Tune MISS / AIMS. ----
const MISS={base:0.28,far:0.00014,min:0.12,moving:0.06}; // clean-shot chance = base at 250px, minus 'far' per extra px (never below min), minus 'moving' when running
const AIMS=[ // [weight, min error, max error, min arrival angle (rad), min shot distance]; error = where the ball crosses the rim plane, px from the rim centre (+ = towards the board)
 [32,-78,-44,.72,0],   // front rim: clangs off the near lip
 [5,-46,-30,.72,0],    // front-rim graze: rattles, sometimes drops
 [2,30,46,.72,0],      // back-rim graze
 [6,46,70,.72,0],      // back rim / board edge: kicks up and off
 [10,70,150,.72,0],    // lower backboard just above the hoop: bounces back
 [22,170,420,.72,0],   // long: high on the board, comes back out
 [8,80,130,.50,0],     // flat bank shot off the board
 [17,-190,-120,.72,450]]; // short airball
function pickAim(dist){
 const mv=Math.abs(vx)>40||(thr&&thr.m>0.5),pc=Math.max(MISS.min,MISS.base-Math.max(0,dist-250)*MISS.far)-(mv?MISS.moving:0)+highBonus();
 if(Math.random()<pc)return{e:(Math.random()+Math.random()-1)*26,ang:Math.max(.5,.72-dist/9000)}; // clean shot: swish
 let t=0;for(const a of AIMS)if(dist>=a[4])t+=a[0];
 let r=Math.random()*t;for(const a of AIMS){if(dist<a[4])continue;if((r-=a[0])<=0)return{e:a[1]+Math.random()*(a[2]-a[1]),ang:a[3]}}
 return{e:0,ang:.72}}
// ---- Rim + backboard: the rim lips are two small circles (x = RX±RR), the board is a wall just behind the back lip (spans BTOP..BBOT) ----
const RR=73,RT=6,LIPY=RY+3,BWX=RX+RR+RT,BTOP=RY-244,BBOT=RY+53;
function hitLip(b,cx,cy){ // ball vs one rim lip: push out, bounce (springy rim), keep some spin; returns the impact speed
 const dx=b.x-cx,dy=b.y-cy,R=BR+RT,d2=dx*dx+dy*dy;if(d2>=R*R||d2<1e-6)return 0;
 const d=Math.sqrt(d2),nx=dx/d,ny=dy/d;b.x=cx+nx*R;b.y=cy+ny*R;
 const vn=b.vx*nx+b.vy*ny;if(vn>=0)return 0;
 const tx=-ny,ty=nx,vt=b.vx*tx+b.vy*ty,e=-vn>180?0.58:0.2,vn2=-vn*e,vt2=vt*0.9; // soft touches (<180px/s) barely bounce, so the ball rolls off the lip
 b.vx=nx*vn2+tx*vt2;b.vy=ny*vn2+ty*vt2;b.w=vt2/BR*0.6+b.w*0.4;return -vn}
function rimBoard(b,h){
 const py=b.y-b.vy*h,vx0=b.vx;
 if(b.vx>0&&b.x<BWX&&b.x+BR>BWX&&b.y>BTOP&&b.y<BBOT){const s=b.vx;b.x=BWX-BR;b.bb=1;if(s>250&&!dry)SFX.play('board_hit',Math.min(1,s/900));b.vx=-s*0.66;b.vy*=0.92;b.w=-b.w*0.5-s/900;b.sq=Math.max(b.sq,Math.min(0.7,s/1400))} // backboard: bounces back toward the shooter
 const sl=Math.max(hitLip(b,RX-RR,LIPY),hitLip(b,RX+RR,LIPY));
 if(sl>0&&!dry){b.rh=1;if(sl>200&&b.age-(b.sk||-1)>0.1){b.sk=b.age;SFX.play('rim_hit',Math.min(1,sl/1000));if(!b.nm&&sl>350){b.nm=1;setTimeout(()=>{if(!b.sc&&!b.nt&&b.ph!=='net'){SFX.play('near_miss',1);SFX.swell(0.85,1.6)}},450)}}if(sl>250&&b.age-(b.lk||-1)>0.12){b.lk=b.age;if(MIRB&&CLN.s)CLN.s.rimVel=Math.min(130,CLN.s.rimVel+Math.min(90,sl*0.08));else rimVel=Math.min(130,rimVel+Math.min(90,sl*0.08))} // small rim wobble, only on real hits (not every frame of a roll)
  (MIRB?HL:HR).net.nudge(vx0>0?1:-1,Math.min(1.1,sl/900));b.sq=Math.max(b.sq,Math.min(0.6,sl/1500))} // the rim rattles and the net shakes
 if(b.dm&&!b.dk&&!dry&&(sl>0||(vx0>0&&b.vx<0))){b.dk=1;b.vx=-(700+Math.random()*250);b.vy=-(320+Math.random()*180);b.w=-9} // missed dunk: the first touch of rim/board throws the ball far out in front of the hoop, so it can't look like it dropped through
 if(b.y<LIPY-BR)b.hi=1; // the ball has been above the hoop
 if(py<LIPY&&b.y>=LIPY&&b.vy>0&&b.hi&&Math.abs(b.x-RX)<RR)b.ph='net'} // only a ball that drops down through the opening scores
// ---- Failed dunks: sometimes the slam hits the rim or the board and the ball bounces back out. Launch conditions are dry-run through the same rim/board physics and only kept if the ball really misses. ----
const DUNK_FAIL=0.3; // chance that a dunk fails
let dry=false;
function dunkMisses(b){const keep=sball;dry=true;let ok=true; // run the real ball physics at a few frame rates; every run must miss
 for(const dt of[1/60,1/30,1/120]){sball={x:b.x,y:b.y,vx:b.vx,vy:b.vy,rot:0,w:-5,ph:'air',sq:0,rt:0,age:1};
  for(let i=0;i<400&&ok;i++){updBall(dt);const c=sball;if(c.ph==='net'||c.ph==='fall'){ok=false;break}if(c.y>LIPY+250)break}
  if(!ok)break}
 sball=keep;dry=false;return ok}
let dunkFailAim=null; // set when this dunk will fail: where the ball arrives (px from the rim centre) instead of dropping in
function pickDunkFail(){if(Math.random()>=(CLN.on?LV[CLN.lvl].dunkFail:DUNK_FAIL))return null;const t=Math.random(),r=Math.random();
 return t<0.4?{x:-62+r*14,y:-22-28-r*6}   // front rim
  :t<0.8?{x:38+r*8,y:-22-30-r*70}        // lower board, just above the hoop
  :{x:30+r*8,y:-22-26-r*8}}              // back rim
