function updFx(dt){
 const spr=sprT>0&&state==='sprint';
 if(spr&&!prevSpr){
  for(let i=0;i<7;i++)fxs.push({k:1,x:x-sprD*(10+Math.random()*30),y:GROUND+2,r:6+Math.random()*6,t:0,max:0.5+Math.random()*0.3,f:sprD,vy:10+Math.random()*25});
 }
 prevSpr=spr;
 if(spr){
  let n=dt*60;while(n>0){if(Math.random()<n){
   const hgt=40+Math.random()*190;
   fxs.push({k:0,x:x-sprD*40,off:40,y:GROUND-hgt,len:90+Math.random()*90,w:4+Math.random()*5,
    t:0,max:0.2+Math.random()*0.1,f:sprD,fr:2+Math.random()*2,ph:Math.random()*6.28,amp:0,tint:Math.random()<0.4});}n-=1}
  if(Math.random()<dt*22)fxs.push({k:1,x:x-sprD*20,y:GROUND+2,r:5+Math.random()*5,t:0,max:0.55,f:sprD,vy:8+Math.random()*20});
 }
 for(let i=fxs.length-1;i>=0;i--){const e=fxs[i];e.t+=dt;if(e.k===0)e.x=x-e.f*e.off;if(e.t>=e.max)fxs.splice(i,1)}
}
function drawFx(){
 ctx.save();ctx.lineCap='round';
 for(const e of fxs){const u=e.t/e.max;
  if(e.k===1){const al=(1-u)*0.22;ctx.fillStyle='rgba(225,200,160,'+al+')';const r=e.r+u*22;
   ctx.beginPath();ctx.ellipse(e.x-e.f*u*70,e.y-u*e.vy*1.6-r*0.3,r,r*0.7,0,0,7);ctx.fill();continue}
  if(e.k===4){ctx.strokeStyle='rgba(255,240,200,'+(1-u)*0.9+')';ctx.lineWidth=5*(1-u)+1;for(let q=0;q<12;q++){const an=q*Math.PI/6+0.2,r0=34+u*30,r1=r0+40+u*80;ctx.beginPath();ctx.moveTo(e.x+Math.cos(an)*r0,e.y+Math.sin(an)*r0);ctx.lineTo(e.x+Math.cos(an)*r1,e.y+Math.sin(an)*r1);ctx.stroke()}ctx.lineWidth=7*(1-u)+1;ctx.beginPath();ctx.arc(e.x,e.y,20+u*110,0,7);ctx.stroke();continue}
  if(e.k===3){const al=(1-u)*0.7,r=30+u*140;ctx.strokeStyle='rgba(220,245,255,'+al+')';ctx.lineWidth=5*(1-u)+1;
   ctx.beginPath();ctx.ellipse(e.x,e.y,r*0.45,r,0,-1.1+(e.f<0?Math.PI:0),1.1+(e.f<0?Math.PI:0));ctx.stroke();continue}
  if(e.k===2){const al=Math.sin(Math.PI*u)*0.75;ctx.strokeStyle='rgba(235,250,255,'+al+')';
   const sweep=u*Math.PI*3.2,steps=26;let px=0,py=0;
   for(let s=0;s<=steps;s++){const th=sweep*s/steps,r=e.R*(0.15+th/(Math.PI*3.2))*1.0;
    const X=e.x-e.f*u*60+Math.cos(th*e.dir)*r,Y=e.y+Math.sin(th*e.dir)*r*0.8;
    if(s){ctx.lineWidth=0.6+2.6*(s/steps);ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(X,Y);ctx.stroke()}px=X;py=Y}
   continue}
  // wind ribbon: a tapered comet sliding backwards along a wavy path
  const a=Math.max(0,u*1.3-0.3),b=Math.min(1,u*1.3);if(b<=a)continue;
  const al=Math.min(1,(1-u)*1.6),N=16,top=[],bot=[];
  for(let s=0;s<=N;s++){const p=a+(b-a)*s/N,wx=e.x-e.f*p*e.len,wy=e.y+Math.sin(p*e.fr+e.ph)*e.amp*p;
   const k=Math.sin(Math.PI*s/N),hw=e.w*0.5*Math.pow(k,0.8)*(0.4+0.6*s/N);
   top.push([wx,wy-hw]);bot.push([wx,wy+hw])}
  const hx=top[0][0],tx=top[N][0];
  const g=ctx.createLinearGradient(hx,0,tx,0);const c=e.tint?'200,235,255':'255,255,255';
  g.addColorStop(0,'rgba('+c+','+al+')');g.addColorStop(1,'rgba('+c+',0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(top[0][0],top[0][1]);
  for(let s=1;s<=N;s++)ctx.lineTo(top[s][0],top[s][1]);
  for(let s=N;s>=0;s--)ctx.lineTo(bot[s][0],bot[s][1]);ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
