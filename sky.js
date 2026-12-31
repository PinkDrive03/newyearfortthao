// Paint the distant landscape once. The floating lights use their own drift and depth.
(()=>{
 const sky=document.getElementById('tet'), ctx=sky.getContext('2d'), base=document.createElement('canvas');
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let W,H,d,seed=127,stars=[],lights=[],flares=[];
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const tau=2*Math.PI;
 function dot(c,x,y,r,color){
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 function halo(c,x,y,r,rgb,alpha){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(1,'rgba('+rgb+',0)');
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 }
 function drawLantern(){
   const el=document.createElement('canvas');el.width=el.height=300;
   const c=el.getContext('2d');c.translate(150,150);
   halo(c,0,22,147,'255,147,49',.26);
   const shade=c.createLinearGradient(0,-54,0,50);
   ['#d45c27','#fb8637','#ffbd56','#ffeaa1','#ffb444'].forEach((s,i)=>shade.addColorStop(i/4,s));
   c.fillStyle=shade;c.beginPath();c.moveTo(-44,-39);c.bezierCurveTo(-42,-61,42,-61,44,-39);c.lineTo(32,34);c.quadraticCurveTo(0,54,-32,34);c.closePath();c.fill();
   c.fillStyle='#a32c143b';c.beginPath();c.moveTo(-44,-39);c.lineTo(-24,-48);c.lineTo(-20,39);c.lineTo(-32,34);c.fill();
   c.fillStyle='#ffd7826b';c.beginPath();c.moveTo(44,-39);c.lineTo(22,-46);c.lineTo(18,40);c.lineTo(32,34);c.fill();
   c.strokeStyle='#ad46152e';c.lineWidth=1;
   for(let i=-40;i<28;i+=7){c.beginPath();c.moveTo(-36+i*.12,i);c.quadraticCurveTo(0,i+9,36-i*.12,i);c.stroke()}
   c.fillStyle='#c66625';c.beginPath();c.ellipse(0,38,31,7,0,0,tau);c.fill();
   halo(c,0,28,55,'255,248,147',.98);dot(c,0,35,6,'#fffbdc');
   return el;
 }
 const lantern=drawLantern();
 function resize(){
   seed=509;W=innerWidth;H=innerHeight;d=Math.min(2,devicePixelRatio);
   sky.width=base.width=W*d;sky.height=base.height=H*d;
   const c=base.getContext('2d');c.scale(d,d);ctx.setTransform(d,0,0,d,0,0);
   const grad=c.createLinearGradient(0,0,0,H);
   ['#07152e','#102c50','#175271','#357589','#d2977b','#102643'].forEach((s,i)=>grad.addColorStop([0,.28,.57,.72,.89,1][i],s));
   c.fillStyle=grad;c.fillRect(0,0,W,H);
   const mx=W*.805,my=H*.176,r=Math.min(W*.047,H*.053);
   halo(c,mx,my,r*6,'164,220,245',.17);halo(c,mx,my,r*2.8,'255,219,147',.26);
   c.save();c.translate(mx,my);c.rotate(-.52);
   c.fillStyle='#fff0ba';c.shadowBlur=17*d;c.shadowColor='#ffde8f';
   c.beginPath();c.arc(0,0,r,-Math.PI*.36,Math.PI*1.36);
   c.bezierCurveTo(-1.55*r,.54*r,1.55*r,.54*r,.426*r,-.905*r);c.fill();c.restore();
   stars=Array.from({length:Math.round(W*H/2450)},()=>[rand()*W,rand()*H*.77,rand()**3*1.35+.32,rand()*tau]);
   for(let j=0;j<4;j++){
     c.beginPath();c.moveTo(0,H);
     for(let x=0;x<W+5;x+=3){
       const u=x/W, h=.75+.044*j+.045*Math.cos(u*8+j*1.15)+.013*Math.cos(u*28+j*4)+.007*Math.sin(u*68)+rand()*.003;
       c.lineTo(x,h*H);
     }
     c.lineTo(W,H);c.fillStyle=['#365975','#244963','#153651','#0e2843'][j];c.fill();
   }
   const water=c.createLinearGradient(0,H*.89,0,H);water.addColorStop(0,'#21425d');water.addColorStop(1,'#07172e');
   c.fillStyle=water;c.fillRect(0,H*.89,W,H*.11);
   for(let i=0;i<W*.29;i++){
     const x=rand()*W,y=H*(.89-rand()*.014),sz=rand()*1.4;
     if(Math.sin(x*.038)+rand()<.06)continue;
     dot(c,x,y,sz,'#ffd991');halo(c,x,y,sz*6,'255,168,69',.38);
     for(let j=0;j<7;j++){c.fillStyle='rgba(255,189,92,'+rand()*.3+')';c.fillRect(x+rand()*6-3,H*(.89+.08*rand()**3),rand()*9,1)}
   }
   lights=Array.from({length:Math.max(14,Math.round(W/66))},(_,i)=>{
     const depth=.1+.9*rand()**2;
     return {x:rand(),y:rand(),depth,phase:rand()*tau,speed:.015+.028*depth};
   });
   flares=Array.from({length:5},(_,i)=>{
     const x=[.16,.89,.32,.69,.08][i],y=[.45,.56,.14,.33,.65][i];
     return {x,y,delay:[.92,1.5,3.7,5.1,2.7][i],r:(.086+rand()*.078)*Math.min(W,H),
       tint:['#ffdb89','#fed09f','#9cdeff','#ffbdae','#ffe293'][i],
       sparks:Array.from({length:75},(_,k)=>[k*tau/75+rand()*.04,.48+rand()*.55,rand()])};
   });
   render(0);
 }
 function render(t){
   ctx.drawImage(base,0,0,W,H);
   for(const [x,y,r,p] of stars){
     ctx.globalAlpha=.56+.36*Math.cos(p+t*1.6);
     dot(ctx,x,y,r,'#fff2ce');
     if(r>1.52){ctx.fillRect(x-.45,y-4.7,1,9.4);ctx.fillRect(x-3.3,y-.45,6.6,1)}
   }
   ctx.globalCompositeOperation='lighter';
   for(const f of flares){
     const age=(t+f.delay)%6.5;
     if(age>2.9)continue;
     const reach=f.r*(1-Math.exp(-age*1.87));
     ctx.strokeStyle=f.tint;
     for(const [a,v,q] of f.sparks){
       const b=age*.4;
       ctx.globalAlpha=Math.max(0,Math.min(1,age*4)*(1-b*q-b*.86))*.8;
       const x=Math.cos(a)*reach*v,y=Math.sin(a)*reach*v,drop=age*age*f.r*.085;
       ctx.lineWidth=.7+q;ctx.beginPath();ctx.moveTo(W*f.x+x,H*f.y+y+drop);
       ctx.lineTo(W*f.x+x*(.84+b*.15),H*f.y+y*(.84+b*.15)+drop*.82);ctx.stroke();
     }
   }
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
   for(const l of lights){
     const x=W*l.x+Math.sin(t*.45+l.phase)*26,y=(.94-((l.y+t*l.speed)%1)*1.07)*H;
     const s=Math.min(225,H*.26,W*.34)*l.depth;
     ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(l.phase+t*.72)*.18);
     ctx.globalAlpha=.5+.48*l.depth;ctx.drawImage(lantern,-s/2,-s/2,s,s);ctx.restore();
   }
 }
 resize();addEventListener('resize',resize);
 let last=0;
 function tick(now){
   if(now-last>30){render(now/1000);last=now}
   requestAnimationFrame(tick);
 }
 if(!still)requestAnimationFrame(tick);
})();
