// ===== world.js RoxBox =====
var W={on:false,raf:0,ren:null,sc:null,cam:null,ch:null,solids:[],
  spawn:{x:0,y:2,z:0},p:{x:0,y:2,z:0,vy:0,ground:false},
  yaw:0,pitch:0.4,jx:0,jy:0,jump:false,keys:{},last:0,t:0,chatQ:null,chatCb:null,chatRef:null};
var PH=3.1,PW=0.5; // tinggi & setengah lebar pemain

// -- helper bersama (dipakai juga oleh studio.js & avatar.js)
function makeLights(sc){
  sc.add(new THREE.HemisphereLight(0xffffff,0x667788,0.9));
  var d=new THREE.DirectionalLight(0xffffff,0.6); d.position.set(30,60,20); sc.add(d);
}
function makeBase(sc){
  var g=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshLambertMaterial({color:0x5b6b80}));
  g.rotation.x=-Math.PI/2; sc.add(g);
  var gr=new THREE.GridHelper(200,100,0x9fb2cc,0x7d8fa8); gr.position.y=0.02; sc.add(gr);
}
// format part: {t:'box|sphere|floor|spawn',x,y,z,sx,sy,sz,c}
function buildMapPart(p,studio){
  var m;
  if(p.t==='spawn'){
    if(!studio) return null;
    m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0x22cc66,transparent:true,opacity:0.7}));
  }else if(p.t==='sphere'){
    m=new THREE.Mesh(new THREE.SphereGeometry(0.5,16,12),new THREE.MeshLambertMaterial({color:p.c||'#8899aa'}));
  }else{
    m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:p.c||'#8899aa'}));
  }
  m.position.set(p.x||0,p.y||0,p.z||0);
  m.scale.set(p.sx||4,p.sy||1,p.sz||4);
  return m;
}
// karakter blocky: col={skin,shirt,pants}
function buildChar(col){
  col=col||{};
  var skin=col.skin||'#f1c27d',shirt=col.shirt||'#2f6bff',pants=col.pants||'#3b3b4f';
  var g=new THREE.Group();
  function bx(w,h,d,c,x,y,z){
    var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:c}));
    m.position.set(x,y,z); return m;
  }
  function limb(w,h,d,c,x,y){
    var pv=new THREE.Group(); pv.position.set(x,y,0);
    pv.add(bx(w,h,d,c,0,-h/2,0)); return pv;
  }
  var torso=bx(1.2,1.2,0.6,shirt,0,1.6,0);
  var head=bx(0.9,0.9,0.9,skin,0,2.65,0);
  var eL=bx(0.12,0.12,0.05,'#111111',-0.2,2.7,0.46);
  var eR=bx(0.12,0.12,0.05,'#111111',0.2,2.7,0.46);
  var aL=limb(0.5,1.2,0.5,skin,-0.85,2.2), aR=limb(0.5,1.2,0.5,skin,0.85,2.2);
  var lL=limb(0.55,1,0.55,pants,-0.3,1), lR=limb(0.55,1,0.55,pants,0.3,1);
  g.add(torso,head,eL,eR,aL,aR,lL,lR);
  g.userData={aL:aL,aR:aR,lL:lL,lR:lR,head:head,torso:torso};
  return g;
}

// -- map demo (kalau game tidak punya map)
function demoMap(){
  var a=[],c=['#ff5252','#ffb300','#66bb6a','#29b6f6','#ab47bc','#ec407a'];
  for(var i=0;i<6;i++) a.push({t:'box',x:0,y:1+i*1.6,z:-10-i*7,sx:6,sy:1,sz:6,c:c[i]});
  a.push({t:'box',x:12,y:1,z:0,sx:5,sy:2,sz:5,c:'#8d6e63'});
  return a;
}

// -- mulai & berhenti game
function startGame(g){
  $('vGame').classList.remove('hide');
  W.on=true;
  if(!W.ren){
    W.ren=new THREE.WebGLRenderer({canvas:$('gc'),antialias:false});
    W.ren.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    initInput();
  }
  W.sc=new THREE.Scene();
  W.sc.background=new THREE.Color(0x87ceeb);
  W.sc.fog=new THREE.Fog(0x87ceeb,60,160);
  W.cam=new THREE.PerspectiveCamera(65,1,0.1,400);
  resizeGame();
  makeLights(W.sc); makeBase(W.sc);
  W.solids=[{x0:-100,x1:100,y0:-5,y1:0,z0:-100,z1:100}];
  W.spawn={x:0,y:2,z:0};
  var parts=[];
  try{ parts=g.map?JSON.parse(g.map):demoMap(); }catch(e){ parts=[]; }
  if(!Array.isArray(parts)) parts=[];
  parts.forEach(function(p){
    if(p.t==='spawn'){
      W.spawn={x:p.x||0,y:(p.y||0)+(p.sy||1)/2+0.05,z:p.z||0};
      return;
    }
    var m=buildMapPart(p,false); if(!m) return;
    W.sc.add(m);
    var sx=(p.sx||4)/2,sy=(p.sy||1)/2,sz=(p.sz||4)/2;
    W.solids.push({x0:(p.x||0)-sx,x1:(p.x||0)+sx,y0:(p.y||0)-sy,y1:(p.y||0)+sy,z0:(p.z||0)-sz,z1:(p.z||0)+sz});
  });
  W.ch=buildChar(ME.avatar);
  if(typeof applyItems==='function') applyItems(W.ch,ME.avatar);
  W.sc.add(W.ch);
  W.yaw=0; W.pitch=0.4; W.t=0;
  resetChar();
  startChat(g);
  W.last=performance.now();
  W.raf=requestAnimationFrame(gameLoop);
}
function stopGame(){
  W.on=false; cancelAnimationFrame(W.raf);
  if(W.chatQ&&W.chatCb) W.chatQ.off('child_added',W.chatCb);
  W.chatQ=null; W.chatRef=null;
  if(W.sc) W.sc.traverse(function(o){
    if(o.geometry) o.geometry.dispose();
    if(o.material) o.material.dispose();
  });
  W.sc=null; W.jx=0; W.jy=0; W.keys={};
  $('chatBox').innerHTML='';
  $('vGame').classList.add('hide');
}
function resetChar(){
  var s=W.spawn,p=W.p;
  p.x=s.x; p.y=s.y; p.z=s.z; p.vy=0; p.ground=false;
}
function resizeGame(){
  if(!W.ren) return;
  W.ren.setSize(window.innerWidth,window.innerHeight,false);
  if(W.cam){ W.cam.aspect=window.innerWidth/window.innerHeight; W.cam.updateProjectionMatrix(); }
}

// -- loop & fisika
function hit(x,y,z){
  var a=W.solids;
  for(var i=0;i<a.length;i++){
    var s=a[i];
    if(x+PW>s.x0&&x-PW<s.x1&&y+PH>s.y0&&y<s.y1&&z+PW>s.z0&&z-PW<s.z1) return s;
  }
  return null;
}
function gameLoop(now){
  if(!W.on) return;
  W.raf=requestAnimationFrame(gameLoop);
  var dt=Math.min((now-W.last)/1000,0.05); W.last=now; W.t+=dt;
  stepPlayer(dt);
  W.ren.render(W.sc,W.cam);
}
function stepPlayer(dt){
  var p=W.p,K=W.keys;
  var ix=W.jx+((K.d||K.arrowright)?1:0)-((K.a||K.arrowleft)?1:0);
  var iy=W.jy+((K.s||K.arrowdown)?1:0)-((K.w||K.arrowup)?1:0);
  var len=Math.sqrt(ix*ix+iy*iy);
  if(len>1){ ix/=len; iy/=len; len=1; }
  var sy=Math.sin(W.yaw),cy=Math.cos(W.yaw);
  var mx=sy*iy+cy*ix, mz=cy*iy-sy*ix;
  // gerak X lalu Z (dicek tabrakan)
  var nx=p.x+mx*10*dt; if(!hit(nx,p.y,p.z)) p.x=nx;
  var nz=p.z+mz*10*dt; if(!hit(p.x,p.y,nz)) p.z=nz;
  // lompat & gravitasi
  if((W.jump||K[' '])&&p.ground){ p.vy=12; p.ground=false; }
  W.jump=false;
  p.vy-=30*dt;
  var ny=p.y+p.vy*dt, s=hit(p.x,ny,p.z);
  if(s){
    if(p.vy<0){ p.y=s.y1; p.ground=true; } else { p.y=s.y0-PH-0.001; }
    p.vy=0;
  }else{ p.y=ny; p.ground=false; }
  if(p.y<-40) resetChar();
  // model karakter
  var c=W.ch,ud=c.userData;
  c.position.set(p.x,p.y,p.z);
  if(len>0.05){
    var tg=Math.atan2(mx,mz);
    var df=((tg-c.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;
    c.rotation.y+=df*Math.min(1,dt*12);
  }
  var sw=(len>0.05&&p.ground)?Math.sin(W.t*12)*0.9:0, k=Math.min(1,dt*15);
  ud.lL.rotation.x+=(sw-ud.lL.rotation.x)*k;
  ud.lR.rotation.x+=(-sw-ud.lR.rotation.x)*k;
  ud.aL.rotation.x+=(-sw-ud.aL.rotation.x)*k;
  ud.aR.rotation.x+=(sw-ud.aR.rotation.x)*k;
  // kamera
  var d=9,cp=Math.cos(W.pitch);
  W.cam.position.set(p.x+Math.sin(W.yaw)*cp*d,p.y+2+Math.sin(W.pitch)*d,p.z+Math.cos(W.yaw)*cp*d);
  W.cam.lookAt(p.x,p.y+2,p.z);
}

// -- input: joystick, tombol lompat, geser layar = putar kamera, keyboard
function initInput(){
  var joy=$('joy'),knob=$('knob'),jid=null;
  function jm(e){
    var r=joy.getBoundingClientRect();
    var dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
    var m=40,l=Math.sqrt(dx*dx+dy*dy);
    if(l>m){ dx=dx/l*m; dy=dy/l*m; }
    knob.style.left=(38+dx)+'px'; knob.style.top=(38+dy)+'px';
    W.jx=dx/m; W.jy=dy/m;
  }
  joy.addEventListener('pointerdown',function(e){
    jid=e.pointerId; joy.setPointerCapture(e.pointerId); jm(e); e.preventDefault();
  });
  joy.addEventListener('pointermove',function(e){ if(e.pointerId===jid) jm(e); });
  function je(e){
    if(e.pointerId!==jid) return;
    jid=null; W.jx=0; W.jy=0; knob.style.left='38px'; knob.style.top='38px';
  }
  joy.addEventListener('pointerup',je);
  joy.addEventListener('pointercancel',je);

  $('bJ').addEventListener('pointerdown',function(e){ W.jump=true; e.preventDefault(); });

  var gc=$('gc'),cid=null,lx=0,ly=0;
  gc.addEventListener('pointerdown',function(e){
    cid=e.pointerId; lx=e.clientX; ly=e.clientY; gc.setPointerCapture(e.pointerId);
  });
  gc.addEventListener('pointermove',function(e){
    if(e.pointerId!==cid) return;
    W.yaw-=(e.clientX-lx)*0.008;
    W.pitch=Math.max(0.05,Math.min(1.3,W.pitch+(e.clientY-ly)*0.006));
    lx=e.clientX; ly=e.clientY;
  });
  function ce(e){ if(e.pointerId===cid) cid=null; }
  gc.addEventListener('pointerup',ce);
  gc.addEventListener('pointercancel',ce);

  window.addEventListener('keydown',function(e){
    if(!W.on||e.target.tagName==='INPUT') return;
    W.keys[e.key.toLowerCase()]=true;
  });
  window.addEventListener('keyup',function(e){ W.keys[e.key.toLowerCase()]=false; });
  window.addEventListener('resize',resizeGame);
}

// -- chat game (lewat Firebase, per game)
function addChat(n,t){
  var d=document.createElement('div'),b=document.createElement('b');
  b.textContent=n+': ';
  d.appendChild(b); d.appendChild(document.createTextNode(t));
  var cb=$('chatBox'); cb.appendChild(d);
  while(cb.children.length>30) cb.removeChild(cb.firstChild);
  cb.scrollTop=cb.scrollHeight;
}
function startChat(g){
  $('chatBox').innerHTML='';
  W.chatRef=null; W.chatQ=null;
  if(typeof db==='undefined'||!db) return;
  W.chatRef=db.ref('chat/'+g.id);
  W.chatQ=W.chatRef.limitToLast(15);
  W.chatCb=function(s){ var v=s.val()||{}; addChat(v.n||'?',v.t||''); };
  W.chatQ.on('child_added',W.chatCb);
}
function sendGameChat(){
  var inp=$('chatInput'),t=inp.value.trim().slice(0,100);
  if(!t) return;
  inp.value='';
  if(W.chatRef){
    W.chatRef.push({n:ME.name,t:t,ts:firebase.database.ServerValue.TIMESTAMP}).catch(function(){ addChat(ME.name,t); });
  }else addChat(ME.name,t);
                                               }
