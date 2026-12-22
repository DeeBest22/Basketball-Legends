// =====================================================================================
// ---- AI CLONE OPPONENT -----------------------------------------------------------------
// A second copy of YOU, driven by an AI. It is NOT a re-implementation: it runs your own movement / jump / dribble /
// sprint / shoot / dunk code (stepActor) with the same sprites. The game state of the 'actor' (x, vx, state, animT, drib,
// thr, dunk ...) is swapped between you and the clone each frame. The clone lives in a MIRRORED world (x' = WORLD - x), so
// to the code it always "attacks the right-hand hoop" - on screen it attacks the left one. Its ball is mirrored in and out.
// =====================================================================================
let stn=null;                     // stunned (slapped): {t,dur}. Can't move, shoot, slap or pick up the ball
let cry=null,cryC=null;const myCry=()=>CLN.on?cryC:cry;   // cry = YOU crying, cryC = the clone crying; myCry() = the current actor's                     // crying because opponent scored: {t,dur}. Plays cry GIF animation
let stnI=0;                       // seconds of stun immunity left after recovering
let stl=null;                     // steal swipe in progress: {t,a,m,hit,p}
let sprD=1;                       // direction of the current sprint (the body may face the ball while it sprints the other way)
const THREE=565;                 // 3-point distance (px from the rim centre). Shots released from further away are worth 3.
let MIRB=false;                  // true while the ball physics runs mirrored (ball near the LEFT hoop)
const mirB=b=>{b.x=WORLD-b.x;b.vx=-b.vx;b.w=-b.w;b.rot=-b.rot};
const CLN={en:true,on:false,s:null,lvl:1,ai:{mv:0,dirT:0,stealCd:0,plan:'mid',tx:0,jd:400,style:0.5,had:false,hold:0,contested:false}};
const GAME={p:0,c:0,target:21,time:60,MATCH:60,pause:0,over:0,last:null,toast:'',toastT:0,msg:''};
const STL={p:0,c:0,pc:0};        // steal immunity of the player / the clone, and the player's steal cooldown
const LV=[ // difficulty: how often the clone goes for threes / dunks, steals and contests shots
 {name:'Easy',  dunkFail:0.65,three:0.20,dunk:0.30,steal:0.18,stealCd:1.6,block:0.06,sprint:0.6},
 {name:'Medium',dunkFail:0.50,three:0.30,dunk:0.40,steal:0.32,stealCd:1.1,block:0.18,sprint:0.9},
 {name:'Hard',  dunkFail:0.40,three:0.38,dunk:0.45,steal:0.50,stealCd:0.8,block:0.34,sprint:1}];
const aS=()=>surgeS();            // Lightning Surge belongs to you only
const NN=()=>(CLN.on?HL:HR).net;           // the net of the hoop the current actor attacks
const toast=t=>{GAME.toast=t;GAME.toastT=1.7};
function takeAll(){if(CLN.s&&!CLN.on){CLN.s.drib=false;CLN.s.jball=false}}   // a test button / power grabs the ball from the clone's hands
function probe(h){ // who brushes this hoop's net: whoever is closer to it (real-world coords)
  const cl=CLN.en&&CLN.s?[WORLD-CLN.s.x,CLN.s.hy]:null;
  if(cl&&Math.abs(cl[0]-h.cx)<Math.abs(x-h.cx))return cl;return[x,hy]}
// ---- facing: when you do not hold the ball you always face it (a loose ball, or whoever is carrying it). Moving away from it = backpedalling. ----
function faceTarget(){
  if(drib||jball||shotOn||thr||dunk||tp)return 0;                         // holding it / shooting: normal facing rules (jumping and sprinting without the ball still face it)
  let tx=null;
  if(sball)tx=sball.x;                                                  // loose ball (already in this actor's own frame)
  else if(CLN.en&&CLN.s)tx=WORLD-CLN.s.x;                               // the other player has it
  if(tx===null)return 0;
  const d=tx-x;return Math.abs(d)>45?(d>0?1:-1):face}                   // dead zone: never flickers when the ball is right on top of you
function actorSnap(){return{x,vx,face,state,animT,hy,jt,jAT,jH,jbuf,sprT,cdT,dlT,sdB,sdT,shotOn,shotT,tooClose,jball,drib,lastDraw,pin,thr,tp,dunk,dunkFailAim,pickLock,rimOff,rimVel,rimEq,ghostT,sprD,stl,stn,stnI,kl:keys.l,kr:keys.r,kj:keys.j}}
function actorLoad(s){({x,vx,face,state,animT,hy,jt,jAT,jH,jbuf,sprT,cdT,dlT,sdB,sdT,shotOn,shotT,tooClose,jball,drib,lastDraw,pin,thr,tp,dunk,dunkFailAim,pickLock,rimOff,rimVel,rimEq,ghostT,sprD,stl,stn,stnI}=s);keys.l=s.kl;keys.r=s.kr;keys.j=s.kj}
function swapActor(){const cur=actorSnap();actorLoad(CLN.s);CLN.s=cur;CLN.on=!CLN.on;swapPU()}
function freshActor(px,f){return{x:px,vx:0,face:f,state:'idle',animT:0,hy:0,jt:0,jAT:0.85,jH:1,jbuf:false,sprT:0,cdT:0,dlT:0,sdB:null,sdT:0,shotOn:false,shotT:0,tooClose:0,jball:false,drib:false,lastDraw:null,pin:false,thr:null,tp:null,dunk:null,dunkFailAim:null,pickLock:false,rimOff:0,rimVel:0,rimEq:0,ghostT:0,sprD:1,stl:null,stn:null,stnI:0,kl:false,kr:false,kj:false}}
CLN.s=freshActor(WORLD/2+260,-1);

// kickoff: handler 'p' = you get the ball, 'c' = the clone gets it, null = loose ball at centre court (tip-off)
function setupPositions(handler){
  cry=cryC=null;
  const M=WORLD/2,END=LX+230,GAP=330, // the player with the ball starts at his own end (far from the hoop he attacks), the defender a bit further up the court
   pp=handler==='p'?END:handler==='c'?M:M-260,cp=handler==='p'?M:handler==='c'?WORLD-END:M+260; // the player WITHOUT the ball starts at the centre of the court (M), not next to the ball carrier
  actorLoad(freshActor(pp,1));drib=handler==='p';                // you always face right (towards your hoop and, at the tip-off, towards the ball)
  sball=handler?null:{x:M,y:GROUND-BR-150,vx:0,vy:-1950,rot:0,w:4,ph:'air',sq:0,rt:0,age:0,by:'t'};   // tip-off: thrown straight up from centre court
  HR.sbn.out=0;HL.sbn.out=0;
  const a=CLN.ai;a.had=false;a.hold=0;a.contested=false;a.mv=0;a.dirT=0;a.stealCd=1;
  CLN.s=freshActor(WORLD-cp,1);CLN.s.drib=handler==='c';
}
function newGame(){GAME.p=GAME.c=0;GAME.pause=0;GAME.over=0;GAME.bz=0;GAME.bzHit=0;GAME.bzT0=0;GAME.last=null;GAME.msg='';GAME.time=GAME.MATCH;STL.p=STL.c=STL.pc=0;cry=cryC=null;statsReset();if(CLN.on)return;setupPositions(null)}