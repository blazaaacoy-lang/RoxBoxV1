let gR,gS,gC,gP,gv={y:0,vy:0,w:0,s:false,J:0,L:[]};
let cyaw=0,cpit=.55,cd=null,joy={x:0,y:0},jd=0,ac;
let curGame=null,curServer="main",posTick=0,worldObjs=[],otherMeshes={},chatRef=null;

const jb=$("joy"),kn=$("knob"),gcv=$("gc");

function jmove(e){
 const r=jb.getBoundingClientRect(),max=55;
 let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
 const m=Math.hypot(dx,dy);
 if(m>max){dx*=max/m;dy*=max/m}
 joy.x=dx/max;joy.y=dy/max;
 kn.style.left=(45+dx)+"px";kn.style.top=(45+dy)+"px";
}
jb.onpointerdown=e=>{jd=1;jb.setPointerCapture(e.pointerId);jmove(e)};
jb.onpointermove=e=>{if(jd)jmove(e)};
jb.onpointerup=jb.onpointercancel=()=>{jd=0;joy.x=joy.y=0;kn.style.left="45px";kn.style.top="45px"};

$("bJ").onpointerdown=()=>gv.J=1;
$("bJ").onpointerup=$("bJ").onpointerleave=()=>gv.J=0;

gcv.onpointerdown=e=>{cd={x:e.clientX,y:e.clientY}};
gcv.onpointermove=e=>{
 if(!cd)return;
 cyaw-=(e.clientX-cd.x)*.008;
 cpit=Math.max(.1,Math.min(1.2,cpit+(e.clientY-cd.y)*.005));
 cd={x:e.clientX,y:e.clientY};
};
gcv.onpointerup=gcv.onpointerleave=()=>cd=null;

function sfx(t){
 try{
  ac=ac||new(window.AudioContext||window.webkitAudioContext)();
  const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;
  o.connect(g);g.connect(ac.destination);
  o.type=t==1?"square":"sine";
  o.frequency.setValueAtTime(t==1?400:t==2?220:600,n);
  o.frequency.exponentialRampToValueAtTime(t==1?800:t==2?130:900,n+.12);
  g.gain.setValueAtTime(.08,n);
  g.gain.exponentialRampToValueAtTime(.001,n+.12);
  o.start(n);o.stop(n+.13);
 }catch(e){}
}
document.addEventListener("pointerdown",e=>{
 if(e.target.tagName==="BUTTON"&&e.target.id!=="bJ")sfx(3);
});

function makeLabel(txt,verified){
 const c=document.createElement("canvas");c.width=256;c.height=64;
 const x=c.getContext("2d");
 x.fillStyle="rgba(0,0,0,.5)";x.fillRect(0,10,256,44);
 x.fillStyle=verified?"#00d4ff":"#fff";
 x.font="bold 28px Arial";x.textAlign="center";
 x.fillText(txt+(verified?" ✔":""),128,42);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true}));
 s.scale.set(3.8,1,1);s.position.set(0,5.2,0);return s;
}

function buildGameGuy(data){
 const w=data.wear||[],g=new THREE.Group(),add=(...a)=>a.forEach(m=>g.add(m));
 const isDia=w.includes("berlian");
 const skin=data.gender==="P"?0xffd8c2:0xf5cd98;
 const shirt=w.includes("baju1")?0xff7ab8:w.includes("baju2")?0x3cb371:0x3a7bd5;
 const pants=0x2b2f3a;
 const bm=isDia?DM:mat(shirt);
 add(
  mkBox(1.2,1.2,1.2,isDia?DM:mat(skin),0,3.75,0),
  mkBox(1.6,1.8,.9,bm,0,2.25,0),
  mkLimb(.6,1.7,.6,bm,-1.1,3.1,0),
  mkLimb(.6,1.7,.6,bm,1.1,3.1,0),
  mkLimb(.7,1.6,.7,isDia?DM:mat(pants),-.45,1.3,0),
  mkLimb(.7,1.6,.7,isDia?DM:mat(pants),.45,1.3,0)
 );
 add(mkBox(.18,.22,.05,0,-.27,3.85,.61),mkBox(.18,.22,.05,0,.27,3.85,.61),mkBox(.35,.07,.05,0,0,3.5,.61));
 if(w.includes("rambut"))add(mkBox(1.3,.35,1.3,0x2a4bd8,0,4.42,0),mkBox(1.3,.8,.35,0x2a4bd8,0,3.95,-.55));
 if(w.includes("topi"))add(mkBox(1.4,.3,1.4,0xdd2222,0,4.45,0),mkBox(.9,.4,.9,0xdd2222,0,4.75,0));
 if(w.includes("kacamata"))add(mkBox(1.3,.28,.1,0x111111,0,3.85,.65));
 if(w.includes("mahkota"))add(mkBox(1.2,.35,1.2,0xffd700,0,4.45,0));
 if(w.includes("sayap")){const a=mkBox(.12,1.9,1.2,0xb04bff,-1.3,2.5,-.75),b=mkBox(.12,1.9,1.2,0xb04bff,1.3,2.5,-.75);a.rotation.z=.4;b.rotation.z=-.4;add(a,b)}
 const L=["aL","aR","lL","lR"];
 // kasih nama ke lengan/kaki buat animasi (index 2,3,4,5)
 [g.children[2],g.children[3],g.children[4],g.children[5]].forEach((c,i)=>c.name=L[i]);
 g.add(makeLabel(data.name||"Player",data.verified));
 return g;
}

function setupWorld(){
 if(gR)return;
 gR=new THREE.WebGLRenderer({canvas:gcv,antialias:true});
 gS=new THREE.Scene();
 gS.background=new THREE.Color(0x9fe0ff);
 gS.fog=new THREE.Fog(0x9fe0ff,80,220);
 gC=new THREE.PerspectiveCamera(60,1,.1,600);
 gS.add(new THREE.AmbientLight(0xffffff,1));
 const d=new THREE.DirectionalLight(0xffffff,.9);d.position.set(40,60,30);gS.add(d);
 // lantai cerah
 const floor=mkBox(400,1,400,0x7ddc5b,0,-.5,0);
 gS.add(floor);
 const gr=new THREE.GridHelper(400,100,0xffffff,0x6cc94c);
 gr.position.y=.02;gS.add(gr);
 // matahari
 const sun=new THREE.Mesh(new THREE.SphereGeometry(8,16,16),new THREE.MeshBasicMaterial({color:0xfff176}));
 sun.position.set(80,90,-100);gS.add(sun);
 // awan
 for(let i=0;i<10;i++){
  const cl=new THREE.Mesh(new THREE.SphereGeometry(6+Math.random()*4,10,10),new THREE.MeshLambertMaterial({color:0xffffff}));
  cl.position.set((Math.random()-.5)*180,30+Math.random()*15,(Math.random()-.5)*180);
  cl.scale.y=.5;gS.add(cl);
 }
 resizeWorld();
 window.addEventListener("resize",resizeWorld);
}
function resizeWorld(){
 if(!gR)return;
 gR.setSize(innerWidth,innerHeight,false);
 gC.aspect=innerWidth/innerHeight;
 gC.updateProjectionMatrix();
}

function loadMapParts(gid){
 // hapus part lama
 worldObjs.forEach(o=>gS.remove(o));
 worldObjs=[];
 db.ref("games/"+gid+"/map").once("value").then(s=>{
  const d=s.val();
  if(d&&Array.isArray(d)){
   d.forEach(p=>spawnMapPart(p));
  }else{
   // default: beberapa bola warna-warni
   for(let i=0;i<8;i++){
    spawnMapPart({type:"sphere",color:"#"+(0x333333+Math.floor(Math.random()*0xcccccc)).toString(16).slice(0,6),x:(Math.random()-.5)*30,y:1.2,z:(Math.random()-.5)*30});
   }
  }
 });
}
function spawnMapPart(p){
 const type=p.type||"box";
 const geo=type==="sphere"?new THREE.SphereGeometry(1.2,16,16):
  type==="cylinder"?new THREE.CylinderGeometry(1,1,2,16):
  type==="cone"?new THREE.ConeGeometry(1.2,2.4,16):
  new THREE.BoxGeometry(2,2,2);
 const col=new THREE.Color(p.color||"#00d4ff");
 const m=new THREE.Mesh(geo,new THREE.MeshPhongMaterial({color:col,shininess:60}));
 m.position.set(p.x||0,p.y||1,p.z||0);
 if(p.script)m.userData.script=p.script;
 gS.add(m);worldObjs.push(m);
}

function enterGame(gid,sid){
 curGame=gid;curServer=sid||"main";
 setupWorld();
 loadMapParts(gid);
 // spawn player
 if(gP)gS.remove(gP);
 gP=buildGameGuy({...userData,wear:userData.wear||[]});
 gP.position.set(0,0,0);gS.add(gP);
 gv={y:0,vy:0,w:0,s:false,J:0,L:["aL","aR","lL","lR"].map(n=>gP.getObjectByName(n))};
 cyaw=0;cpit=.55;
 $("gameArea").classList.remove("hide");
 inGame=1;
 if(currentUser){
  startOnlineTracking(gid);
  db.ref("online/"+currentUser.uid).update({game:gid,server:sid||"main",x:0,y:0,z:0,rot:0,wear:userData.wear||[],gender:userData.gender||"L",verified:!!userData.verified});
 }
 // listen pemain lain & bot di game+server sama
 db.ref("online").on("value",s=>{
  const all=s.val()||{};
  const now=Date.now();
  Object.keys(all).forEach(uid=>{
   if(uid===currentUser.uid)return;
   const p=all[uid];
   if(p.game!==curGame||p.server!==curServer)return;
   if(p.isBot&&p.expires&&p.expires<now)return;
   if(!otherMeshes[uid]){
    const mesh=buildGameGuy({name:p.name,wear:p.wear||[],gender:p.gender,verified:p.verified});
    gS.add(mesh);
    otherMeshes[uid]={mesh,bot:!!p.isBot};
   }
   const o=otherMeshes[uid];
   const target={x:p.x||0,y:p.y||0,z:p.z||0,rot:p.rot||0};
   if(o.bot){
    // bot jalan-jalan kecil
    o.mesh.position.set(target.x,0,target.z+Math.sin(now/500+uid.length)*1.5);
    o.mesh.rotation.y=now/1000;
   }else{
    o.mesh.position.lerp(new THREE.Vector3(target.x,0,target.z),.15);
    o.mesh.rotation.y=target.rot;
   }
  });
  // hapus yang udah keluar/expired
  Object.keys(otherMeshes).forEach(uid=>{
   const p=all[uid];
   if(!p||p.game!==curGame||p.server!==curServer||(p.isBot&&p.expires<now)){
    gS.remove(otherMeshes[uid].mesh);
    delete otherMeshes[uid];
   }
  });
 });
 // chat in-game
 if(chatRef)chatRef.off();
 $("chatBox").innerHTML="";
 chatRef=db.ref("chat/"+gid+"/"+curServer).limitToLast(25);
 chatRef.on("child_added",s=>{
  const d=s.val(),el=document.createElement("div");
  el.style.color=d.name===userData.name?"#8ff3ff":"#fff";
  el.textContent=d.name+": "+d.msg;
  $("chatBox").appendChild(el);
  $("chatBox").scrollTop=99999;
 });
 worldLoop();
}

function worldLoop(){
 if(!inGame)return;
 requestAnimationFrame(worldLoop);
 gameStep();
 // kirim posisi ke firebase tiap beberapa frame
 posTick++;
 if(posTick%10===0&&currentUser){
  db.ref("online/"+currentUser.uid).update({
   x:+gP.position.x.toFixed(2),y:+gP.position.y.toFixed(2),z:+gP.position.z.toFixed(2),
   rot:+gP.rotation.y.toFixed(2)
  });
 }
 gR.render(gS,gC);
}

function gameStep(){
 const sa=Math.sin(cyaw),ca=Math.cos(cyaw);
 const mx=sa*(-joy.y)-ca*joy.x,mz=ca*(-joy.y)+sa*joy.x;
 const mag=Math.hypot(mx,mz);
 if(mag>.1){
  gP.position.x+=mx*.26;
  gP.position.z+=mz*.26;
  let d=Math.atan2(mx,mz)-gP.rotation.y;
  d=Math.atan2(Math.sin(d),Math.cos(d));
  gP.rotation.y+=d*.25;
  gv.w+=.35*mag;
 }else gv.w=0;
 if(gv.J&&gv.y<=0){gv.vy=.42;sfx(1)}
 gv.vy-=.022;gv.y+=gv.vy;
 if(gv.y<0){gv.y=0;gv.vy=0}
 gP.position.y=gv.y;
 // animasi
 if(gv.y>0){
  gv.L.forEach(l=>{if(l)l.rotation.x=-2.4});
 }else{
  const sw=Math.sin(gv.w)*.8;
  if(gv.L[0])gv.L[0].rotation.x=sw;
  if(gv.L[1])gv.L[1].rotation.x=-sw;
  if(gv.L[2])gv.L[2].rotation.x=-sw;
  if(gv.L[3])gv.L[3].rotation.x=sw;
  const st=Math.sin(gv.w)>0;
  if(st!==gv.s&&mag>.1)sfx(2);
  gv.s=st;
 }
 const dist=11;
 gC.position.set(
  gP.position.x-sa*Math.cos(cpit)*dist,
  gv.y+3+Math.sin(cpit)*dist,
  gP.position.z-ca*Math.cos(cpit)*dist
 );
 gC.lookAt(gP.position.x,gv.y+2,gP.position.z);
}

function stopGame(){
 inGame=0;
 $("gameArea").classList.add("hide");
 if(chatRef){chatRef.off();chatRef=null}
 if(currentUser)db.ref("online/"+currentUser.uid).remove();
 Object.values(otherMeshes).forEach(o=>gS&&gS.remove(o.mesh));
 otherMeshes={};
}
function resetChar(){
 if(gP){gP.position.set(0,0,0);gv.y=0;gv.vy=0}
 $("gameMenu").classList.add("hide");
}
function sendChat(){
 const v=$("chatInput").value.trim();
 if(!v||!currentUser||!curGame)return;
 db.ref("chat/"+curGame+"/"+curServer).push({
  name:userData.name,msg:v,ts:Date.now()
 });
 $("chatInput").value="";
}
