let gR,gS,gC,gP,gv={},cyaw=0,cpit=.5,cd=null,joy={x:0,y:0},jd=0,ac;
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
gcv.onpointermove=e=>{if(!cd)return;cyaw-=(e.clientX-cd.x)*.008;cpit=Math.max(.1,Math.min(1.2,cpit+(e.clientY-cd.y)*.005));cd={x:e.clientX,y:e.clientY}};
gcv.onpointerup=gcv.onpointerleave=()=>cd=null;

function sfx(t){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.connect(g);g.connect(ac.destination);o.type=t==1?"square":"sine";o.frequency.setValueAtTime(t==1?400:t==2?200:600,n);o.frequency.exponentialRampToValueAtTime(t==1?800:t==2?120:900,n+.12);g.gain.setValueAtTime(.08,n);g.gain.exponentialRampToValueAtTime(.001,n+.12);o.start(n);o.stop(n+.13)}catch(e){}}

const DM=new THREE.MeshPhongMaterial({color:0x8ff3ff,specular:0xffffff,shininess:200,emissive:0x2299bb,flatShading:true});
function M(c){return new THREE.MeshPhongMaterial({color:c,shininess:80})}
function bx(w,h,d,c,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c));m.position.set(x,y,z);return m}
function limb(w,h,d,c,x,y,z,n){const p=new THREE.Group();p.position.set(x,y,z);p.name=n;p.add(bx(w,h,d,c,0,-h/2,0));return p}
function makeGuy(){
 const w=userData.wear||[],g=new THREE.Group(),add=(...a)=>a.forEach(m=>g.add(m));
 const sh=w.includes("baju1")?0xff7ab8:w.includes("baju2")?0x3cb371:0x3a7bd5;
 const skin=userData.gender==="P"?0xffd8c2:0xf5cd98;
 const dia=w.includes("berlian");
 add(bx(1.1,1.1,1.1,skin,0,3.35,0),bx(1.3,1.5,.75,sh,0,2,0),
  limb(.45,1.5,.45,sh,-.85,2.7,0,"aL"),limb(.45,1.5,.45,sh,.85,2.7,0,"aR"),
  limb(.55,1.1,.55,0x333333,-.33,1.15,0,"lL"),limb(.55,1.1,.55,0x333333,.33,1.15,0,"lR"));
 add(bx(.16,.2,.05,0,-.24,3.4,.56),bx(.16,.2,.05,0,.24,3.4,.56));
 if(dia)g.traverse(o=>{if(o.isMesh)o.material=DM});
 if(w.includes("rambut"))add(bx(1.2,.35,1.2,0x2a4bd8,0,3.98,0),bx(1.2,.8,.3,0x2a4bd8,0,3.55,-.5));
 if(w.includes("topi"))add(bx(1.3,.3,1.3,0xdd2222,0,4.0,0),bx(.85,.35,.85,0xdd2222,0,4.25,0));
 if(w.includes("kacamata"))add(bx(1.2,.25,.1,0x111111,0,3.4,.6));
 if(w.includes("mahkota"))add(bx(1.1,.3,1.1,0xffd700,0,3.95,0));
 if(w.includes("sayap")){const a=bx(.1,1.7,1.1,0xb04bff,-1.15,2.3,-.65),b=bx(.1,1.7,1.1,0xb04bff,1.15,2.3,-.65);a.rotation.z=.4;b.rotation.z=-.4;add(a,b)}
 return g;
}
function label(t){
 const c=document.createElement("canvas");c.width=256;c.height=64;
 const x=c.getContext("2d");x.fillStyle="#fff";x.font="bold 34px Arial";x.textAlign="center";x.fillText(t,128,44);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true}));
 s.scale.set(4,1,1);s.position.set(0,5,0);return s;
}
function startGame(){
 if(!gR){
  gR=new THREE.WebGLRenderer({canvas:gcv,antialias:true});
  gS=new THREE.Scene();gS.background=new THREE.Color(0x9fe0ff);
  gC=new THREE.PerspectiveCamera(60,1,.1,500);
  gS.add(new THREE.AmbientLight(0xffffff,1));
  const d=new THREE.DirectionalLight(0xffffff,.9);d.position.set(30,50,20);gS.add(d);
  gS.add(bx(400,1,400,0x7ddc5b,0,-.5,0));
  const gr=new THREE.GridHelper(400,100,0xffffff,0x6cc94c);gr.position.y=.01;gS.add(gr);
 }
 if(gP)gS.remove(gP);
 gP=makeGuy();gP.add(label(userData.name));gS.add(gP);
 gv={y:0,vy:0,w:0,s:false,J:0,L:["aL","aR","lL","lR"].map(n=>gP.getObjectByName(n))};
 cyaw=0;cpit=.5;
 gR.setSize(innerWidth,innerHeight);gC.aspect=innerWidth/innerHeight;gC.updateProjectionMatrix();
 $("gameArea").classList.remove("hide");inGame=1;
}
function stopGame(){inGame=0;$("gameArea").classList.add("hide");if(currentUser)db.ref("online/"+currentUser.uid).remove()}
function resetChar(){if(gP){gP.position.set(0,0,0);gv.y=0;gv.vy=0}$("gameMenu").classList.add("hide")}
function gameStep(){
 const sa=Math.sin(cyaw),ca=Math.cos(cyaw);
 const mx=sa*(-joy.y)-ca*joy.x,mz=ca*(-joy.y)+sa*joy.x,mag=Math.hypot(mx,mz);
 if(mag>.1){gP.position.x+=mx*.25;gP.position.z+=mz*.25;let d=Math.atan2(mx,mz)-gP.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));gP.rotation.y+=d*.25;gv.w+=.3*mag}else gv.w=0;
 if(gv.J&&gv.y==0){gv.vy=.4;sfx(1)}
 gv.vy-=.02;gv.y+=gv.vy;if(gv.y<0){gv.y=0;gv.vy=0}gP.position.y=gv.y;
 if(gv.y>0){gv.L[0].rotation.x=gv.L[1].rotation.x=-2.6;gv.L[2].rotation.x=gv.L[3].rotation.x=0}
 else{const sw=Math.sin(gv.w)*.8;gv.L[0].rotation.x=sw;gv.L[1].rotation.x=-sw;gv.L[2].rotation.x=-sw;gv.L[3].rotation.x=sw;const st=Math.sin(gv.w)>0;if(st!=gv.s&&mag>.1)sfx(2);gv.s=st}
 const dist=11;gC.position.set(gP.position.x-sa*Math.cos(cpit)*dist,gv.y+2+Math.sin(cpit)*dist,gP.position.z-ca*Math.cos(cpit)*dist);
 gC.lookAt(gP.position.x,gv.y+2,gP.position.z);
}
function sendChat(){const v=$("chatInput").value.trim();if(!v||!currentUser)return;db.ref("chat/"+currentUser.uid).push({name:userData.name,msg:v,ts:Date.now()});$("chatInput").value=""}
function setupChat(){
 db.ref("chat").limitToLast(30).on("child_added",s=>{
  const d=s.val(),el=document.createElement("div");
  el.className=d.name===userData.name?"me":"other";
  el.textContent=d.name+": "+d.msg;
  $("chatBox").appendChild(el);$("chatBox").scrollTop=9999;
 });
}
