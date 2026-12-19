// ===== play.js RoxBox v3 FULL (mandiri + fix Studio + GUI + Seat + Squash) =====
var RT={on:false,gid:0,parts:[],timers:[],upd:[],host:null,out:null,P:null,game:null,ws:null,fly:false,up:false,dn:false,hooked:false,under:null,guis:[]};
var RT_AF=Object.getPrototypeOf(async function(){}).constructor;

// ============ FUNGSI PENGGANTI STUDIO.JS (mandiri) ============
var D2R=Math.PI/180;
function isPart(n){return !!n&&(n.cls==="Part"||n.cls==="Ball"||n.cls==="Cylinder"||n.cls==="SpawnLocation")}
function stParts(node){
 var out=[];
 (function w(n){if(!n)return;if(isPart(n))out.push(n);else if(n.cls==="Model")(n.kids||[]).forEach(w)})(node);
 return out;
}
// -- format lama (array part) -> pohon baru, lengkap dengan lantai & spawn
function stLegacyTree(parts){
 var ws={cls:"Workspace",name:"Workspace",kids:[]};
 ws.kids.push({cls:"Part",name:"Baseplate",kids:[],x:0,y:-.5,z:0,rx:0,ry:0,rz:0,sx:300,sy:1,sz:300,c:"#8fa3b8",sh:"box",an:true,cc:true,tr:0,grid:true});
 var sp={cls:"SpawnLocation",name:"SpawnLocation",kids:[],x:0,y:.5,z:0,rx:0,ry:0,rz:0,sx:6,sy:1,sz:6,c:"#2e7d32",sh:"box",an:true,cc:true,tr:0};
 ws.kids.push(sp);
 (parts||[]).forEach(function(p){
  if(!p) return;
  var t=p.t||p.type||"box";
  if(t==="gui"||t==="guiFrame"||t==="guiLabel"||t==="guiButton") return;
  if(t==="spawn"){sp.x=p.x||0;sp.y=p.y||0;sp.z=p.z||0;return}
  var cls=(t==="sphere"||t==="Ball")?"Ball":(t==="cylinder"||t==="Cylinder")?"Cylinder":"Part";
  var sh=(t==="sphere"||t==="Ball")?"sphere":(t==="cylinder"||t==="Cylinder")?"cyl":t==="cone"?"cone":"box";
  var sx=p.sx||p.s||2, sy=p.sy||p.s||(t==="seat"?0.4:2), sz=p.sz||p.s||2;
  var c=p.c||p.color||(t==="seat"?"#8d6e63":"#3a86ff");
  ws.kids.push({cls:cls,name:p.name||"Part",kids:[],
   x:p.x||0,y:p.y==null?1:p.y,z:p.z||0,rx:p.rx||0,ry:p.ry||0,rz:p.rz||0,
   sx:sx,sy:sy,sz:sz,c:c,sh:sh,an:p.anchored!==false,cc:p.canCollide!==false,tr:p.transparency||0});
 });
 return [ws,{cls:"StarterGui",name:"StarterGui",kids:[]},{cls:"ServerScriptService",name:"ServerScriptService",kids:[]}];
}
// -- area tabrak (AABB) yang menghitung rotasi
var _M=null,_E=null;
function stHalf(r){
 if(!_M){_M=new THREE.Matrix4();_E=new THREE.Euler()}
 _E.set((r.rx||0)*D2R,(r.ry||0)*D2R,(r.rz||0)*D2R,"YXZ");_M.makeRotationFromEuler(_E);
 var e=_M.elements,a=Math.abs,sx=r.sx||2,sy=r.sy||2,sz=r.sz||2;
 return {x:(a(e[0])*sx+a(e[4])*sy+a(e[8])*sz)/2,y:(a(e[1])*sx+a(e[5])*sy+a(e[9])*sz)/2,z:(a(e[2])*sx+a(e[6])*sy+a(e[10])*sz)/2};
}
function stRgba(color,a){
 if(!color)return "rgba(0,0,0,"+a+")";
 if(color.indexOf("rgba")===0)return color;
 var c=color.replace("#","");
 if(c.length===3)c=c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
 var r=parseInt(c.substr(0,2),16)||0,g=parseInt(c.substr(2,2),16)||0,b=parseInt(c.substr(4,2),16)||0;
 return "rgba("+r+","+g+","+b+","+a+")";
}
// -- mesh + grid baseplate
var _G={},_GT=null;
function stGeo(s){
 if(_G[s])return _G[s];
 return _G[s]=s==="sphere"?new THREE.SphereGeometry(.5,20,14):(s==="cyl"||s==="cylinder")?new THREE.CylinderGeometry(.5,.5,1,20):s==="cone"?new THREE.ConeGeometry(.5,1,20):new THREE.BoxGeometry(1,1,1);
}
function stGridTex(){
 if(_GT)return _GT;
 var c=document.createElement("canvas");c.width=c.height=64;var x=c.getContext("2d");
 x.fillStyle="#fff";x.fillRect(0,0,64,64);x.strokeStyle="#8a97a6";x.lineWidth=2;x.strokeRect(0,0,64,64);
 _GT=new THREE.CanvasTexture(c);_GT.wrapS=_GT.wrapT=THREE.RepeatWrapping;return _GT;
}
function stMakeMesh(r){
 var mat=new THREE.MeshLambertMaterial({color:r.c||"#3a86ff"});
 if(r.n&&r.n.grid){var t=stGridTex().clone();t.needsUpdate=true;mat.map=t}
 return new THREE.Mesh(stGeo(r.sh||"box"),mat);
}
function stApply(m,r){
 m.position.set(r.x,r.y,r.z);
 m.rotation.set((r.rx||0)*D2R,(r.ry||0)*D2R,(r.rz||0)*D2R,"YXZ");
 m.scale.set(r.sx,r.sy,r.sz);
 var mt=m.material,tr=r.tr||0;
 mt.color.set(r.c||"#3a86ff");mt.transparent=tr>0;mt.opacity=1-tr;
 if(mt.map)mt.map.repeat.set(r.sx/8,r.sz/8);
}
function stNew(cls,o){
 o=o||{};
 return {cls:"Part",name:o.name||"Part",kids:[],x:o.x||0,y:o.y||0,z:o.z||0,rx:0,ry:0,rz:0,
  sx:o.sx||2,sy:o.sy||2,sz:o.sz||2,c:o.color||"#a3a2a5",sh:o.shape||"box",
  an:o.anchored===true,cc:o.canCollide!==false,tr:o.transparency||0};
}

// ============ GUI DARI MAP (Studio Publish) ============
function rbGui(arr){
 var old=document.getElementById("rbGui"); if(old) old.remove();
 if(!Array.isArray(arr)) return;
 var gs=arr.filter(function(d){return d&&d.type==="gui"});
 if(!gs.length) return;
 var o=document.createElement("div");
 o.id="rbGui";
 o.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:25";
 gs.forEach(function(u){
  var e=document.createElement("div");
  var corner=u.corner||0, stroke=u.stroke||0, sc=u.sc||"#000";
  e.style.cssText="position:absolute;left:"+(u.x||0)+"%;top:"+(u.y||0)+"%;width:"+(u.w||20)+"%;height:"+(u.h||10)+"%;background:"+(u.bg||"#2f6bff")+";color:"+(u.tc||"#fff")+";border-radius:"+corner+"px;box-shadow:"+(stroke>0?("inset 0 0 0 "+stroke+"px "+sc):"none")+";display:flex;align-items:center;justify-content:center;font:bold 14px sans-serif;pointer-events:"+(u.kind==="TextButton"?"auto":"none")+";cursor:"+(u.kind==="TextButton"?"pointer":"default");
  e.textContent=u.kind==="Frame"?"":(u.text||"");
  o.appendChild(e);
 });
 document.body.appendChild(o);
}

// ============ RT ENGINE ============
if(typeof stopGame==="function"){
 var _rtStopOld=stopGame;
 stopGame=function(){rtClean();_rtStopOld()};
}

function startGame(g){
 g=g||{};
 var raw=null;try{if(g.map)raw=typeof g.map==="string"?JSON.parse(g.map):g.map}catch(e){}
 var arr=Array.isArray(raw)?raw:(raw&&Array.isArray(raw.root)?raw.root:null);
 var data=stLegacyTree(arr||(typeof demoMap==="function"?demoMap():[]));
 $("vGame").classList.remove("hide");
 W.on=true;
 if(!W.ren){W.ren=new THREE.WebGLRenderer({canvas:$("gc"),antialias:false});W.ren.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));initInput()}
 W.sc=new THREE.Scene();W.sc.background=new THREE.Color(0x87ceeb);W.sc.fog=new THREE.Fog(0x87ceeb,90,280);
 W.cam=new THREE.PerspectiveCamera(65,1,.1,500);resizeGame();makeLights(W.sc);
 W.ch=buildChar(ME.avatar);if(typeof applyItems==="function")applyItems(W.ch,ME.avatar);W.sc.add(W.ch);
 W.yaw=0;W.pitch=.4;W.t=0;W.jump=false;
 rtBoot(JSON.parse(JSON.stringify(data)));
 resetChar();
 rbGui(arr||[]);
 if(g.id&&g.id!=="__test")startChat(g);else{$("chatBox").innerHTML="";W.chatRef=null;W.chatQ=null}
 W.last=performance.now();W.raf=requestAnimationFrame(rtLoop);
}

function rtBoot(root){
 rtClean();RT.on=true;RT.parts=[];RT.timers=[];RT.upd=[];RT.guis=[];RT.under=null;RT.fly=false;
 if(!Array.isArray(root)) root=stLegacyTree([]);
 var wsNode=root[0]||{cls:"Workspace",kids:[]};
 var guiNode=root[1]||{cls:"StarterGui",kids:[]};
 var ssNode=root[2]||{cls:"ServerScriptService",kids:[]};
 var P={name:(ME&&(ME.nick||ME.name))||"Player",speed:10,jump:12};
 ["x","y","z"].forEach(function(k){Object.defineProperty(P,k,{get:function(){return W.p[k]},set:function(v){W.p[k]=+v}})});
 P.kill=function(){resetChar()};
 P.teleport=function(x,y,z){W.p.x=x;W.p.y=y;W.p.z=z;W.p.vy=0};
 P.launch=function(v){W.p.vy=v;W.p.ground=false};
 P.setSpawn=function(x,y,z){W.spawn={x:x,y:y,z:z}};
 RT.P=P;
 var gid=RT.gid;
 RT.game={player:P,every:function(s,f){RT.timers.push(setInterval(function(){if(RT.on&&gid===RT.gid)rtSafe(f,[])},s*1000))},onUpdate:function(f){RT.upd.push(f)},gui:{find:rtGuiFind}};
 RT.ws={
  find:function(nm){var a=RT.parts.filter(function(r){return r.alive&&r.name===nm});return a.length?rtWrap(a[0]):null},
  findAll:function(nm){return RT.parts.filter(function(r){return r.alive&&r.name===nm}).map(rtWrap)},
  newPart:function(o){
   o=o||{};
   var n=stNew("Part",{name:o.name||"Part",x:o.x||0,y:o.y||0,z:o.z||0,sx:o.sx||o.w||2,sy:o.sy||o.h||2,sz:o.sz||o.d||2,color:o.color||"#a3a2a5",anchored:o.anchored===true,canCollide:o.canCollide!==false,transparency:o.transparency||0,shape:o.shape||"box"});
   return rtWrap(rtAdd(n));
  }
 };
 var sp=null;
 (function w(arr){if(!Array.isArray(arr))return;arr.forEach(function(n){if(!n)return;if(isPart(n)){if(n.cls==="SpawnLocation"){if(!sp)sp=n;return}rtAdd(n)}else if(n.cls==="Model")w(n.kids||[])})})(wsNode.kids||[]);
 if(!sp){W.spawn={x:0,y:4,z:0};W.p={x:0,y:4,z:0,vy:0,ground:false}}
 else W.spawn={x:sp.x,y:sp.y+sp.sy/2+.2,z:sp.z}, W.p={x:sp.x,y:sp.y+sp.sy/2+.2,z:sp.z,vy:0,ground:false};
 rtGui(guiNode);rtHook();rtOut();
 rtScripts(wsNode.kids||[],null);rtScripts(guiNode.kids||[],null);rtScripts(ssNode.kids||[],null);
}
function rtClean(){
 RT.on=false;RT.gid++;RT.timers.forEach(function(t){clearInterval(t)});RT.timers=[];RT.upd=[];RT.parts=[];RT.under=null;
 if(RT.host&&RT.host.parentNode)RT.host.parentNode.removeChild(RT.host);RT.host=null;
 RT.fly=false;RT.up=false;RT.dn=false;if($("stFly"))rtFlyUI();
 var rg=document.getElementById("rbGui"); if(rg) rg.remove();
}

// ---- part runtime
function rtAdd(n){
 var r={n:n,id:0,name:n.name,x:n.x,y:n.y,z:n.z,rx:n.rx||0,ry:n.ry||0,rz:n.rz||0,sx:n.sx||2,sy:n.sy||2,sz:n.sz||2,c:n.c||"#3a86ff",tr:n.tr||0,cc:n.cc!==false,an:n.an!==false,sh:n.sh||"box",grid:n.grid,vy:0,touch:[],click:[],alive:true,dirty:true,inside:false};
 r.lx=r.x;r.ly=r.y;r.lz=r.z;r.h=stHalf(r);
 r.mesh=stMakeMesh(r);r.mesh.userData.rp=r;stApply(r.mesh,r);W.sc.add(r.mesh);
 n.rp=r;RT.parts.push(r);return r;
}
function rtWrap(r){
 if(r.w)return r.w;
 var o={};
 ["x","y","z","rx","ry","rz","sx","sy","sz"].forEach(function(k){Object.defineProperty(o,k,{get:function(){return r[k]},set:function(v){r[k]=+v;r.dirty=true}})});
 Object.defineProperties(o,{
  name:{get:function(){return r.name},set:function(v){r.name=String(v)}},
  alive:{get:function(){return r.alive}},
  color:{get:function(){return r.c},set:function(v){r.c=v;r.dirty=true}},
  transparency:{get:function(){return r.tr},set:function(v){r.tr=+v;r.dirty=true}},
  canCollide:{get:function(){return r.cc},set:function(v){r.cc=!!v}},
  anchored:{get:function(){return r.an},set:function(v){r.an=!!v;r.vy=0}}
 });
 o.onTouch=function(f){r.touch.push(f)};
 o.onClick=function(f){r.click.push(f)};
 o.move=function(a,b,c){r.x+=a||0;r.y+=b||0;r.z+=c||0;r.dirty=true};
 o.rotate=function(a,b,c){r.rx+=a||0;r.ry+=b||0;r.rz+=c||0;r.dirty=true};
 o.destroy=function(){if(!r.alive)return;r.alive=false;r.cc=false;r.mesh.visible=false;if(W.sc)W.sc.remove(r.mesh)};
 return r.w=o;
}
function rtModelW(m){
 if(m.mw)return m.mw;
 return m.mw={name:m.name,
  get parts(){return stParts(m).map(function(p){return rtWrap(p.rp)})},
  move:function(a,b,c){stParts(m).forEach(function(p){var r=p.rp;r.x+=a||0;r.y+=b||0;r.z+=c||0;r.dirty=true})},
  destroy:function(){stParts(m).forEach(function(p){rtWrap(p.rp).destroy()})}};
}

// ---- script engine
function rtWait(s){var g=RT.gid;return new Promise(function(res){setTimeout(function(){if(RT.on&&g===RT.gid)res()},Math.max(0,(s==null?.03:s)*1000))})}
function rtRand(a,b){if(b===undefined){b=a;a=0}return a+Math.random()*(b-a)}
function rtOut(){
 var o=$("stOut");
 if(!o){o=document.createElement("div");o.id="stOut";o.style.cssText="position:absolute;right:8px;top:44px;width:46%;max-height:130px;overflow:hidden;font:11px monospace;color:#fff;text-shadow:0 0 3px #000;pointer-events:none;text-align:right";if($("gameUI"))$("gameUI").appendChild(o)}
 if(o)o.innerHTML="";RT.out=o;
}
function rtLine(t,c){
 if(!RT.out)return;
 var d=document.createElement("div");d.style.color=c||"#fff";d.textContent=t;RT.out.appendChild(d);
 while(RT.out.children.length>6)RT.out.removeChild(RT.out.firstChild);
 setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d)},9000);
}
function rtPrint(){rtLine([].slice.call(arguments).join(" "))}
function rtErr(nm,e){rtLine("⚠ "+nm+": "+(e&&e.message||e),"#ff8a80")}
function rtSafe(f,a){try{var v=f.apply(null,a);if(v&&v.catch)v.catch(function(e){rtErr("script",e)})}catch(e){rtErr("script",e)}}
function rtScripts(arr,par){if(!Array.isArray(arr))return;arr.forEach(function(n){if(!n)return;if(n.cls==="Script")rtRun(n,par);else rtScripts(n.kids||[],n)})}
function rtRun(n,par){
 var part,gui;
 if(par){if(par.rp)part=rtWrap(par.rp);else if(par.cls==="Model")part=rtModelW(par);else if(par.ge)gui=rtGuiW(par)}
 var f;
 try{f=new RT_AF("part","gui","game","workspace","wait","print","random","script",n.src||"")}catch(e){return rtErr(n.name,e)}
 try{f(part,gui,RT.game,RT.ws,rtWait,rtPrint,rtRand,{name:n.name}).catch(function(e){rtErr(n.name,e)})}catch(e){rtErr(n.name,e)}
}

// ---- GUI dari StarterGui (Studio)
function rtGui(sgNode){
 var host=document.createElement("div");host.style.cssText="position:absolute;inset:0;pointer-events:none;overflow:hidden";
 if($("gameUI")) $("gameUI").insertBefore(host,$("gameUI").firstChild); else document.body.appendChild(host);
 RT.host=host;
 function mk(n,par){
  if(!n)return;
  var el=document.createElement("div"),sp=document.createElement("span"),s=el.style;
  el.appendChild(sp);
  if(n.cls==="ScreenGui")s.cssText="position:absolute;inset:0;pointer-events:none";
  else{
   s.cssText="position:absolute;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font:bold 14px Arial;border-radius:8px;pointer-events:"+(n.cls==="TextButton"?"auto;cursor:pointer":"none");
   s.left=(n.gx||0)+"%";s.top=(n.gy||0)+"%";s.width=(n.gw||20)+"%";s.height=(n.gh||10)+"%";
   s.background=stRgba(n.c,1-(n.tr||0));s.color=n.tc||"#fff";sp.textContent=n.tx||"";
  }
  if(n.vis===false)s.display="none";
  par.appendChild(el);n.ge={el:el,sp:sp};RT.guis.push(n);
  (n.kids||[]).forEach(function(k){if(k.cls!=="Script")mk(k,el)});
 }
 (sgNode&&sgNode.kids||[]).forEach(function(sc){if(sc.cls==="ScreenGui")mk(sc,host)});
}
function rtGuiW(n){
 if(!n.ge)return;if(n.gw2)return n.gw2;
 var el=n.ge.el,sp=n.ge.sp,o={};
 function pc(k,u){Object.defineProperty(o,k,{set:function(v){el.style[u]=v+"%"}})}
 Object.defineProperties(o,{name:{get:function(){return n.name}},text:{get:function(){return sp.textContent},set:function(v){sp.textContent=v}},visible:{get:function(){return el.style.display!=="none"},set:function(v){el.style.display=v?(n.cls==="ScreenGui"?"block":"flex"):"none"}},color:{set:function(v){el.style.background=v}},textColor:{set:function(v){el.style.color=v}}});
 pc("x","left");pc("y","top");pc("w","width");pc("h","height");
 o.onClick=function(f){el.style.pointerEvents="auto";el.style.cursor="pointer";el.addEventListener("click",function(){rtSafe(f,[])})};
 return n.gw2=o;
}
function rtGuiFind(nm){for(var i=0;i<RT.guis.length;i++)if(RT.guis[i].name===nm)return rtGuiW(RT.guis[i]);return null}

// ---- tombol fly / klik part
function rtFlyUI(){if($("stFly"))$("stFly").style.background=RT.fly?"#2f6bff":"rgba(255,255,255,.55)";if($("stDn"))$("stDn").style.display=RT.fly?"block":"none"}
function rtHook(){
 if(RT.hooked)return;RT.hooked=true;
 var gc=$("gc"),dn=null;
 if(!gc)return;
 gc.addEventListener("pointerdown",function(e){dn={x:e.clientX,y:e.clientY,t:Date.now()}});
 gc.addEventListener("pointerup",function(e){
  if(!dn||!RT.on)return;
  if(Math.abs(e.clientX-dn.x)+Math.abs(e.clientY-dn.y)<12&&Date.now()-dn.t<500)rtClick(e.clientX,e.clientY);
  dn=null;
 });
 function mkb(id,txt,css){
  var b=document.createElement("button");b.id=id;b.textContent=txt;
  b.style.cssText="position:absolute;border-radius:50%;font-size:22px;padding:0;color:#111;border:2px solid #fff;background:rgba(255,255,255,.55);"+css;
  if($("gameUI"))$("gameUI").appendChild(b);return b;
 }
 var f=mkb("stFly","✈","right:22px;bottom:134px;width:52px;height:52px");
 var d=mkb("stDn","⤓","right:108px;bottom:56px;width:52px;height:52px;display:none");
 f.onclick=function(){RT.fly=!RT.fly;rtFlyUI()};
 d.addEventListener("pointerdown",function(e){RT.dn=true;e.preventDefault()});
 d.addEventListener("pointerup",function(){RT.dn=false});d.addEventListener("pointercancel",function(){RT.dn=false});
 var j=$("bJ");
 if(j){
  j.addEventListener("pointerdown",function(){RT.up=true});
  j.addEventListener("pointerup",function(){RT.up=false});j.addEventListener("pointercancel",function(){RT.up=false});
 }
}
function rtClick(cx,cy){
 var rc=new THREE.Raycaster();
 rc.setFromCamera(new THREE.Vector2(cx/innerWidth*2-1,-(cy/innerHeight)*2+1),W.cam);
 var ms=RT.parts.filter(function(r){return r.alive&&r.click.length}).map(function(r){return r.mesh});
 var h=rc.intersectObjects(ms,false)[0];
 if(h){h.object.userData.rp.click.slice().forEach(function(f){rtSafe(f,[RT.P])})}
}

// ---- fisika
function rtHit(x,y,z){
 for(var i=0;i<RT.parts.length;i++){
  var r=RT.parts[i];if(!r.cc||!r.alive)continue;var h=r.h;
  if(x+PW>r.x-h.x&&x-PW<r.x+h.x&&y+PH>r.y-h.y&&y<r.y+h.y&&z+PW>r.z-h.z&&z-PW<r.z+h.z)return r;
 }
 return null;
}
function rtPhys(dt){
 RT.parts.forEach(function(r){
  if(r.an||!r.alive)return;
  r.vy-=30*dt;
  var ny=r.y+r.vy*dt,h=r.h,hit=null,oy=r.y;
  if(r.cc)for(var j=0;j<RT.parts.length;j++){
   var o=RT.parts[j];if(o===r||!o.cc||!o.alive)continue;var g=o.h;
   if(r.x+h.x>o.x-g.x&&r.x-h.x<o.x+g.x&&ny+h.y>o.y-g.y&&ny-h.y<o.y+g.y&&r.z+h.z>o.z-g.z&&r.z-h.z<o.z+g.z){hit=o;break}
  }
  if(hit){if(r.vy<0)r.y=hit.y+hit.h.y+h.y;r.vy=0}else r.y=ny;
  if(r.y!==oy)r.dirty=true;
  if(r.y<-80)rtWrap(r).destroy();
 });
}
function rtStep(dt){
 var p=W.p,K=W.keys,P=RT.P,o=RT.under;
 if(o&&o.alive&&p.ground){p.x+=o.x-o.lx;p.y+=o.y-o.ly;p.z+=o.z-o.lz}
 var ix=W.jx+((K.d||K.arrowright)?1:0)-((K.a||K.arrowleft)?1:0),iy=W.jy+((K.s||K.arrowdown)?1:0)-((K.w||K.arrowup)?1:0);
 var len=Math.sqrt(ix*ix+iy*iy);if(len>1){ix/=len;iy/=len;len=1}
 var sy=Math.sin(W.yaw),cy=Math.cos(W.yaw),mx=sy*iy+cy*ix,mz=cy*iy-sy*ix,sp=P.speed*(RT.fly?1.6:1);
 var nx=p.x+mx*sp*dt,nz=p.z+mz*sp*dt;
 if(RT.fly){
  p.x=nx;p.z=nz;
  p.y+=(((RT.up||W.jump||K[" "])?1:0)-((RT.dn||K.shift)?1:0))*sp*.9*dt;
  p.vy=0;p.ground=false;
 }else{
  if(!rtHit(nx,p.y,p.z))p.x=nx;
  if(!rtHit(p.x,p.y,nz))p.z=nz;
  if((W.jump||K[" "])&&p.ground){p.vy=P.jump;p.ground=false}
  p.vy-=30*dt;
  var ny=p.y+p.vy*dt,s=rtHit(p.x,ny,p.z);
  if(s){if(p.vy<0){p.y=s.y+s.h.y;p.ground=true;RT.under=s}else p.y=s.y-s.h.y-PH-.001;p.vy=0}
  else{p.y=ny;p.ground=false;RT.under=null}
 }
 W.jump=false;
 if(p.y<-60)resetChar();
 var c=W.ch,ud=c?c.userData:null;
 if(c){
  c.position.set(p.x,p.y,p.z);
  // -- squash & stretch
  var wasG=W.wg;W.wg=p.ground;
  if(p.ground&&!wasG&&(W.vyL||0)<-6)W.sq=Math.min(.5,-W.vyL/30);
  if(!p.ground&&wasG&&p.vy>1)W.sq=-.3;
  W.vyL=p.vy;
  W.sq=W.sq||0;W.sv=W.sv||0;
  W.sv+=(-W.sq*180-W.sv*9)*dt;W.sq+=W.sv*dt;
  if(Math.abs(W.sq)<.002&&Math.abs(W.sv)<.02){W.sq=0;W.sv=0}
  var air=(!p.ground&&!RT.fly)?Math.min(.18,Math.abs(p.vy)/90):0;
  c.scale.set(1+W.sq*.9-air*.5,1-W.sq+air,1+W.sq*.9-air*.5);
  // -- animasi jalan
  if(len>.05){var tg=Math.atan2(mx,mz),df=((tg-c.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;c.rotation.y+=df*Math.min(1,dt*12)}
  var sw=(len>.05&&p.ground)?Math.sin(W.t*12)*.9:0,k=Math.min(1,dt*15);
  if(ud){
   if(ud.lL)ud.lL.rotation.x+=(sw-ud.lL.rotation.x)*k;
   if(ud.lR)ud.lR.rotation.x+=(-sw-ud.lR.rotation.x)*k;
   if(ud.aL)ud.aL.rotation.x+=(-sw-ud.aL.rotation.x)*k;
   if(ud.aR)ud.aR.rotation.x+=(sw-ud.aR.rotation.x)*k;
  }
 }
 var d=9,cp=Math.cos(W.pitch);
 W.cam.position.set(p.x+Math.sin(W.yaw)*cp*d,p.y+2+Math.sin(W.pitch)*d,p.z+Math.cos(W.yaw)*cp*d);
 W.cam.lookAt(p.x,p.y+2,p.z);
}
function rtTouch(){
 var p=W.p,e=.2;
 RT.parts.forEach(function(r){
  if(!r.alive||!r.touch.length)return;var h=r.h;
  var ov=p.x+PW+e>r.x-h.x&&p.x-PW-e<r.x+h.x&&p.y+PH+e>r.y-h.y&&p.y-e<r.y+h.y&&p.z+PW+e>r.z-h.z&&p.z-PW-e<r.z+h.z;
  if(ov&&!r.inside)r.touch.slice().forEach(function(f){rtSafe(f,[RT.P])});
  r.inside=ov;
 });
}
function rtApply(){
 RT.parts.forEach(function(r){
  if(r.alive&&r.dirty){r.h=stHalf(r);stApply(r.mesh,r);r.dirty=false}
  r.lx=r.x;r.ly=r.y;r.lz=r.z;
 });
}
function rtLoop(now){
 if(!W.on||!RT.on)return;
 W.raf=requestAnimationFrame(rtLoop);
 var dt=Math.min((now-W.last)/1000,.05);W.last=now;W.t+=dt;
 RT.upd.forEach(function(f){rtSafe(f,[dt])});
 rtPhys(dt);rtStep(dt);rtTouch();rtApply();
 W.ren.render(W.sc,W.cam);
}
