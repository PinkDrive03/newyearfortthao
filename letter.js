'use strict';
const $ = id => document.getElementById(id);
const scene = $('scene'), envelope = $('envelope'), letter = $('letter'), pen = $('pen');
const hint = $('hint'), music = $('music'), song = $('song');
const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi, v));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = v => (v=clamp(v), v*v*(3-2*v));
const progress = (t,a,b) => smooth((t-a)/(b-a));
const rad = a => a*Math.PI/180;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const move = (el, x, y, s, ry=0, rx=0, rz=0) => {
  el.style.transform = 'translate3d('+x+'px,'+y+'px,0) scale('+s+') perspective(3000px) rotateZ('+rz+'deg) rotateX('+rx+'deg) rotateY('+ry+'deg)';
};
function say(text) { if(hint.textContent!==text) hint.textContent=text; }

const sheets=pages.map((_,i)=>{
  const el=document.createElement('section');
  el.className='paper side';el.hidden=true;
  el.innerHTML='<div class="picture"></div><span class="page-num">'+(i+1)+'</span>';
  letter.insertBefore(el,$('half'));
  return el;
});
const measure=document.createElement('canvas').getContext('2d');
function layout(paragraphs,index){
  const list=[];
  let cursor=102,time=0;
  for(const [text,kind=''] of paragraphs){
    const size=({date:34,signature:68,greeting:39})[kind]||43;
    const weight=['greeting','emphasis','signature'].includes(kind)?600:500;
    measure.font=weight+' '+size+'px '+(kind==='signature'?'dancing-script':'mali');
    const rows=[];
    let row='';
    for(const word of text.split(' ')){
      const candidate=row?row+' '+word:word;
      if(row && measure.measureText(candidate).width>845){rows.push(row);row=word;}
      else row=candidate;
    }
    if (rows.length && row.split(' ').length<3) {
      const prev=rows.pop().split(' ');
      while(prev.length>3 && row.split(' ').length<4)row=prev.pop()+' '+row;
      rows.push(prev.join(' '));
    }
    rows.push(row);
    if(kind==='signature')cursor+=12;
    for(const line of rows){
      const width=Math.ceil(measure.measureText(line).width);
      const x=['date','signature'].includes(kind)?916-width:82;
      const start=time,end=start+Math.max(.38,Array.from(line).length/35);
      list.push({text:line,kind,size,width,x,y:cursor,start,end,amount:-1});
      time=end+.11;cursor+=size*1.48;
    }
    cursor+=kind==='date'?12:28;
    time+=.16;
  }
  const ratio=Math.min(1,1130/(list.at(-1).y-102));
  for(const l of list){
    const el=document.createElement('div');
    el.className='ink '+l.kind;el.textContent=l.text;
    l.y=102+(l.y-102)*ratio;
    const size=l.size*Math.min(1,ratio+.04);
    el.style.cssText='left:'+l.x+'px;top:'+(l.y-size*.625)+'px;font-size:'+size+'px;width:'+l.width+'px;letter-spacing:0';
    l.el=el;
    sheets[index].append(el);
  }
  return list;
}
let lines=[],ready=false;
async function prepare(){
  const sample='Thảo Ngọc Hiếu, năm 2027';
  await Promise.all(['500 40px mali','600 40px mali','600 68px dancing-script'].map(f=>document.fonts.load(f,sample))).catch(()=>{});
  lines=pages.map(layout);
  letter.hidden=false;
  for(const sheet of sheets)sheet.hidden=false;
  for(const l of lines.flat())l.el.style.width='max-content';
  const widths=lines.flat().map(l=>l.el.offsetWidth);
  lines.flat().forEach((l,i)=>l.el.style.transform='scaleX('+l.width/Math.max(widths[i],1)+')');
  sheets.forEach(s=>s.hidden=true);letter.hidden=true;
  ready=true;
}
function write(t,i=page) {
  const rows=lines[i];
  let x=rows[0].x,y=rows[0].y;
  for(const l of rows) {
    const amount=clamp((t-l.start)/(l.end-l.start));
    if(amount!==l.amount) {
      l.el.style.clipPath=amount===1?'none':'inset(-5px '+(100-amount*100)+'% -5px -5px)';
      l.amount=amount;
    }
    if(t>=l.start) {x=l.x+l.width*amount;y=l.y;}
    else if(t>l.start-.11){
      const k=progress(t,l.start-.11,l.start);
      x=mix(x,l.x,k);y=mix(y,l.y,k)-21*Math.sin(Math.PI*k);
    }
  }
  return [x,y];
}
let W,H,envW,paperW,fitW;
function resize(){
  W=innerWidth;H=innerHeight;
  envW=Math.min(W*.88,H*.84);
  paperW=Math.min(W*.94,H*.86);
  fitW=Math.min(H*.55,W*.953);
}
resize();window.addEventListener('resize',resize);
let mode='idle', elapsed=0, time=0, speed=1, muted=false, interacted=false;
let turn=0, tilt=0, targetTurn=0, targetTilt=0, initialTurn=0, initialTilt=0;
let zoom=1, desired=1, dx=0,dy=0, page=0;
const chips=Array.from({length:17},(_,i)=>{
  let s=document.createElement('i');$('wax').append(s);
  return [s, Math.sin(i*31)*148,Math.cos(i*6.6)*40, 50+(i*11)%45];
});
function sound(){
  if(!muted && song.paused){
    song.volume=.64;
    song.play().catch(()=>{});
  }
}
music.onclick=()=>{
  muted=!muted;
  if(muted)song.pause();else sound();
  music.setAttribute('aria-pressed',String(!muted));
  music.setAttribute('aria-label',muted?'Bật nhạc':'Tắt nhạc');
};
let lastRead=-1,instant=false,fromPage=0;
function change(next){
  mode=next;elapsed=0;
  letter.classList.toggle('resting',next==='read');
  $('label').style.opacity=next==='idle'?1:0;
  $('skip').hidden=['read','turn'].includes(next);
  $('skip').textContent=next==='writing'?'Đọc ngay':'Mở thư ngay';
  $('zoom').hidden=$('pager').hidden=next!=='read';
  $('prev').disabled=page===0;
  $('next').disabled=page===pages.length-1;
  $('count').textContent=(page+1)+' / '+pages.length;
  scene.style.cursor=next==='idle'?'grab':['wait','read','writing'].includes(next)?'pointer':'default';
  say(({idle:'Nhấn giữ để mở · kéo để xoay',wait:'Chạm vào lá thư',writing:'Chạm để viết nhanh hơn'})[next]||'');
}
function reset(){
  clearTimeout(hold);targetTurn=turn=targetTilt=tilt=0;dx=dy=0;
  speed=desired=zoom=1;page=fromPage=0;instant=false;lastRead=-1;
  letter.hidden=pen.hidden=true;
  change('idle');
}
function openEnvelope(){
  if(mode!=='idle')return;
  initialTurn=turn-360*Math.round(turn/360);initialTilt=tilt;
  change('open');
}
function finish(){
  write(Infinity);lastRead=Math.max(lastRead,page);change('read');
}
function go(index){
  if(mode!=='read'||index<0||index>=pages.length)return;
  fromPage=page;page=index;
  desired=zoom=1;dx=dy=0;
  write(instant || page<=lastRead ? Infinity:-1);
  change('turn');
}
function advance(){
  if(mode==='idle')openEnvelope();
  else if(mode==='wait')change('lift');
  else if(mode==='writing')speed=Math.min(5,speed*2);
  else if(mode==='read')go((page+1)%pages.length);
}
$('next').onclick=()=>go(page+1);
$('prev').onclick=()=>go(page-1);
$('skip').onclick=async()=>{
  if(!ready)await loaded;
  instant=true;finish();
};
$('exit').onclick=()=>{
  reset();song.pause();song.currentTime=0;interacted=false;
};
function setZoom(z){desired=clamp(z,.72,3.5);if(desired<=1) dx=dy=0;}
$('plus').onclick=()=>setZoom(desired*1.24);
$('minus').onclick=()=>setZoom(desired/1.24);
$('fit').onclick=()=>{desired=1;dx=dy=0;};
window.addEventListener('pointerdown',e=>{
  if(e.target.closest('#music')) return;
  interacted=true;sound();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)song.pause();else if(interacted)sound();
});
let hold, drag=null, pointers=new Map(),pinch=0;
const distance=()=>{let [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
scene.onpointerdown=e=>{
  if(e.button!==0)return;
  const x=e.clientX, y=e.clientY;
  scene.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x,y});
  if(pointers.size>1){
    clearTimeout(hold);drag=null;
    pinch=distance()/desired;return;
  }
  drag={x,y,mode,turn,tilt,dx,dy,moved:false};
  if(mode==='idle' && Math.abs(x-W/2)<envW*.55 && Math.abs(y-H/2)<envW*.43)hold=setTimeout(openEnvelope,530);
};
scene.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2 && mode==='read'){setZoom(distance()/pinch);return;}
  if(!drag || mode!==drag.mode)return;
  let x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(Math.hypot(x,y)>6){drag.moved=true;clearTimeout(hold);}
  if(!drag.moved)return;
  if(mode==='idle'){
    targetTurn=drag.turn+x/envW*175;targetTilt=clamp(drag.tilt-y/envW*110,-65,65);
  }else if(mode==='read' && zoom>1.02){
    dx=drag.dx+x;dy=drag.dy+y;
  }
};
function release(e){
  pointers.delete(e.pointerId);clearTimeout(hold);
  if(drag && drag.moved && mode==="read" && zoom<=1.02){
    const delta=e.clientX-drag.x;dx=dy=0;if(Math.abs(delta)>48)go(page+(delta>0?-1:1));
  }
  if(drag && !drag.moved && drag.mode===mode && e.type==='pointerup'){
    const hit=Math.abs(e.clientX-W/2)<envW*.58 && Math.abs(e.clientY-H/2)<envW*.46;
    if(mode==='read'&&e.clientX<W*.4&&page>0)go(page-1);
    else if(mode!=='idle'||hit)advance();
  }
  if(mode==='idle'){targetTurn=360*Math.round(turn/360);targetTilt=0;}
  drag=null;
}
scene.onpointerup=scene.onpointercancel=release;
scene.addEventListener('wheel',e=>{
  if(mode==='read'){e.preventDefault();setZoom(desired*Math.exp(-e.deltaY*.0016));}
},{passive:false});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')return reset();
  if(e.target.closest('button')||e.repeat)return;
  if(e.key==='ArrowLeft'&&mode==='read'){go(page-1);return;}
  if(['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();interacted=true;sound();advance();
  }
  if(mode==='read'){
    if(e.key==='+'||e.key==='=')$('plus').click();
    if(e.key==='-')$('minus').click();
    if(e.key==='0')$('fit').click();
  }
});

function drawEnvelope(x,y,w,ry,rx,rz,opening=0,lift=0){
  move(envelope,x,y,w/1000,ry,rx,rz);
  const front=Math.cos(rad(ry))>=0;
  $('front').hidden=!front;$('reverse').hidden=front;
  if(front)return;
  $('reverse').style.transform='scaleX(-1)';
  const hinge=progress(opening,1.85,2.47);
  $('lid').hidden=hinge>=.5;
  $('lid').style.transform='perspective(1600px) rotateX('+(-180*hinge)+'deg)';
  $('inside').hidden=hinge<.5;
  $('inside').style.transform='perspective(1800px) rotateX('+(180*(hinge-1))+'deg)';
  $('inside').style.filter='brightness('+(.4+.6*hinge)+')';
  $('insert').hidden=lift>=1;
  $('insert').style.transform='translateY('+(-742*lift)+'px)';
  const k=progress(opening,1.35,2.05);
  $('seal').style.transform='translateY('+(-18*k)+'px) rotate('+(k*20)+'deg) scale('+(1-k*k)+')';
  $('wax').hidden=k===0||k===1;
  if(!$('wax').hidden)for(let [el,vx,vy,r] of chips){
    el.style.transform='translate('+(vx*k)+'px,'+(vy*k+145*k*k)+'px) rotate('+(r*k*5)+'deg) scale('+(1-k)+')';
  }
}
function envelopeScene(dt){
  const bob=reduced?0:Math.sin(time*1.12-.45);
  if(mode==='idle'){
    const follow=1-Math.exp(-dt*13);
    turn=mix(turn,targetTurn,follow);tilt=mix(tilt,targetTilt,follow);
    drawEnvelope(-envW*.009,bob*envW*.026,envW,turn+5+2*bob,-10+tilt,-.65);
    return;
  }
  const t=mode==='wait'?4:elapsed;
  const flip=progress(t,0,.69),close=progress(t,.32,1.44),out=progress(t,2.03,3.56);
  const w=mix(mix(envW,Math.min(W*.96,H*1.16),close),Math.min(W*.86,H*.776),out);
  const fy=Math.min(H*.11,w*.15);
  drawEnvelope(0,mix(bob*envW*.018,fy+bob*w*.014,out),w,mix(initialTurn+5,initialTurn<0?-180:180,flip),mix(-10+initialTilt,-10,flip),mix(-.6,.4,out),t);
  if(t>=3.56 && mode==='open')change('wait');
}
function parkEnvelope(k=1){
  const w=mix(paperW*1.03,fitW*1.09,k);
  drawEnvelope(w*.075,mix(paperW*.61,fitW*.593,k),w,180,-13,7,4,1);
}
function showSheet(x,y,w,angle,fold=1,rx=-4,rz=0,curl=0,index=page){
  letter.hidden=false;
  const side=sheets[index];
  for(const el of sheets)if(el.hidden!==(side!==el))el.hidden=side!==el;
  side.style.filter='brightness('+(1-.28*Math.abs(Math.sin(rad(angle))))+')';
  move(letter,x,y,w/1000,angle,rx,rz);
  $('half').hidden=fold>=1;
  $('half').style.transform='perspective(2400px) rotateX('+(fold*180)+'deg)';
  $('half').style.filter='brightness('+(1-.45*Math.sin(Math.PI*fold))+')';
  side.style.clipPath=fold<1?'inset(0 0 '+(50-50*fold)+'% 0)':curl?'polygon(0 0,100% 0,100% '+(100-9*curl)+'%,'+(100-12.6*curl)+'% 100%,0 100%)':'none';
  $('corner').hidden=!curl;
  $('corner').style.transformOrigin='bottom right';
  $('corner').style.transform='scale('+curl+')';
}
function nib(x,y,width,angle){
  pen.hidden=false;
  pen.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+width/755+')';
}
function liftScene(){
  const t=elapsed, rise=progress(t,.18,1.45),slide=progress(t,1.44,2.31),fold=progress(t,2.46,2.88),zoomIn=progress(t,2.56,3.65);
  const w0=Math.min(W*.86,H*.776), w1=Math.min(W*.88,H*.636);
  const w=mix(w0,w1,rise);
  const y=mix(Math.min(H*.11,w0*.15),H*.235,rise);
  const py=mix(y-w*.35-w*.067,-.05*H,slide);
  if(t<1.45) {
    drawEnvelope(0,y,w,180,-10,.4,4,rise);
  }else {
    const sw=mix(w1*.89,paperW,zoomIn);
    drawEnvelope(slide*w1*.08,mix(y,paperW*.61,slide),mix(w1,paperW*1.03,zoomIn),180,-12,slide*7,4,1);
    write(-2);
    showSheet(0,mix(py,0,zoomIn),sw,0,fold);
    if(t>3.53){
      const enter=progress(t,3.53,4.38);
      nib(mix(W*.55,paperW*(lines[0][0].x-500)/1000,enter),mix(H*.15,-paperW*.586,enter),paperW*.76,mix(25,5,enter));
    }
  }
  if(t>=4.4)change('writing');
}
function writingScene(){
  const t=elapsed,rows=lines[page],end=rows.at(-1).end;
  const [x,y]=write(t),out=progress(t,end+.12,end+1.12);
  const w=mix(paperW,fitW,out);
  const travel=Math.max(0,(paperW*1.4-H*.84)/2);
  const scroll=1-2*progress(t,0,end);
  const cy=mix(scroll*travel,-H*.018,out);
  parkEnvelope(out);
  showSheet(0,cy,w,0,1,-3*(1-out),0);
  const a=mix(6+31*clamp(y/1100)-7*x/1000,-98,out);
  nib(mix(w*(x-500)/1000,fitW*.765,out),
    mix(cy+w*((y-700)/1000)+Math.sin(t*75)*w*.003,fitW*.37,out),
    mix(w*(.58+.32*x/1000),fitW*.87,out),a);
  if(t>=end+1.12)finish();
}
function turnScene(){
  const startWriting=!instant && page>lastRead;
  const p=progress(elapsed,0,reduced?.16:.86);
  const q=startWriting?progress(elapsed,.63,1.52):0;
  const w=mix(fitW,paperW,q);
  const dir=page>fromPage?-1:1;
  const center=mix(-H*.018,Math.max(0,(paperW*1.4-H*.84)/2),q);
  parkEnvelope(1-q);
  showSheet(0,center,w,dir*(p<.5?p:p-1)*180,1,-q*3,0,0,p>=.5?page:fromPage);
  const first=lines[page][0];
  nib(mix(fitW*.765,w*(first.x-500)/1000,q),mix(fitW*.37,center+w*(first.y-700)/1000,q),mix(fitW*.87,w*.6,q),mix(-98,8,q));
  if(startWriting && q>=1)change('writing');
  else if(!startWriting && p>=1)finish();
}
function readScene(dt){
  zoom=mix(zoom,desired,1-Math.exp(-dt*13));
  const w=fitW*zoom;
  dx=clamp(dx,-w*.47,w*.47);dy=clamp(dy,-w*.67,w*.67);
  const curl=page<pages.length-1?progress(elapsed,.1,.45)*(.78+.05*Math.sin(time*3)):0;
  parkEnvelope();
  showSheet(dx,dy-H*.018,w,0,1,0,0,curl);
  letter.style.transform='translate('+Math.round(dx)+'px,'+Math.round(dy-H*.018)+'px) scale('+(w/1000)+')';
  nib(fitW*.765,fitW*.37,fitW*.87,-98);
  if(zoom>1.12)pen.hidden=true;
}
let lastTick=performance.now();
function frame(now){
  const dt=clamp((now-lastTick)*.001,0,.09);lastTick=now;time+=dt;
  if(mode!=='lift'||ready)elapsed+=dt*(mode==='writing'?speed:1);
  if(['idle','open','wait'].includes(mode))envelopeScene(dt);
  else if(mode==='lift')liftScene();
  else if(mode==='writing')writingScene();
  else if(mode==='turn')turnScene();
  else readScene(dt);
  requestAnimationFrame(frame);
}
const loaded=prepare();
reset();requestAnimationFrame(frame);
