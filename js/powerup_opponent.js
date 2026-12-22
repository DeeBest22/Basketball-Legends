// ---- OPPONENT POWER-UPS: the AI gets only 2 of the power-ups you did NOT get (a new random pair every match), same 15 s cooldowns. While the clone is stepped / drawn (swapActor) STONE, WELL, WARP,
// SURGE and HIGH are swapped for the clone's own copies (swapPU), so every effect (speed, jump height, shot bending, stone hoop, drawing) works for it unchanged.
const PUS=[STONE,WELL,WARP,SURGE,HIGH];
const puCopy=o=>{const c={};for(const k in o){const v=o[k];c[k]=Array.isArray(v)?[]:v instanceof Map?new Map():(v&&typeof v==='object')?Object.assign({},v):v}return c};
const PUC=PUS.map(puCopy),PUINIT=PUS.map(puCopy);let RDT=0,CPUON=true;
function swapPU(){for(let i=0;i<PUS.length;i++){const a=PUS[i],b=PUC[i];for(const k in a){const t=a[k];a[k]=b[k];b[k]=t}}}
function puReset(){for(let i=0;i<PUC.length;i++)Object.assign(PUC[i],puCopy(PUINIT[i]))}
const pWS=()=>1-(1-PUC[2].SLOW)*PUC[2].k; // the opponent's time warp: slows YOU and your ball (not it, not its ball)
const cPos=i=>{const q=[[PUX+PUR,PUY+PUR],[PUX+PUR+PUD,PUY+PUR]][i];return[1400-q[0],q[1]]},cpuCd=c=>c.t0==null?0:Math.max(0,PUCD-(performance.now()-c.t0)/1000);
function drawCWarpScreen(){const k=PUC[2].k;if(k<=0.01)return;ctx.save();const g=ctx.createRadialGradient(700,320,200,700,320,820);g.addColorStop(0,'rgba(255,90,60,0)');g.addColorStop(1,'rgba(255,90,60,'+(0.3*k)+')');ctx.fillStyle=g;ctx.fillRect(0,0,1400,VH);ctx.restore()}

