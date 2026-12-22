// ---- TOUCH CONTROLS (phones / tablets), drawn ON the game canvas (no DOM buttons): they press the same keys as the keyboard, so every move works unchanged.
// Left / Right arrows = move (double-tap = start dribbling + sprint), green Up arrow = jump, red crosshair = shoot / steal. Power-ups, Pause and Music are tapped on the canvas too (js/powerup_hud.js).
// GHOST BUTTONS: the buttons never hide the action. They rest semi-transparent, a button turns almost invisible while a player (or the ball in a player's hands) is behind it,
// and fades back in the moment the player walks away. A finger on a button always makes it solid. After a few seconds without touching, the whole pad dims further.
{
 let seen=/[?&]touch=1/.test(location.search);   // a real touch (or DevTools touch emulation) switches the controls on, even if it started after the page loaded
 const isT=()=>seen||('ontouchstart' in window)||(navigator.maxTouchPoints>0)||matchMedia('(pointer:coarse)').matches;
 addEventListener('touchstart',()=>{seen=true},{passive:true,capture:true});
 const IM={};for(const k of['left','right','jump','steal']){const i=new Image();i.src='img/btn_'+k+'.png';IM[k]=i}
 const fire=(t,code)=>window.dispatchEvent(new KeyboardEvent(t,{code,key:code,bubbles:true,cancelable:true}));
 // x / y are canvas units (1400 wide, VH high); y is measured from the bottom edge
 const BT=[{k:'left',img:'left',x:95,y:92,r:54,codes:['ArrowLeft'],dbl:1,a:.55},{k:'right',img:'right',x:225,y:92,r:54,codes:['ArrowRight'],dbl:1,a:.55},
  {k:'jump',img:'jump',x:1150,y:92,r:54,codes:['Space'],a:.55},{k:'steal',img:'steal',x:1295,y:104,r:64,codes:['KeyX'],a:.55}];
 const down=new Map();let lastDown={},lastTouch=0,lastT=performance.now();
 const live=()=>{try{return isT()&&!menuOn&&!paused&&innerWidth>=innerHeight}catch(e){return false}};
 const pos=(b)=>[b.x,VH-b.y];
 const hit=e=>{const r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)/r.width*1400,my=(e.clientY-r.top)/r.height*VH;let best=null,bd=1e9;
  for(const b of BT){const[x,y]=pos(b),d=Math.hypot(mx-x,my-y);if(d<=b.r+14&&d<bd){best=b;bd=d}}return best};
 const rel=e=>{const b=down.get(e.pointerId);if(!b)return;down.delete(e.pointerId);if(![...down.values()].includes(b))b.on=false;b.codes.forEach(c=>fire('keyup',c))};
 cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!live())return;lastTouch=performance.now();const b=hit(e);if(!b)return;
  try{cv.setPointerCapture(e.pointerId)}catch(x){}down.set(e.pointerId,b);b.on=true;
  const now=performance.now();
  if(b.dbl&&now-(lastDown[b.k]||0)<280&&typeof drib!=='undefined'&&!drib)fire('keydown','KeyB'),fire('keyup','KeyB');   // double-tap: start dribbling (the keyboard double-tap then sprints)
  lastDown[b.k]=now;b.codes.forEach(c=>fire('keydown',c));if(navigator.vibrate)try{navigator.vibrate(8)}catch(x){}e.preventDefault()});
 ['pointerup','pointercancel','lostpointercapture'].forEach(t=>cv.addEventListener(t,rel));
 addEventListener('blur',()=>{down.forEach((b,id)=>rel({pointerId:id}))});
 // where the players are on the canvas (canvas units): a box around each player (you + the opponent), and the ball when it is loose
 function bodies(){const L=[],S=VS,fy=GSY+S*cyS;
  try{L.push([(x-cx)*S-62,fy-hy*S-165,124,175]);if(CLN.en&&CLN.s)L.push([(CLN.s.x-cx)*S-62,fy-(CLN.s.hy||0)*S-165,124,175])}catch(e){}
  return L}
 const near=(b,bx)=>{const[px,py]=pos(b),R=b.r+10;return bx.some(([x0,y0,w,h])=>{const nx=Math.max(x0,Math.min(px,x0+w)),ny=Math.max(y0,Math.min(py,y0+h));return Math.hypot(px-nx,py-ny)<R})};
 window.drawTouch=function(){if(!live())return;const now=performance.now(),dt=Math.min(.1,(now-lastT)/1000);lastT=now;const bx=bodies(),idle=now-lastTouch>4000;
  ctx.save();
  for(const b of BT){const im=IM[b.img];if(!im.complete||!im.naturalWidth)continue;
   const want=b.on?1:near(b,bx)?.14:idle?.32:b.a;   // pressed: solid | a player behind it: ghost | resting: semi-transparent | untouched for 4 s: dimmer
   b.al=b.al==null?want:b.al+(want-b.al)*Math.min(1,dt*(want<b.al?14:5));   // fades out fast (so it gets out of the way), back in slowly
   const[x,y]=pos(b),s=b.on?.9:1,d=b.r*2*s,k=d/Math.max(im.naturalWidth,im.naturalHeight);
   ctx.globalAlpha=b.al;ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=b.al>.4?12:0;ctx.shadowOffsetY=b.on?2:5;
   ctx.drawImage(im,x-im.naturalWidth*k/2,y-im.naturalHeight*k/2,im.naturalWidth*k,im.naturalHeight*k)}
  ctx.restore()};
 // portrait phones: ask to rotate (a plain overlay; the match itself and its controls are all on the canvas)
 const rot=document.createElement('div');rot.style.cssText='position:fixed;inset:0;z-index:200;display:none;flex-direction:column;align-items:center;justify-content:center;gap:2vh;background:#070b2e;color:#fff;font:800 22px system-ui,sans-serif;text-align:center;padding:24px';
 rot.innerHTML='<div style="font-size:64px">&#128241;</div>Rotate your phone<small style="font:600 15px system-ui;opacity:.75">Basketball Legends plays in landscape</small>';document.body.appendChild(rot);
 setInterval(()=>{const up=isT()&&innerHeight>innerWidth;rot.style.display=up?'flex':'none';if(up&&!menuOn&&!paused)setPause(true)},200);   // portrait during a match: pause it too
 const st=document.createElement('style');st.textContent='html,body,canvas{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}';document.head.appendChild(st);
}
