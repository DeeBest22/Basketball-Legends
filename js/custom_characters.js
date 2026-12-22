// ---- custom characters: load a .character.json made with the Character Builder, either as YOU or as the OPPONENT (clone). Each has its own sprites (frames + the cut-outs used for shooting, stealing and dunking).
{const bq=document.getElementById('bq'),bo=document.getElementById('bo'),bd=document.getElementById('bdef'),f=document.getElementById('bqf'),mkI=(s,fn)=>{const i=new Image();i.onload=()=>fn(i);i.src='data:image/png;base64,'+s};
 const ORI={imgs:{},rg:{}};for(const k in imgs)ORI.imgs[k]=imgs[k].slice();for(const k in rg)ORI.rg[k]=Array.isArray(rg[k])?rg[k].slice():rg[k];
 const cloneSet=()=>{const C={imgs:{},rg:{}};for(const k in ORI.imgs)C.imgs[k]=ORI.imgs[k].slice();for(const k in ORI.rg)C.rg[k]=Array.isArray(ORI.rg[k])?ORI.rg[k].slice():ORI.rg[k];return C};
 let CC=cloneSet(),target='p';

 // --- appearance-only characters ("skin2"): build every frame + the cut-outs from the part images with the shared skeleton engine
 const ldI=b=>{const i=new Image();i.src='data:image/png;base64,'+b;return i},asImg=c=>{c.complete=true;c.naturalWidth=c.width;c.naturalHeight=c.height;return c},hexRGB=h=>/^#?[0-9a-f]{6}$/i.test(h||'')?[0,2,4].map(i=>parseInt(h.replace('#','').slice(i,i+2),16)):null;
 let SKE=null,busy=Promise.resolve();const enqueue=fn=>busy=busy.then(fn,fn);
 const skel=async()=>{if(SKE)return SKE;const OWN={},REFI={},HANDI={};for(const a in SKD.own)OWN[a]=SKD.own[a].map(ldI);for(const k in SKD.ref)REFI[k]=ldI(SKD.ref[k]);for(const k of['hF','hB','hS'])HANDI[k]=ldI(RIG[k][0]);
  await Promise.all([...Object.values(OWN).flat(),...Object.values(REFI),...Object.values(HANDI),...Object.values(ORI.imgs).flat()].map(i=>i.decode?i.decode().catch(()=>{}):0));
  return SKE=SkelEngine({meta:SKD.meta,poses:SKD.poses,frame:(a,i)=>ORI.imgs[a][i],own:(a,i)=>OWN[a][i],ref:REFI,canon:SKD.canon,rigBox:SKD.rig,handImgs:HANDI,defSkin:SKD.skin,defShoe:SKD.shoeCol})};
 const LATE=['cry','rejoice'];   // crying / rejoicing are only needed after the first basket: built AFTER the match has started
 const applySkin=async(j,I,R,pg,part)=>{const E=await skel(),parts={};
  for(const k of['head','jersey'])if(j.parts&&j.parts[k]&&j.parts[k].png){const im=ldI(j.parts[k].png);await im.decode();parts[k]={c:im,adj:j.parts[k].adj||{s:1,x:0,y:0,r:0}}}
  const S={head:parts.head||null,jersey:parts.jersey||null,skin:hexRGB(j.skin)||SKD.skin,shoe:hexRGB(j.shoes)||SKD.shoeCol},out=await E.buildAll(S,pg,part==='late'?LATE:part==='core'?Object.keys(SKD.meta).filter(a=>!LATE.includes(a)):null,part==='late',part==='late'?8:40);
  for(const k in I){const fr=out.frames[k];if(fr&&fr.length===I[k].length)fr.forEach((c,i)=>I[k][i]=asImg(c))}
  const r=out.rig;if(!r)return;for(const k of['head','torso','shoes','hF','hB','hS','jsh'])R[k]=asImg(r[k]);r.run.forEach((c,i)=>R.run[i]=asImg(c))};
 const apply=(j,I,R)=>{let n=0;for(const k in I){const fr=j.anims&&j.anims[k]&&j.anims[k].frames;if(fr&&fr.length===I[k].length){fr.forEach((s,i)=>mkI(s,im=>{I[k][i]=im}));n++}}
  const r=j.rig;if(r){for(const k of['head','torso','shoes','hF','hB','hS','jsh'])if(r[k])mkI(r[k],im=>{R[k]=im});if(r.run&&r.run.length===R.run.length)r.run.forEach((s,i)=>mkI(s,im=>{R.run[i]=im}))}return n};
 const pick=t=>{target=t;f.click()};if(bq)bq.onclick=()=>pick('p');if(bo)bo.onclick=()=>pick('c');
 if(f)f.onchange=async()=>{const tg=target,btn=tg==='p'?bq:bo,pre=tg==='p'?'Me: ':'Opponent: ',old=btn.textContent,I=tg==='p'?imgs:CC.imgs,R=tg==='p'?rg:CC.rg;
  try{const j=JSON.parse(await f.files[0].text());
   if(j.format==='skin2'){btn.textContent='Building...';await enqueue(()=>applySkin(j,I,R,p=>{btn.textContent='Building '+Math.round(p*100)+'%'}));btn.textContent=pre+(j.name||'custom')}
   else if(apply(j,I,R))btn.textContent=pre+(j.name||'custom')   // older frame-based files
   else throw 0
  }catch(e){btn.textContent=old;alert('Could not read that character file')}f.value=''};
 if(bd)bd.onclick=()=>{for(const k in ORI.imgs)ORI.imgs[k].forEach((im,i)=>imgs[k][i]=im);for(const k in ORI.rg)rg[k]=Array.isArray(ORI.rg[k])?ORI.rg[k].slice():ORI.rg[k];CC=cloneSet();bq.textContent='Me: load character';bo.textContent='Opponent: load character'};
  // used by the menus (menu_flow.js): load a character for 'p' (you) or 'c' (the opponent); sets already built are cached by key so a repeat match starts instantly
 {const SC={},late={p:null,c:null},cur={p:null,c:null},KS=['head','torso','shoes','hF','hB','hS','jsh'],snap=(I,R)=>({I:Object.fromEntries(Object.keys(I).map(k=>[k,I[k].slice()])),R:Object.fromEntries(KS.map(k=>[k,R[k]])),run:R.run.slice()}),put=(s,I,R)=>{for(const k in s.I)s.I[k].forEach((c,i)=>I[k][i]=c);KS.forEach(k=>R[k]=s.R[k]);s.run.forEach((c,i)=>R.run[i]=c)};
  const keep=(key,I,R)=>{SC[key]=snap(I,R);const ks=Object.keys(SC);if(ks.length>2)delete SC[ks[0]]};
  window.HLSkin={warm:()=>enqueue(async()=>{await skel()}),apply:(j,who,key,pg,full)=>enqueue(async()=>{if(cur[who]===key)return;const I=who==='p'?imgs:CC.imgs,R=who==='p'?rg:CC.rg;late[who]=null;
    if(!SC[key]){await applySkin(j,I,R,pg,full?null:'core');if(full)keep(key,I,R);else late[who]={j,key,I,R}}else put(SC[key],I,R);cur[who]=key}),
   finish:()=>enqueue(async()=>{for(const who of['p','c']){const L=late[who];if(!L||cur[who]!==L.key)continue;late[who]=null;await applySkin(L.j,L.I,L.R,null,'late');keep(L.key,L.I,L.R)}}),
   reset:who=>enqueue(async()=>{if(who==='p'){for(const k in ORI.imgs)ORI.imgs[k].forEach((im,i)=>imgs[k][i]=im);for(const k in ORI.rg)rg[k]=Array.isArray(ORI.rg[k])?ORI.rg[k].slice():ORI.rg[k]}else CC=cloneSet();cur[who]=null})}}
 // the clone is drawn with its own sprite set (drawActorBody reads imgs[] and rg.*, so they are swapped in just for that call)
 const dc=drawClone;drawClone=function(){const si={},sr={};for(const k in CC.imgs){si[k]=imgs[k];imgs[k]=CC.imgs[k]}for(const k in CC.rg){sr[k]=rg[k];rg[k]=CC.rg[k]}
  try{dc()}finally{for(const k in si)imgs[k]=si[k];for(const k in sr)rg[k]=sr[k]}}}