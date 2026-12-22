// ---- HOW TO PLAY popup: shown before the first match of every page load (not saved between visits). ----
// Sprite strips are real frames of the game's own player (img/howto/*.webp). Keyboard players see key caps, touch players see the on-screen buttons.
(function(){
 let SEEN=false;   // shown on the first match after every page load / fresh game load (nothing is saved, so it comes back after a refresh)
 const TOUCH=('ontouchstart' in window)||navigator.maxTouchPoints>0;
 const SP={move:[8,138,201],jump:[15,145,294],shoot:[9,310,317],dash:[10,280,201],steal:[8,189,190],dribble:[12,310,238]};   // frames, frame width, frame height
 const spr=(n,d)=>{const s=SP[n];return '<div class="hs" style="--n:'+s[0]+';--w:'+s[1]+';--h:'+s[2]+(d?';--d:'+d:'')+';background-image:url(img/howto/'+n+'.webp)"></div>'};
 const cap=(k,w)=>'<span class="ht-key'+(w?' w':'')+'"><img src="img/howto/k_'+k+'.webp" alt="'+k+'" draggable="false"></span>';
 const arr=c=>'<img class="ht-arr '+c+'" src="img/howto/arrow.webp" alt="" draggable="false">';
 const btn=n=>'<img class="ht-btn" src="img/btn_'+n+'.png" alt="" draggable="false">';
 const t=s=>'<span class="ht-t">'+s+'</span>',or=t('or'),x2=t('2×');
 const L=TOUCH?btn('left'):arr('l'),R=TOUCH?btn('right'):arr('r');
 const JMP=TOUCH?btn('jump'):arr('u')+or+cap('space',1),ACT=TOUCH?btn('steal'):cap('x');
 const COL=(n,keys,name,sub,d,w)=>'<div class="ht-col" style="flex:'+(w||1)+'"><div class="ht-stage">'+spr(n,d)+'</div><div class="ht-keys">'+keys+'</div><div class="ht-name">'+name+'</div><div class="ht-sub">'+sub+'</div></div>';
 const GR=(h,f,cols)=>'<div class="ht-group" style="flex:'+f+'"><div class="ht-gh">'+h+'</div><div class="ht-cols">'+cols+'</div></div>';
 function build(){
  const d=document.createElement('div');d.id='howto';d.setAttribute('role','dialog');d.setAttribute('aria-label','How to play');
  d.innerHTML='<div class="ht-box"><img class="ht-frame" src="img/howto/frame.webp" alt="" draggable="false"><img class="ht-title" src="img/howto/title.webp" alt="How to play" draggable="false"><div class="ht-in"><div class="ht-groups">'
   +GR('Movement',4.3,COL('move',L+R,'Move',TOUCH?'Hold the arrows':'Run left and right',0,1.1)+COL('jump',JMP,'Jump','Jump up high',0,1.3)+COL('dash',x2+L+or+x2+R,'Dash','Double-tap a direction','.075s',1.9))
   +GR('Attack',2.8,COL('dribble',TOUCH?x2+L+R:cap('b'),'Dribble',TOUCH?'Double-tap an arrow':'Bounce the ball',0,1.4)+COL('shoot',ACT,'Shoot','Jump, then shoot. Beyond the arc is 3 points','.1s',1.4))
   +GR('Defense',1.2,COL('steal',ACT,'Steal','No ball? Swipe it away','.1s',1.2))
   +'</div><div class="ht-pu">'+['shield','purple','ice'].map(p=>'<img src="img/howto/pu_'+p+'.webp" alt="">').join('')+'<span><b>Power-ups:</b> '+(TOUCH?'tap an icon at the top left.':'press its key or click the icon at the top left.')+'</span></div></div>'
   +'<button class="ht-ok" type="button" aria-label="OK"><img src="img/howto/k_ok.webp" alt="OK" draggable="false"></button></div>';
  return d}
 window.HLHowTo={
  need(){return !SEEN},
  show(){return new Promise(res=>{
   if(document.getElementById('howto')){res();return}
   const d=build(),ok=d.querySelector('.ht-ok');let done=false;
   const close=()=>{if(done)return;done=true;SEEN=true;try{SFX.play('click',1)}catch(e){}removeEventListener('keydown',kd,true);d.remove();res()};
   const t0=performance.now(),kd=e=>{if(performance.now()-t0>600&&(e.code==='Enter'||e.code==='Space'||e.code==='Escape'||e.code==='NumpadEnter')){e.preventDefault();e.stopPropagation();close()}};
   ok.addEventListener('click',close);addEventListener('keydown',kd,true);
   document.body.appendChild(d);try{ok.focus({preventScroll:true})}catch(e){}})}};
})();