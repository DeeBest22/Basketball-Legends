// ---- A: the opponent's hoop (left) is turned to stone: its own art is re-rendered as carved stone, spreads up from the net, stays solid for 10 s (he cannot score), then crumbles back to normal ----
const STONE={ph:0,t:0,p:0,IN:1.5,HOLD:5,OUT:1.5};
const SN={S:2,OX:100,OY:275,W:410,H:430,base:null,tmp:null,nz:null,cr:null};
function oppHoopBlocked(){return STONE.ph===1||STONE.ph===2} // true while his hoop is stone: the opponent's shots must not score
function stoneBuild(){
 const S=SN.S,W=SN.W*S,H=SN.H*S,n=W*H,ok=i=>i.complete&&i.naturalWidth;
 const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.setTransform(S,0,0,S,SN.OX*S,SN.OY*S);return[c,g]};
 const [cv,g]=mk(),bx=-615.5*HS,by=-258*HS;
 // 1. draw the left hoop exactly as it normally looks (stand, back rim, net, front rim), unmirrored, rim centre at the origin
 if(ok(STANDIMG))g.drawImage(STANDIMG,STAND.ox,STAND.oy,STAND.w,STAND.h);
 if(ok(hoopImgs.back))g.drawImage(hoopImgs.back,bx,by,1228*HS,1280*HS);
 g.save();g.translate(bx,by);HL.net.drawRopes(g,HS,{x0:0,y0:0});g.restore();
 if(ok(hoopImgs.front))g.drawImage(hoopImgs.front,bx,by,1228*HS,1280*HS);
 // 2. one-time stone texture (value-noise grain + cracks on the backboard)
 if(!SN.nz){
  const hs=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v)};
  const vn=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
   return hs(ix,iy)*(1-ux)*(1-uy)+hs(ix+1,iy)*ux*(1-uy)+hs(ix,iy+1)*(1-ux)*uy+hs(ix+1,iy+1)*ux*uy};
  const nz=new Float32Array(n);
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++)nz[i]=0.6*vn(x/34,y/34)+0.3*vn(x/11,y/11)+0.1*vn(x/4,y/4);
  const [cc,cg]=mk();cg.setTransform(1,0,0,1,0,0);cg.lineCap='round';cg.lineJoin='round';
  const x0=(SN.OX+STAND.ox+40)*S,x1=(SN.OX+STAND.ox+STAND.w-30)*S,y0=(SN.OY+STAND.oy+30)*S,y1=(SN.OY+STAND.oy+STAND.h-90)*S;
  const walk=(px,py,a,len,w,depth)=>{cg.beginPath();cg.moveTo(px,py);let l=0;
   while(l<len){a+=(Math.random()-.5)*0.6;const st=6+Math.random()*9;px+=Math.cos(a)*st;py+=Math.sin(a)*st;l+=st;cg.lineTo(px,py);
    if(depth<2&&Math.random()<0.05){cg.stroke();walk(px,py,a+(Math.random()<.5?-1:1)*(0.6+Math.random()*0.6),len*0.4,w*0.7,depth+1);cg.beginPath();cg.moveTo(px,py)}}
   cg.lineWidth=w;cg.stroke()};
  cg.strokeStyle='#000';
  for(let k=0;k<4;k++)walk(x0+(k+Math.random())*(x1-x0)/4,y0+Math.random()*(y1-y0),Math.random()*6.283,130+Math.random()*170,2.6*S/2,0);
  const cd=cg.getImageData(0,0,W,H).data,cr=new Float32Array(n);for(let i=0;i<n;i++)cr[i]=cd[i*4+3]/255;
  SN.nz=nz;SN.cr=cr}
 const [sc,sg]=mk();if(ok(STANDIMG))sg.drawImage(STANDIMG,STAND.ox,STAND.oy,STAND.w,STAND.h);
 const sd=sg.getImageData(0,0,W,H).data;
 // 3. turn every pixel into stone: grey-blue value from the original lightness, grain, bump lighting from top-left, dark outline, cracks
 const id=g.getImageData(0,0,W,H),d=id.data,nz=SN.nz,cr=SN.cr,Lm=new Float32Array(n),h=new Float32Array(n);
 for(let i=0;i<n;i++){const o=i*4;const lu=(0.3*d[o]+0.59*d[o+1]+0.11*d[o+2])/255,mx=Math.max(d[o],d[o+1],d[o+2])/255;Lm[i]=lu+0.6*(mx-lu);const a=d[o+3]/255;
  h[i]=a*(0.55+0.7*nz[i]+0.6*Lm[i])-cr[i]*(sd[o+3]>0?1.2:0)}
 for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const i=y*W+x,o=i*4,a=d[o+3];if(!a)continue;
  const sh=h[i-W-1]-h[i+W+1];
  let v=0.16+0.64*Math.pow(Lm[i],1.5)+(nz[i]-0.5)*0.26+sh*0.9;
  if(sd[o+3]>0)v*=1-0.6*cr[i];
  if(d[o-8+3]<100||d[o+8+3]<100||d[o-2*W*4+3]<100||d[o+2*W*4+3]<100)v*=0.55;
  v=v<0?0:v>1?1:v;
  d[o]=v*205;d[o+1]=v*216;d[o+2]=v*248}
 g.setTransform(1,0,0,1,0,0);g.putImageData(id,0,0);
 SN.base=cv;if(!SN.tmp){SN.tmp=document.createElement('canvas');SN.tmp.width=W;SN.tmp.height=H}}
setTimeout(()=>{try{stoneBuild()}catch(e){}},1500); // pre-bake the texture so pressing A has no hitch
function startStone(){if(STONE.ph)return;stoneBuild();STONE.ph=1;STONE.t=0;STONE.p=0}
function stepStone(dt){if(!STONE.ph)return;STONE.t+=dt;
 if(STONE.ph===1){STONE.p=Math.min(1,STONE.t/STONE.IN);if(STONE.t>=STONE.IN){STONE.ph=2;STONE.t=0;STONE.p=1}}
 else if(STONE.ph===2){if(STONE.t>=STONE.HOLD){STONE.ph=3;STONE.t=0}}
 else{STONE.p=Math.max(0,1-STONE.t/STONE.OUT);if(STONE.t>=STONE.OUT){STONE.ph=0;STONE.p=0}}}
function stoneOverlay(C){const p=STONE.p;if(p<=0||!SN.base)return;
 const ox=C-SN.OX,oy=RY-SN.OY;
 if(p>=1){ctx.drawImage(SN.base,ox,oy,SN.W,SN.H);return}
 const W=SN.base.width,H=SN.base.height,F=H*0.2,e=p*p*(3-2*p),g=SN.tmp.getContext('2d');
 g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);g.drawImage(SN.base,0,0);
 const yf=H-e*(H+F),gr=g.createLinearGradient(0,yf,0,yf+F);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,1)');
 g.globalCompositeOperation='destination-in';g.fillStyle=gr;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
 ctx.drawImage(SN.tmp,ox,oy,SN.W,SN.H)}