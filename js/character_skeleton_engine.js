// ======================= SHARED SKELETAL PUPPET ENGINE =======================
// One skeleton for every character. The animation lives HERE (per-frame pose tracks for head / jersey / both shoes, the hand art, the ball
// and the cut-out pieces used for shooting / stealing / dunking), never in a character file. A character file ("skin") is only appearance:
// the head image, the jersey image, their arrangement (size / offset / tilt), the skin colour and the sneaker colour. The engine poses those parts
// on the skeleton for every frame of every animation. Parts a skin does not provide are the original ones, recoloured.
//   E = { meta:{anim:{w,h,n}}, poses:{anim:[[head,jersey,shoeA,shoeB],...]} (each [x,y,rotDeg,scale]), frame(a,i), own(a,i), ref:{head,jersey,shoe},
//         canon:{head:[w,h],jersey:[w,h]}, rigBox:{head,torso,shoes,run:[..],jsh}, handImgs:{hF,hB,hS}, defSkin:[r,g,b], defShoe:[r,g,b] }
//   S = { head:{c,adj}|null, jersey:{c,adj}|null, skin:[r,g,b], shoe:[r,g,b] }   (c = image/canvas, adj = {s,x,y,r})
function SkelEngine(E){
 const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},same=(a,b)=>a[0]==b[0]&&a[1]==b[1]&&a[2]==b[2];
 const rdy=i=>!!i&&(i.getContext?true:(i.complete&&i.naturalWidth>0));
 let LC={},LP={},TC={},cs=E.defSkin.slice(),cc=E.defShoe.slice(),ST={R:null,T:null},SHC=null;
 const rgb2hsv=(r,g,b)=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){h=mx==r?((g-b)/d+6)%6:mx==g?(b-r)/d+2:(r-g)/d+4}return[h*60,mx?d/mx:0,mx]};
 const hsv2rgb=(h,s,v)=>{const f=n=>{const k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1))};return[f(5)*255,f(3)*255,f(1)*255]};
 function shoePx(p,j){const h=rgb2hsv(p[j],p[j+1],p[j+2]),R=ST.R,T=ST.T;
  if(h[1]>.3&&Math.abs(h[0]-R[0])<45){const o=hsv2rgb((T[0]+(h[0]-R[0])*.5+360)%360,Math.min(1,h[1]*(T[1]/R[1])),Math.min(1,h[2]*(T[2]/R[2])));p[j]=o[0];p[j+1]=o[1];p[j+2]=o[2]}}
 function recol(c,fn){const x=c.getContext('2d',{willReadFrequently:true}),im=x.getImageData(0,0,c.width,c.height);fn(im.data);const o=mk(c.width,c.height);o.ox=c.ox||0;o.oy=c.oy||0;o.getContext('2d').putImageData(im,0,0);return o}
 // colours: hands follow the skin colour, sneakers follow the shoe colour
 function use(S){const sk=S.skin||E.defSkin,sh=S.shoe||E.defShoe;
  if(!same(cs,sk)){cs=sk.slice();TC={}}
  if(!same(cc,sh)||(!SHC&&!same(sh,E.defShoe)&&rdy(E.ref.shoe))||!ST.R){cc=sh.slice();TC={};ST={R:rgb2hsv(...E.defShoe),T:rgb2hsv(...sh)};SHC=null;
   if(!same(sh,E.defShoe)&&rdy(E.ref.shoe)){const c=mk(E.ref.shoe.naturalWidth,E.ref.shoe.naturalHeight),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(E.ref.shoe,0,0);
    const im=x.getImageData(0,0,c.width,c.height);for(let j=0;j<im.data.length;j+=4)if(im.data[j+3]>=10)shoePx(im.data,j);x.putImageData(im,0,0);SHC=c}}}
 function tintSkin(c){const r=cs[0]/E.defSkin[0],g=cs[1]/E.defSkin[1],b=cs[2]/E.defSkin[2];
  return recol(c,p=>{for(let j=0;j<p.length;j+=4){if(p[j+3]<10)continue;const R=p[j],G=p[j+1],B=p[j+2],mx=Math.max(R,G,B),mn=Math.min(R,G,B);
   const sat=mx?(mx-mn)/mx:0,t=R>B?(G-B)/(R-B):0;if(sat<.8&&R>=G&&G>=B&&t>.05&&t<.75){p[j]=Math.min(255,R*r);p[j+1]=Math.min(255,G*g);p[j+2]=Math.min(255,B*b)}}})}
 function handsL(key,c){if(same(cs,E.defSkin))return c;const k=key+'h';return TC[k]||(TC[k]=tintSkin(c))}
 function shoeL(key,z,c){if(same(cc,E.defShoe))return c;const k=key+'s'+z;return TC[k]||(TC[k]=recol(c,p=>{for(let j=0;j<p.length;j+=4)if(p[j+3]>=10)shoePx(p,j)}))}
 // the original frame split into its 5 pieces by the ownership map: shoe(back), shoe(front), jersey, head, hands
 function layers(a,i){const k=a+'_'+i;if(LP[k])return LP[k];const f=E.frame(a,i),o=E.own(a,i);if(!rdy(f)||!rdy(o))return null;
  const w=E.meta[a].w,h=E.meta[a].h,c=mk(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(f,0,0);const F=x.getImageData(0,0,w,h).data;
  x.clearRect(0,0,w,h);x.drawImage(o,0,0);const O=x.getImageData(0,0,w,h).data,Z=new Int8Array(w*h),bb=[0,1,2,3,4].map(()=>[w,h,-1,-1]);
  for(let p=0;p<w*h;p++){const z=Math.round(O[p*4]/40)-1;if(z<0||z>4){Z[p]=-1;continue}Z[p]=z;const b=bb[z],px=p%w,py=(p/w)|0;if(px<b[0])b[0]=px;if(px>b[2])b[2]=px;if(py<b[1])b[1]=py;if(py>b[3])b[3]=py}
  return LP[k]=bb.map((b,z)=>{if(b[2]<0){const q=mk(1,1);q.ox=q.oy=0;return q}const bw=b[2]-b[0]+1,bh=b[3]-b[1]+1,d=new ImageData(bw,bh),D=d.data;
   for(let yy=0;yy<bh;yy++)for(let xx=0;xx<bw;xx++){const p=(yy+b[1])*w+xx+b[0];if(Z[p]!==z)continue;const s=p*4,t=(yy*bw+xx)*4;D[t]=F[s];D[t+1]=F[s+1];D[t+2]=F[s+2];D[t+3]=F[s+3]}
   const q=mk(bw,bh);q.ox=b[0];q.oy=b[1];q.getContext('2d').putImageData(d,0,0);return q})}
 const dc=(x,c)=>x.drawImage(c,c.ox||0,c.oy||0);
 async function prep(slice){let T=performance.now();for(const a in E.meta)for(let i=0;i<E.meta[a].n;i++){layers(a,i);if(performance.now()-T>slice){T=performance.now();await new Promise(r=>{const m=new MessageChannel();m.port1.onmessage=()=>r();m.port2.postMessage(0)})}}}
 // pose a part on the skeleton: translate to the bone, rotate, scale, then the skin's own arrangement (offset / tilt / size)
 function part(x,key,pt,pose){const c=pt.c,cn=E.canon[key],A=pt.adj||{s:1,x:0,y:0,r:0},f=Math.min(cn[0]/(c.naturalWidth||c.width),cn[1]/(c.naturalHeight||c.height))*(A.s||1),w=c.naturalWidth||c.width,h=c.naturalHeight||c.height;
  x.save();x.translate(pose[0],pose[1]);x.rotate(-pose[2]*Math.PI/180);x.scale(pose[3],pose[3]);x.translate(A.x||0,A.y||0);x.rotate(-(A.r||0)*Math.PI/180);x.drawImage(c,-w*f/2,-h*f/2,w*f,h*f);x.restore()}
 function refDraw(x,pose,im){const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;x.save();x.translate(pose[0],pose[1]);x.rotate(-pose[2]*Math.PI/180);x.scale(pose[3],pose[3]);x.drawImage(im,-w/2,-h/2);x.restore()}
 // one frame of one animation
 function draw(x,a,i,S){use(S);const A=E.meta[a],po=E.poses[a][i],L=layers(a,i);x.clearRect(0,0,A.w,A.h);
  if(!L){const f=E.frame(a,i);if(rdy(f))x.drawImage(f,0,0);return}
  const key=a+'_'+i,rp=[0,0,S.jersey,S.head],PO=[po[3],po[2],po[1],po[0]],RI=[SHC||E.ref.shoe,SHC||E.ref.shoe,E.ref.jersey,E.ref.head],NM=['','','jersey','head'];
  for(let z=0;z<4;z++){
   if(z>=2&&rp[z]){part(x,NM[z],rp[z],PO[z]);continue}
   for(let q=z+1;q<4;q++)if(rp[q]){ // a replaced part in front is smaller than the old one: fill what was hidden under it with the original piece
    const t2=mk(A.w,A.h),y=t2.getContext('2d');refDraw(y,PO[z],RI[z]);y.globalCompositeOperation='destination-in';dc(y,L[q]);x.drawImage(t2,0,0)}
   dc(x,z<2?shoeL(key,z,L[z]):L[z])}
  dc(x,handsL(key,L[4]))}
 // the cut-out pieces the game uses for shooting, stealing and dunking (head, torso, shoes, run shoes, jump shoes, hands)
 async function rig(S){use(S);const B=E.rigBox,r={},po=E.poses.idle[0],one=(an,f)=>{const c=mk(E.meta[an].w,E.meta[an].h);f(c.getContext('2d'));return c},
  crop=(c,b)=>{const o=mk(b[2],b[3]);o.getContext('2d').drawImage(c,-b[0],-b[1]);return o};
  LC={};const L0=layers('idle',0);
  r.head=crop(one('idle',x=>S.head?part(x,'head',S.head,po[0]):dc(x,L0[3])),B.head);
  r.torso=crop(one('idle',x=>S.jersey?part(x,'jersey',S.jersey,po[1]):dc(x,L0[2])),B.torso);
  const sh=(an,i)=>{const L=layers(an,i);return one(an,x=>{dc(x,shoeL(an+'_'+i,0,L[0]));dc(x,shoeL(an+'_'+i,1,L[1]))})};
  r.shoes=crop(sh('idle',0),B.shoes);r.run=B.run.map((b,i)=>crop(sh('run',i),b));r.jsh=crop(sh('jump',20),B.jsh);
  for(const k in E.handImgs){const im=E.handImgs[k];const c=mk(im.naturalWidth,im.naturalHeight);c.getContext('2d').drawImage(im,0,0);r[k]=same(cs,E.defSkin)?c:tintSkin(c)}
  LC={};return r}
 // every frame of every animation + the cut-out pieces (what the game does when a skin is loaded)
 async function buildAll(S,progress,only,noRig,slice){use(S);const out={frames:{}},names=Object.keys(E.meta).filter(a=>!only||only.includes(a));let total=0,done=0,T0=performance.now();names.forEach(a=>total+=E.meta[a].n);
  for(const a of names){const M=E.meta[a],arr=[];for(let i=0;i<M.n;i++){const c=mk(M.w,M.h);draw(c.getContext('2d'),a,i,S);arr.push(c);delete LC[a+'_'+i];const k=a+'_'+i;delete LP[k];delete TC[k+'h'];delete TC[k+'s0'];delete TC[k+'s1'];
    done++;if(performance.now()-T0>(slice||40)){T0=performance.now();if(progress)progress(done/total);await new Promise(r=>{const m=new MessageChannel();m.port1.onmessage=()=>r();m.port2.postMessage(0)})}}out.frames[a]=arr}
  if(!noRig)out.rig=await rig(S);LC={};return out}
 return{use,draw,rig,buildAll,prep,clear:()=>{LC={};TC={}}}}