// ---- R: HIGH JUMP BOOST. For 10 s your normal jump goes much higher (same motion and timing) and your shots are much more likely to go in. ----
const HIGH={on:false,t:0,k:0,DUR:10,MUL:1.8,BONUS:0.3};
const rocketH=()=>1+(HIGH.MUL-1)*HIGH.k; // multiplier on jump height
const highBonus=()=>HIGH.BONUS*HIGH.k; // added to the chance of a clean (swish) shot
function startRocket(){
 if(HIGH.on)return;
 HIGH.on=true;HIGH.t=0;HIGH.k=0;
 dkShake(2);say('High Jump: jump much higher and score more often')}
function stepRocket(dt){
 if(!HIGH.on)return;
 HIGH.t+=dt;const t=HIGH.t;
 HIGH.k=t<0.3?(u=>u*u*(3-2*u))(t/0.3):t<HIGH.DUR?1:Math.max(0,1-(t-HIGH.DUR)/0.4);
 if(t>=HIGH.DUR+0.4){HIGH.on=false;HIGH.k=0}}
function drawRocket(){}
function drawRocketScreen(){
 if(HIGH.k<=0.01)return;
 ctx.save();ctx.textAlign='left';ctx.font='bold 14px system-ui';ctx.fillStyle='rgba(255,170,80,.95)';
 ctx.fillText('HIGH JUMP '+Math.max(0,Math.ceil(HIGH.DUR-HIGH.t))+'s',14,150+20*((WELL.on?1:0)+(WARP.k>0.01?1:0)+(SURGE.k>0.01?1:0)));ctx.restore()}
