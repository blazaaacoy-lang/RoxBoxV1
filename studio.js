// ===== studio.js RoxBox: Studio Lite (editor) =====
var D2R=Math.PI/180;
var ST={sc:null,cam:null,ren:null,rc:null,root:null,sel:[],sp:[],tool:'move',multi:false,clip:[],snapR:5,snapM:1,meshes:{},uid:1,tab:'exp',open:{},gz:null,gzKey:'',drag:null,pts:{},tap:null,pinch:null,orb:{yaw:.7,pitch:.5,dist:38,tx:0,ty:2,tz:0},name:'Game Baruku',built:false,run:false,dirty:true,hist:[],hi:-1,sw:0,sh:0,maps:{},edge:null,em:null};
var ST_ICON={Workspace:'🌍',StarterGui:'🖼️',ServerScriptService:'⚙️',Part:'⬜',Ball:'⚪',Cylinder:'🛢️',SpawnLocation:'🏁',Model:'📦',Script:'📜',ScreenGui:'🖥️',Frame:'▭',TextLabel:'🅰️',TextButton:'🔘'};
var ST_L=['Part','Ball','Cylinder','SpawnLocation','Model','Script'];
var ST_CAN={Workspace:ST_L,Model:ST_L,Part:['Script'],Ball:['Script'],Cylinder:['Script'],SpawnLocation:['Script'],StarterGui:['ScreenGui'],ScreenGui:['Frame','TextLabel','TextButton','Script'],Frame:['Frame','TextLabel','TextButton','Script'],TextLabel:['Script'],TextButton:['Script'],ServerScriptService:['Script']};
var ST_NUM={x:1,y:1,z:1,rx:1,ry:1,rz:1,sx:1,sy:1,sz:1,tr:1,gx:1,gy:1,gw:1,gh:1,skala:1};

function isPart(n){return n.cls==='Part'||n.cls==='Ball'||n.cls==='Cylinder'||n.cls==='SpawnLocation'}
function isGui(n){return n.cls==='Frame'||n.cls==='TextLabel'||n.cls==='TextButton'}
function r2(v){return Math.round(v*100)/100}
function stRgba(h,a){var n=parseInt((h||'#000000').slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')'}

// -- data: node, pohon, reset
function stNew(cls,o){
  var n={id:ST.uid++,cls:cls,name:cls,kids:[]},d={},k;
  if(isPart({cls:cls})){
    d={x:0,y:3,z:0,rx:0,ry:0,rz:0,sx:4,sy:1,sz:2,c:'#a3a2a5',tr:0,an:false,cc:true,sh:'box'};
    if(cls==='Ball'){d.sh='sphere';d.sx=d.sy=d.sz=3;d.c='#2f6bff'}
    if(cls==='Cylinder'){d.sh='cyl';d.sx=2;d.sy=4;d.sz=2;d.c='#43a047'}
    if(cls==='SpawnLocation'){d.sx=6;d.sy=1;d.sz=6;d.y=.5;d.c='#2e7d32';d.an=true}
  }else if(cls==='Script')d={src:'// tulis script di sini\n'};
  else if(cls==='ScreenGui')d={vis:true};
  else if(isGui({cls:cls}))d={gx:35,gy:40,gw:30,gh:12,c:cls==='Frame'?'#000000':'#2f6bff',tr:cls==='Frame'?.4:0,tc:'#ffffff',tx:cls==='Frame'?'':cls,vis:true};
  for(k in d)n[k]=d[k];
  for(k in (o||{}))n[k]=o[k];
  return n;
}
function stBaseTree(){
  var ws=stNew('Workspace'),sg=stNew('StarterGui'),ss=stNew('ServerScriptService');
  ws.kids.push(stNew('Part',{name:'Baseplate',x:0,y:-.5,z:0,sx:300,sy:1,sz:300,c:'#8fa3b8',an:true,grid:true}),stNew('SpawnLocation',{name:'SpawnLocation'}));
  return [ws,sg,ss];
}
function stLegacyTree(a){
  var r=stBaseTree(),ws=r[0],sp=ws.kids[1];
  (a||[]).forEach(function(p){
    if(p.t==='spawn'){sp.x=p.x||0;sp.y=p.y||0;sp.z=p.z||0;return}
    ws.kids.push(stNew(p.t==='sphere'?'Ball':'Part',{x:p.x||0,y:p.y||0,z:p.z||0,sx:p.sx||4,sy:p.sy||1,sz:p.sz||4,c:p.c||'#8899aa',an:true}));
  });
  return r;
}
function stReset(){ST.uid=1;ST.root=stBaseTree();ST.sel=[];ST.open={};ST.open[ST.root[0].id]=true}
function stGetMap(){if(!ST.root)stReset();return {v:2,name:ST.name,root:ST.root}}

function stWalk(fn){ST.root.forEach(function(r){(function w(p){p.kids.forEach(function(n){fn(n,p,r);w(n)})})(r)})}
function stNode(id){var f=null;ST.root.forEach(function(r){if(r.id==id)f=r});stWalk(function(n){if(n.id==id)f=n});return f}
function stParent(n){var f=null;stWalk(function(x,p){if(x===n)f=p});return f}
function stIsSvc(n){return ST.root.indexOf(n)>-1}
function stParts(n,a){a=a||[];if(isPart(n))a.push(n);else if(n.cls==='Model')n.kids.forEach(function(k){stParts(k,a)});return a}
function stSelParts(){var a=[];ST.sel.forEach(function(id){var n=stNode(id);if(n&&!stIsSvc(n))stParts(n,a)});return a.filter(function(p,i){return a.indexOf(p)===i})}
var _M=null,_E=null;
function stHalf(r){
  if(!_M){_M=new THREE.Matrix4();_E=new THREE.Euler()}
  _E.set((r.rx||0)*D2R,(r.ry||0)*D2R,(r.rz||0)*D2R,'YXZ');_M.makeRotationFromEuler(_E);
  var e=_M.elements,a=Math.abs;
  return {x:(a(e[0])*r.sx+a(e[4])*r.sy+a(e[8])*r.sz)/2,y:(a(e[1])*r.sx+a(e[5])*r.sy+a(e[9])*r.sz)/2,z:(a(e[2])*r.sx+a(e[6])*r.sy+a(e[10])*r.sz)/2};
}
function stCenter(ps){
  if(!ps.length)return {x:0,y:0,z:0};
  var b={x0:1e9,x1:-1e9,y0:1e9,y1:-1e9,z0:1e9,z1:-1e9};
  ps.forEach(function(p){var h=stHalf(p);b.x0=Math.min(b.x0,p.x-h.x);b.x1=Math.max(b.x1,p.x+h.x);b.y0=Math.min(b.y0,p.y-h.y);b.y1=Math.max(b.y1,p.y+h.y);b.z0=Math.min(b.z0,p.z-h.z);b.z1=Math.max(b.z1,p.z+h.z)});
  return {x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2,z:(b.z0+b.z1)/2};
}
function stShift(n,dx,dy,dz){if(isPart(n)){n.x+=dx;n.y+=dy;n.z+=dz}n.kids.forEach(function(k){stShift(k,dx,dy,dz)})}
function stReId(n){n.id=ST.uid++;n.kids.forEach(stReId);return n}

// -- mesh (dipakai editor & play)
var ST_G=null,ST_GT=null;
function stGeo(s){if(!ST_G)ST_G={box:new THREE.BoxGeometry(1,1,1),sphere:new THREE.SphereGeometry(.5,20,14),cyl:new THREE.CylinderGeometry(.5,.5,1,20)};return ST_G[s]||ST_G.box}
function stGridTex(){
  if(ST_GT)return ST_GT;
  var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,64,64);x.strokeStyle='#8a97a6';x.lineWidth=2;x.strokeRect(0,0,64,64);
  ST_GT=new THREE.CanvasTexture(c);ST_GT.wrapS=ST_GT.wrapT=THREE.RepeatWrapping;return ST_GT;
}
function stMakeMesh(n){
  var mat=new THREE.MeshLambertMaterial({color:n.c});
  if(n.grid){var t=stGridTex().clone();t.needsUpdate=true;mat.map=t}
  var m=new THREE.Mesh(stGeo(n.sh),mat);m.userData.id=n.id;m.userData.sh=n.sh||'box';return m;
}
function stApply(m,n){
  if(m.userData.sh!==(n.sh||'box')){m.userData.sh=n.sh||'box';m.geometry=stGeo(n.sh)}
  m.position.set(n.x,n.y,n.z);m.rotation.set((n.rx||0)*D2R,(n.ry||0)*D2R,(n.rz||0)*D2R,'YXZ');m.scale.set(n.sx,n.sy,n.sz);
  var mt=m.material,tr=n.tr||0;mt.color.set(n.c);mt.transparent=tr>0;mt.opacity=1-tr;
  if(mt.map)mt.map.repeat.set(n.sx/8,n.sz/8);
  m.visible=n.vis!==false;
}

// -- sinkron scene editor
function stSync(){
  ST.sp=stSelParts();
  var seen={},hl={};ST.sp.forEach(function(p){hl[p.id]=1});
  stWalk(function(n,p,r){
    if(r.cls!=='Workspace'||!isPart(n))return;
    seen[n.id]=1;var m=ST.meshes[n.id];
    if(!m){m=stMakeMesh(n);ST.meshes[n.id]=m;ST.sc.add(m)}
    stApply(m,n);
    var e=m.getObjectByName('sel');
    if(hl[n.id]&&!e){e=new THREE.LineSegments(ST.edge,ST.em);e.name='sel';e.scale.setScalar(1.004);m.add(e)}
    else if(!hl[n.id]&&e)m.remove(e);
  });
  for(var k in ST.meshes)if(!seen[k]){ST.sc.remove(ST.meshes[k]);ST.meshes[k].material.dispose();delete ST.meshes[k]}
  stGizmo();
}
function stGizmo(){
  var ps=ST.sp,key=ST.tool+'|'+ps.map(function(p){return p.id}).join(',');
  if(key===ST.gzKey)return;ST.gzKey=key;
  if(ST.gz){ST.sc.remove(ST.gz);ST.gz.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});ST.gz=null}
  if(!ps.length||ST.tool==='select'||(ST.tool==='scale'&&ps.length>1))return;
  var g=new THREE.Group(),cols={x:0xff3b30,y:0x34c759,z:0x0a84ff};
  ['x','y','z'].forEach(function(a){
    var ag=new THREE.Group();
    if(a==='x')ag.rotation.z=-Math.PI/2;
    if(a==='z')ag.rotation.x=Math.PI/2;
    function add(geo,y,sg,vis){
      var m=new THREE.Mesh(geo,vis?new THREE.MeshBasicMaterial({color:cols[a],depthTest:false}):new THREE.MeshBasicMaterial({visible:false}));
      m.position.y=y;m.renderOrder=999;m.userData={kind:ST.tool,axis:a,sign:sg};ag.add(m);return m;
    }
    if(ST.tool==='move'){add(new THREE.CylinderGeometry(.035,.035,1,8),.5,1,1);add(new THREE.ConeGeometry(.13,.32,12),1.15,1,1);add(new THREE.CylinderGeometry(.28,.28,1.5,8),.8,1,0)}
    else if(ST.tool==='scale'){[1,-1].forEach(function(s){add(new THREE.CylinderGeometry(.03,.03,.8,6),s*.4,s,1);add(new THREE.BoxGeometry(.2,.2,.2),s*.95,s,1);add(new THREE.SphereGeometry(.3,8,6),s*.95,s,0)})}
    else{var t=add(new THREE.TorusGeometry(1.1,.03,6,40),0,1,1);t.rotation.x=Math.PI/2;var th=add(new THREE.TorusGeometry(1.1,.14,6,24),0,1,0);th.rotation.x=Math.PI/2}
    g.add(ag);
  });
  ST.gz=g;ST.sc.add(g);
}
function stGizPos(){
  if(!ST.gz||!ST.sp.length)return;
  var c=stCenter(ST.sp),p=ST.sp[0];
  ST.gz.position.set(c.x,c.y,c.z);
  if(ST.tool==='scale')ST.gz.quaternion.setFromEuler(new THREE.Euler(p.rx*D2R,p.ry*D2R,p.rz*D2R,'YXZ'));else ST.gz.quaternion.set(0,0,0,1);
  ST.gz.scale.setScalar(ST.cam.position.distanceTo(ST.gz.position)*.12);
}

// -- loop editor
function stLoop(){
  if(!ST.run)return;
  requestAnimationFrame(stLoop);
  if(typeof W!=='undefined'&&W.on)return;
  var v=$('stView'),w=v.clientWidth,h=v.clientHeight;
  if(w&&h&&(w!==ST.sw||h!==ST.sh)){ST.sw=w;ST.sh=h;ST.ren.setSize(w,h,false);ST.cam.aspect=w/h;ST.cam.updateProjectionMatrix()}
  if(ST.dirty){ST.dirty=false;stSync()}
  var o=ST.orb,cp=Math.cos(o.pitch);
  ST.cam.position.set(o.tx+Math.sin(o.yaw)*cp*o.dist,o.ty+Math.sin(o.pitch)*o.dist,o.tz+Math.cos(o.yaw)*cp*o.dist);
  ST.cam.lookAt(o.tx,o.ty,o.tz);
  stGizPos();
  ST.ren.render(ST.sc,ST.cam);
}

// -- input: orbit, pinch, gizmo drag, tap pilih
function stPt(e){var r=$('stc').getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,w:r.width,h:r.height}}
function stRay(p){ST.rc.setFromCamera(new THREE.Vector2(p.x/p.w*2-1,-(p.y/p.h)*2+1),ST.cam)}
function stAxisT(p,pt,av){
  stRay(p);var r=ST.rc.ray,w=r.origin.clone().sub(pt),b=r.direction.dot(av),d=r.direction.dot(w),e=av.dot(w),den=1-b*b;
  return den<1e-4?0:(e-b*d)/den;
}
function stHitGizmo(p){
  if(!ST.gz)return null;
  ST.gz.updateMatrixWorld(true);stRay(p);
  var h=ST.rc.intersectObjects(ST.gz.children,true);
  return h.length?h[0].object.userData:null;
}
function stDragStart(h,p){
  var ps=ST.sp;if(!ps.length)return null;
  var d={k:h.kind,a:h.axis,s:h.sign,px:p.x,c:ST.gz.position.clone(),st:ps.map(function(n){return {n:n,x:n.x,y:n.y,z:n.z,rx:n.rx,ry:n.ry,rz:n.rz,sx:n.sx,sy:n.sy,sz:n.sz}})};
  var av=new THREE.Vector3(h.axis==='x'?1:0,h.axis==='y'?1:0,h.axis==='z'?1:0);
  if(h.kind==='scale')av.applyQuaternion(ST.gz.quaternion);
  d.av=av;d.t0=stAxisT(p,d.c,av);return d;
}
function stDragMove(p){
  var d=ST.drag,sn;
  if(d.k==='move'){
    var t=stAxisT(p,d.c,d.av)-d.t0;sn=ST.snapM;if(sn>0)t=Math.round(t/sn)*sn;
    d.st.forEach(function(s){s.n.x=r2(s.x+d.av.x*t);s.n.y=r2(s.y+d.av.y*t);s.n.z=r2(s.z+d.av.z*t)});
  }else if(d.k==='scale'){
    var s=d.st[0],n=s.n,key='s'+d.a,dt=(stAxisT(p,d.c,d.av)-d.t0)*d.s;sn=ST.snapM;
    var ns=s[key]+dt;if(sn>0)ns=Math.round(ns/sn)*sn;ns=Math.max(.2,ns);
    var sh=d.s*(ns-s[key])/2;n[key]=r2(ns);n.x=r2(s.x+d.av.x*sh);n.y=r2(s.y+d.av.y*sh);n.z=r2(s.z+d.av.z*sh);
  }else{
    var ang=(p.x-d.px)*.6;sn=ST.snapR;if(sn>0)ang=Math.round(ang/sn)*sn;
    var q=new THREE.Quaternion().setFromAxisAngle(d.av,ang*D2R);
    d.st.forEach(function(s){
      var v=new THREE.Vector3(s.x-d.c.x,s.y-d.c.y,s.z-d.c.z).applyQuaternion(q);
      s.n.x=r2(d.c.x+v.x);s.n.y=r2(d.c.y+v.y);s.n.z=r2(d.c.z+v.z);
      var q0=new THREE.Quaternion().setFromEuler(new THREE.Euler(s.rx*D2R,s.ry*D2R,s.rz*D2R,'YXZ'));
      var e=new THREE.Euler().setFromQuaternion(q.clone().multiply(q0),'YXZ');
      s.n.rx=r2(e.x/D2R);s.n.ry=r2(e.y/D2R);s.n.rz=r2(e.z/D2R);
    });
  }
  ST.dirty=true;
}
function stPick(p){
  stRay(p);
  var ms=Object.keys(ST.meshes).map(function(k){return ST.meshes[k]});
  var h=ST.rc.intersectObjects(ms,false)[0];
  if(h){
    var n=stNode(h.object.userData.id);if(!n)return;
    var q=stParent(n);while(q&&q.cls==='Model'){n=q;q=stParent(n)}
    var i=ST.sel.indexOf(n.id);
    if(ST.multi){if(i>-1)ST.sel.splice(i,1);else ST.sel.push(n.id)}else ST.sel=[n.id];
  }else if(!ST.multi)ST.sel=[];
  stUI();
}
function stPinchInit(){var k=Object.keys(ST.pts),a=ST.pts[k[0]],b=ST.pts[k[1]];return {d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
function stPinch(){
  if(Object.keys(ST.pts).length<2)return;
  var n=stPinchInit(),o=ST.orb,pi=ST.pinch||n;
  o.dist=Math.max(3,Math.min(500,o.dist*pi.d/Math.max(n.d,1)));
  var k=o.dist*.0018,dx=n.x-pi.x,dy=n.y-pi.y;
  o.tx-=Math.cos(o.yaw)*dx*k;o.tz+=Math.sin(o.yaw)*dx*k;o.ty+=dy*k;ST.pinch=n;
}
function stBind(){
  var cv=$('stc');
  cv.addEventListener('pointerdown',function(e){
    cv.setPointerCapture(e.pointerId);var p=stPt(e);ST.pts[e.pointerId]=p;
    if(Object.keys(ST.pts).length===1){
      var h=stHitGizmo(p),d=h?stDragStart(h,p):null;
      if(d){ST.drag=d;ST.tap=null}else ST.tap={x:p.x,y:p.y,moved:false};
    }else{
      if(ST.drag){ST.drag=null;stCommit();stUI()}
      ST.tap=null;ST.pinch=stPinchInit();
    }
  });
  cv.addEventListener('pointermove',function(e){
    var o=ST.pts[e.pointerId];if(!o)return;
    var p=stPt(e),dx=p.x-o.x,dy=p.y-o.y;ST.pts[e.pointerId]=p;
    if(ST.drag){stDragMove(p);return}
    if(Object.keys(ST.pts).length===1){
      if(ST.tap&&Math.abs(p.x-ST.tap.x)+Math.abs(p.y-ST.tap.y)>8)ST.tap.moved=true;
      if(!ST.tap||ST.tap.moved){ST.orb.yaw-=dx*.008;ST.orb.pitch=Math.max(.02,Math.min(1.5,ST.orb.pitch+dy*.008))}
    }else stPinch();
  });
  function up(e){
    var had=ST.pts[e.pointerId];delete ST.pts[e.pointerId];if(!had)return;
    var n=Object.keys(ST.pts).length;
    if(ST.drag&&n===0){ST.drag=null;stCommit();stUI()}
    else if(ST.tap&&!ST.tap.moved&&n===0)stPick(had);
    ST.tap=null;if(n<2)ST.pinch=null;
  }
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',function(e){e.preventDefault();ST.orb.dist=Math.max(3,Math.min(500,ST.orb.dist*(1+Math.sign(e.deltaY)*.12)))},{passive:false});
  window.addEventListener('keydown',function(e){
    if($('vStudio').classList.contains('hide')||W.on||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
    if(e.key==='Delete'||e.key==='Backspace')stDel();
    if(e.ctrlKey&&e.key==='z'){e.preventDefault();stUndo()}
    if(e.ctrlKey&&e.key==='y'){e.preventDefault();stRedo()}
    if(e.ctrlKey&&e.key==='c')stCopy();
    if(e.ctrlKey&&e.key==='v')stPaste();
    if(e.ctrlKey&&e.key==='d'){e.preventDefault();stDup()}
  });
}

// -- undo/redo
function stCommit(init){
  var s=JSON.stringify(ST.root);
  if(s!==ST.hist[ST.hi]){ST.hist=ST.hist.slice(0,ST.hi+1);ST.hist.push(s);ST.hi++;if(ST.hist.length>40){ST.hist.shift();ST.hi--}}
  ST.dirty=true;
}
function stUndo(){if(ST.hi<=0)return;ST.hi--;stRestore()}
function stRedo(){if(ST.hi>=ST.hist.length-1)return;ST.hi++;stRestore()}
function stRestore(){ST.root=JSON.parse(ST.hist[ST.hi]);ST.sel=ST.sel.filter(function(id){return stNode(id)});ST.gzKey='x';stUI()}

// -- UI: explorer, properties, toolbox
function stUI(){
  stExp();stProps();
  ['select','move','scale','rotate'].forEach(function(t){$('stT_'+t).classList.toggle('on',ST.tool===t)});
  $('stMulti').classList.toggle('on',ST.multi);$('stNm').textContent=ST.name;ST.dirty=true;
}
function stTool(t){ST.tool=t;stUI()}
function stMulti(){ST.multi=!ST.multi;stUI()}
function stDock(t){
  ST.tab=t;
  [['exp','Exp'],['prop','Prop'],['tbx','Tbx']].forEach(function(k){$('st'+k[1]+'Box').style.display=k[0]===t?'':'none';$('stTab_'+k[0]).classList.toggle('on',k[0]===t)});
}
function stExp(){
  var h='';
  function rec(n,d){
    var has=n.kids.length>0,op=ST.open[n.id],sel=ST.sel.indexOf(n.id)>-1;
    h+='<div class="stRow'+(sel?' sel':'')+'" style="padding-left:'+(6+d*16)+'px" onclick="stSelect('+n.id+')"><span class="stArr" onclick="stTog('+n.id+',event)">'+(has?(op?'▾':'▸'):'')+'</span>'+ST_ICON[n.cls]+' <span class="stNm">'+esc(n.name)+'</span>'+(ST_CAN[n.cls]?'<b class="stPlus" onclick="stPlus('+n.id+',event)">+</b>':'')+'</div>';
    if(has&&op)n.kids.forEach(function(k){rec(k,d+1)});
  }
  ST.root.forEach(function(r){rec(r,0)});
  $('stExpBox').innerHTML=h;
}
function stTog(id,ev){ev.stopPropagation();ST.open[id]=!ST.open[id];stExp()}
function stSelect(id){
  var i=ST.sel.indexOf(id);
  if(ST.multi){if(i>-1)ST.sel.splice(i,1);else ST.sel.push(id)}else ST.sel=[id];
  stUI();
}
function stProps(){
  var ns=ST.sel.map(stNode).filter(Boolean),n=ns[0],el=$('stPropBox');
  if(!n){el.innerHTML='<div class="stHint">Pilih sesuatu di Explorer atau tap part di layar.</div>';return}
  var h='<div class="stPH">'+ST_ICON[n.cls]+' '+esc(n.name)+' <small>'+n.cls+(ns.length>1?' +'+(ns.length-1):'')+'</small></div>';
  function R(l,c){h+='<div class="stP"><label>'+l+'</label><div>'+c+'</div></div>'}
  function N(k,v,s){return '<input class="stN" type="number" step="'+(s||.1)+'" value="'+r2(v||0)+'" onchange="stSetP(\''+k+'\',this.value)">'}
  function T(k,v){return '<input class="stN" value="'+esc(v||'')+'" onchange="stSetP(\''+k+'\',this.value)">'}
  function C(k,v){return '<input class="stN" type="checkbox"'+(v?' checked':'')+' onchange="stSetP(\''+k+'\',this.checked)">'}
  function K(k,v){return '<input class="stC" type="color" value="'+(v||'#ffffff')+'" onchange="stSetP(\''+k+'\',this.value)">'}
  function V(a,v,s){return '<div class="stV">'+N(a[0],v[0],s)+N(a[1],v[1],s)+(a[2]?N(a[2],v[2],s):'')+'</div>'}
  if(!stIsSvc(n))R('Name',T('name',n.name));
  if(isPart(n)){
    R('Anchored',C('an',n.an));R('CanCollide',C('cc',n.cc));
    R('Position',V(['x','y','z'],[n.x,n.y,n.z]));R('Rotation',V(['rx','ry','rz'],[n.rx,n.ry,n.rz],5));R('Size',V(['sx','sy','sz'],[n.sx,n.sy,n.sz]));
    R('Color',K('c',n.c));R('Transparency',N('tr',n.tr));
    R('Shape','<select class="stN" onchange="stSetP(\'sh\',this.value)">'+['box','sphere','cyl'].map(function(s){return '<option'+(n.sh===s?' selected':'')+'>'+s+'</option>'}).join('')+'</select>');
    R('Script','<button class="stBtn" onclick="stPlus('+n.id+')">+ Script</button>');
  }else if(n.cls==='Model'){
    var ps=stParts(n),c=stCenter(ps),f=ps[0]||{};
    R('Anchored',C('an',f.an));R('CanCollide',C('cc',f.cc));R('Position',V(['x','y','z'],[c.x,c.y,c.z]));R('Skala ×',N('skala',1));R('Color',K('c',f.c));R('Transparency',N('tr',f.tr));
    R('Script','<button class="stBtn" onclick="stPlus('+n.id+')">+ Script</button>');
  }else if(n.cls==='Script'){
    R('Script','<button class="stBtn" onclick="stEditScript('+n.id+')">✏️ Edit Script</button>');
  }else if(n.cls==='ScreenGui'){
    R('Visible',C('vis',n.vis));
  }else if(isGui(n)){
    if(n.cls!=='Frame'){R('Text',T('tx',n.tx));R('TextColor',K('tc',n.tc))}
    R('Color',K('c',n.c));R('Transparency',N('tr',n.tr));R('Position %',V(['gx','gy'],[n.gx,n.gy],1));R('Size %',V(['gw','gh'],[n.gw,n.gh],1));R('Visible',C('vis',n.vis));
    R('Script','<button class="stBtn" onclick="stPlus('+n.id+')">+ Script</button>');
  }
  el.innerHTML=h;
}
function stSetP(k,v){
  if(ST_NUM[k]){
    v=parseFloat(v);if(isNaN(v))return stUI();
    if(k==='sx'||k==='sy'||k==='sz'||k==='skala')v=Math.max(.1,v);
  }
  ST.sel.map(stNode).filter(Boolean).forEach(function(n){
    if(k==='name'){if(!stIsSvc(n))n.name=String(v).trim()||n.cls;return}
    if(n.cls==='Model'){
      var ps=stParts(n);
      if(k==='skala'){
        var c=stCenter(ps);ps.forEach(function(p){p.x=c.x+(p.x-c.x)*v;p.y=c.y+(p.y-c.y)*v;p.z=c.z+(p.z-c.z)*v;p.sx*=v;p.sy*=v;p.sz*=v});
      }else if(k==='x'||k==='y'||k==='z'){
        var c2=stCenter(ps),d={x:0,y:0,z:0};d[k]=v-c2[k];stShift(n,d.x,d.y,d.z);
      }else if(k==='an'||k==='cc'||k==='c'||k==='tr')ps.forEach(function(p){p[k]=v});
      return;
    }
    if(k in n)n[k]=v;
  });
  stCommit();stUI();
}
function stTbxHtml(){
  return '<div class="stTbx">'+ST_MODELS.map(function(m,i){return '<div class="stTc" onclick="stToolbox('+i+')"><i>'+m.i+'</i>'+m.n+'</div>'}).join('')+'</div><div class="stHint">Tap model untuk memasukkannya ke Workspace (di titik tengah kamera). Script bawaan model bisa kamu edit di Explorer.</div>';
}

// -- insert, edit
function stPop(h){$('stPopBox').innerHTML=h;$('stPop').classList.add('on')}
function stPopClose(){$('stPop').classList.remove('on')}
function stToast(m){var t=$('stToast');t.textContent=m;t.style.display='block';clearTimeout(ST.tt);ST.tt=setTimeout(function(){t.style.display='none'},1600)}
function stPlus(id,ev){
  if(ev)ev.stopPropagation();
  var n=stNode(id),l=ST_CAN[n.cls]||[];
  stPop('<h3 style="margin:0 0 6px">+ Insert ke '+esc(n.name)+'</h3>'+l.map(function(c){return '<button class="stBtn" onclick="stInsert('+id+',\''+c+'\')">'+ST_ICON[c]+' '+c+'</button>'}).join(''));
}
function stInsert(pid,cls){
  stPopClose();
  var p=stNode(pid);if(!p)return;
  var n=stNew(cls),o=ST.orb;
  if(isPart(n)){n.x=Math.round(o.tx);n.z=Math.round(o.tz);n.y=cls==='SpawnLocation'?.5:Math.max(n.sy/2,Math.round(o.ty))}
  p.kids.push(n);ST.open[pid]=true;ST.sel=[n.id];stCommit();stUI();
  if(cls==='Script')stEditScript(n.id);
}
function stToolbox(i){
  var m=ST_MODELS[i].f(),o=ST.orb,ws=ST.root[0];
  stShift(m,Math.round(o.tx),0,Math.round(o.tz));
  ws.kids.push(m);ST.open[ws.id]=true;ST.open[m.id]=true;ST.sel=[m.id];stCommit();stUI();stToast(ST_MODELS[i].n+' ditambahkan');
}
function stDup(){
  var ns=ST.sel.map(stNode).filter(function(n){return n&&!stIsSvc(n)}),ids=[];
  ns.forEach(function(n){
    var p=stParent(n),c=stReId(JSON.parse(JSON.stringify(n)));
    stShift(c,2,0,0);p.kids.splice(p.kids.indexOf(n)+1,0,c);ids.push(c.id);
  });
  if(ids.length){ST.sel=ids;stCommit();stUI()}
}
function stCopy(){
  var ns=ST.sel.map(stNode).filter(function(n){return n&&!stIsSvc(n)});
  ST.clip=ns.map(function(n){return JSON.parse(JSON.stringify(n))});
  if(ns.length)stToast('Disalin '+ns.length);
}
function stPaste(){
  if(!ST.clip.length)return stToast('Clipboard kosong');
  var t=ST.sel.length===1?stNode(ST.sel[0]):null;
  if(!t||!ST_CAN[t.cls])t=ST.root[0];
  var ids=[];
  ST.clip.forEach(function(o){
    var c=stReId(JSON.parse(JSON.stringify(o))),tg=t;
    if(ST_CAN[tg.cls].indexOf(c.cls)<0)tg=(ST_CAN.Workspace.indexOf(c.cls)>-1)?ST.root[0]:null;
    if(!tg)return;
    stShift(c,2,0,0);tg.kids.push(c);ids.push(c.id);ST.open[tg.id]=true;
  });
  if(ids.length){ST.sel=ids;stCommit();stUI()}
}
function stDel(){
  var ns=ST.sel.map(stNode).filter(function(n){return n&&!stIsSvc(n)});
  if(!ns.length)return;
  ST.clip=ns.map(function(n){return JSON.parse(JSON.stringify(n))});
  ns.forEach(function(n){var p=stParent(n);if(p)p.kids.splice(p.kids.indexOf(n),1)});
  ST.sel=[];stCommit();stUI();
}
function stGroup(){
  var ns=ST.sel.map(stNode).filter(function(n){return n&&(isPart(n)||n.cls==='Model')});
  if(!ns.length)return stToast('Pilih part/model dulu');
  var p=stParent(ns[0]);
  if(ns.some(function(n){return stParent(n)!==p}))return stToast('Harus satu induk');
  var m=stNew('Model',{name:'Model'}),idx=p.kids.indexOf(ns[0]);
  ns.forEach(function(n){p.kids.splice(p.kids.indexOf(n),1);m.kids.push(n)});
  p.kids.splice(Math.min(idx,p.kids.length),0,m);ST.open[m.id]=true;ST.sel=[m.id];stCommit();stUI();
}
function stUngroup(){
  var n=ST.sel.length===1?stNode(ST.sel[0]):null;
  if(!n||n.cls!=='Model')return stToast('Pilih 1 Model');
  var p=stParent(n),i=p.kids.indexOf(n);
  p.kids.splice.apply(p.kids,[i,1].concat(n.kids));
  ST.sel=n.kids.map(function(k){return k.id});stCommit();stUI();
}

// -- editor script
var ST_TPL={
'Berputar terus':`// Part berputar terus
while(part.alive){
  part.ry += 3;
  await wait(0.03);
}`,
'Hilang saat disentuh':`part.onTouch(function(){
  print("Kena!");
  part.destroy();
});`,
'Lava (kill)':`part.onTouch(function(){
  game.player.kill();
});`,
'Naik turun':`var y0 = part.y;
var t = 0;
while(part.alive){
  t += 0.05;
  part.y = y0 + Math.sin(t) * 6;
  await wait(0.03);
}`,
'Warna acak':`while(part.alive){
  part.color = "#" + Math.floor(Math.random()*16777215).toString(16).padStart(6,"0");
  await wait(0.5);
}`,
'Teleport saat disentuh':`part.onTouch(function(){
  game.player.teleport(0, 15, 0);
});`,
'Kecepatan super':`part.onTouch(function(){
  game.player.speed = 30;
  game.player.jump = 20;
  print("Super cepat!");
});`,
'Klik part':`part.onClick(function(){
  part.color = "#ff0000";
  print("Part diklik");
});`,
'Tombol GUI (di TextButton)':`gui.onClick(function(){
  gui.text = "Diklik!";
  game.player.speed = 25;
});`,
'Skor GUI (di TextLabel)':`var s = 0;
while(true){
  s++;
  gui.text = "Waktu: " + s;
  await wait(1);
}`,
'SSS: hujan part':`// ServerScriptService: part jatuh tiap 2 detik
while(true){
  workspace.newPart({x: random(-15,15), y: 40, z: random(-15,15), color: "#e53935"});
  await wait(2);
}`
};
function stEditScript(id){
  var n=stNode(id);if(!n)return;
  stPop('<h3 style="margin:0 0 6px">📜 '+esc(n.name)+'</h3><select class="stN" onchange="stTpl(this.value)"><option value="">Template…</option>'+Object.keys(ST_TPL).map(function(k){return '<option>'+k+'</option>'}).join('')+'</select><textarea id="stSrc" spellcheck="false" autocapitalize="off" autocomplete="off" style="width:100%;height:44vh;margin:8px 0;font:12px monospace;white-space:pre;overflow:auto;background:#1e1e1e;color:#d4d4d4;border:1px solid #555;border-radius:8px;padding:8px">'+esc(n.src)+'</textarea><div id="stSrcMsg" class="stHint"></div><button class="stBtn" onclick="stSaveScript('+id+')">💾 Simpan</button><button class="stBtn" onclick="stCheck()">✔ Cek</button><button class="stBtn" style="background:#666" onclick="stPopClose()">Tutup</button>');
}
function stTpl(k){if(k)$('stSrc').value=ST_TPL[k]}
function stCheck(){
  try{new (Object.getPrototypeOf(async function(){}).constructor)('part','gui','game','workspace','wait','print','random','script',$('stSrc').value);$('stSrcMsg').textContent='✔ Sintaks OK';$('stSrcMsg').style.color='#18a957'}
  catch(e){$('stSrcMsg').textContent='✖ '+e.message;$('stSrcMsg').style.color='#e53935'}
}
function stSaveScript(id){var n=stNode(id);if(!n)return;n.src=$('stSrc').value;stCommit();stPopClose();stUI()}

// -- toolbox model buatan kode
function mP(nm,x,y,z,sx,sy,sz,c,o){var n=stNew((o&&o.cls)||'Part',{name:nm,x:x,y:y,z:z,sx:sx,sy:sy,sz:sz,c:c,an:true});if(o)for(var k in o)if(k!=='cls')n[k]=o[k];return n}
function mS(src){return stNew('Script',{name:'Script',src:src})}
function mM(nm,a){var m=stNew('Model',{name:nm});m.kids=a;return m}
var ST_MODELS=[
{n:'Pintu',i:'🚪',f:function(){
  var d=mP('Pintu',0,3,0,4,6,.5,'#8d6e63');
  d.kids.push(mS('var buka = false;\npart.onTouch(async function(){\n  if(buka) return;\n  buka = true;\n  for(var i=0;i<20;i++){ part.y += 0.3; await wait(0.02); }\n  await wait(2);\n  for(var i=0;i<20;i++){ part.y -= 0.3; await wait(0.02); }\n  buka = false;\n});'));
  return mM('Pintu',[mP('Kusen Kiri',-2.4,3.2,0,.8,6.4,1,'#4e342e'),mP('Kusen Kanan',2.4,3.2,0,.8,6.4,1,'#4e342e'),mP('Kusen Atas',0,6.6,0,5.6,.8,1,'#4e342e'),d]);}},
{n:'Jendela',i:'🪟',f:function(){return mM('Jendela',[mP('Kaca',0,4,0,4,4,.2,'#aee6ff',{tr:.6}),mP('Bingkai Atas',0,6.1,0,4.6,.3,.5,'#5d4037'),mP('Bingkai Bawah',0,1.9,0,4.6,.3,.5,'#5d4037'),mP('Bingkai Kiri',-2.15,4,0,.3,4.5,.5,'#5d4037'),mP('Bingkai Kanan',2.15,4,0,.3,4.5,.5,'#5d4037'),mP('Silang V',0,4,0,.15,4,.3,'#5d4037'),mP('Silang H',0,4,0,4,.15,.3,'#5d4037')])}},
{n:'Pohon',i:'🌳',f:function(){return mM('Pohon',[mP('Batang',0,3,0,1.6,6,1.6,'#6d4c41',{cls:'Cylinder'}),mP('Daun 1',0,8,0,7,7,7,'#2e7d32',{cls:'Ball'}),mP('Daun 2',2,6.5,1,5,5,5,'#388e3c',{cls:'Ball'}),mP('Daun 3',-2,7,-1,5,5,5,'#43a047',{cls:'Ball'})])}},
{n:'Rumah',i:'🏠',f:function(){return mM('Rumah',[mP('Lantai',0,.25,0,16,.5,16,'#8d6e63'),mP('Dinding Belakang',0,4,-7.75,16,7,.5,'#d7ccc8'),mP('Dinding Kiri',-7.75,4,0,.5,7,15,'#d7ccc8'),mP('Dinding Kanan',7.75,4,0,.5,7,15,'#d7ccc8'),mP('Depan Kiri',-4.75,4,7.75,6.5,7,.5,'#d7ccc8'),mP('Depan Kanan',4.75,4,7.75,6.5,7,.5,'#d7ccc8'),mP('Atas Pintu',0,6.5,7.75,3,2,.5,'#d7ccc8'),mP('Atap',0,8.25,0,18,.5,18,'#b71c1c')])}},
{n:'Tangga',i:'🪜',f:function(){var a=[];for(var i=0;i<6;i++)a.push(mP('Anak Tangga',0,.5+i,-i*2,6,1,2,'#9e9e9e'));return mM('Tangga',a)}},
{n:'Lava',i:'🌋',f:function(){var l=mP('Lava',0,.5,0,10,1,10,'#ff3d00');l.kids.push(mS('part.onTouch(function(){\n  game.player.kill();\n});'));return mM('Lava',[l])}},
{n:'Koin',i:'🪙',f:function(){var c=mP('Koin',0,3,0,3,.4,3,'#ffc107',{cls:'Cylinder',rz:90,cc:false});c.kids.push(mS('part.onTouch(function(){\n  print("+1 koin!");\n  part.destroy();\n});\nwhile(part.alive){\n  part.ry += 4;\n  await wait(0.03);\n}'));return mM('Koin',[c])}},
{n:'Trampolin',i:'🤸',f:function(){var t=mP('Trampolin',0,.5,0,6,1,6,'#e91e63');t.kids.push(mS('part.onTouch(function(){\n  game.player.launch(40);\n});'));return mM('Trampolin',[t])}},
{n:'Pagar',i:'🚧',f:function(){var a=[mP('Rel Atas',0,3,0,17,.5,.4,'#a1887f'),mP('Rel Bawah',0,1.5,0,17,.5,.4,'#a1887f')];[-8,-4,0,4,8].forEach(function(x){a.push(mP('Tiang',x,2,0,.8,4,.8,'#8d6e63'))});return mM('Pagar',a)}},
{n:'Checkpoint',i:'🚩',f:function(){var c=mP('Checkpoint',0,.25,0,6,.5,6,'#ffeb3b');c.kids.push(mS('part.onTouch(function(){\n  game.player.setSpawn(part.x, part.y + 3, part.z);\n  part.color = "#43a047";\n  print("Checkpoint!");\n});'));return mM('Checkpoint',[c])}},
{n:'Platform Gerak',i:'🛗',f:function(){var p=mP('Platform',0,8,0,8,1,8,'#26a69a');p.kids.push(mS('var x0 = part.x;\nvar t = 0;\nwhile(part.alive){\n  t += 0.03;\n  part.x = x0 + Math.sin(t) * 12;\n  await wait(0.03);\n}'));return mM('Platform Gerak',[p])}},
{n:'Bola Fisika',i:'🏀',f:function(){return mM('Bola Fisika',[mP('Bola',0,15,0,4,4,4,'#ff9800',{cls:'Ball',an:false})])}}
];

// -- FILE, save/load (DataStore Firebase)
function stFile(){
  stPop('<h3 style="margin:0 0 6px">📁 FILE</h3>'+[['🆕 Game Baru','stNewProj()'],['💾 Simpan (DataStore)','stSave()'],['📂 Muat (DataStore)','stLoadList()'],['📋 Ekspor / Impor JSON','stJson()'],['✏️ Ganti Nama Game','stPopClose();stRename()']].map(function(b){return '<button class="stBtn" style="display:block;width:100%;text-align:left" onclick="'+b[1]+'">'+b[0]+'</button>'}).join(''));
}
function stRename(){var s=prompt('Nama game:',ST.name);if(s&&s.trim()){ST.name=s.trim().slice(0,30);$('stNm').textContent=ST.name}}
function stNewProj(){
  if(!confirm('Buat game baru? Perubahan yang belum disimpan hilang.'))return;
  stReset();ST.hist=[];ST.hi=-1;ST.gzKey='x';stCommit();stPopClose();stUI();
}
function stSave(){
  stPopClose();
  var key=ST.name.replace(/[^a-zA-Z0-9_]/g,'_')||'game',data=JSON.stringify(stGetMap());
  try{localStorage.setItem('rb_'+key,data)}catch(e){}
  db.ref('maps/'+ME.uid+'/'+key).set({name:ST.name,data:data,ts:Date.now()}).then(function(){stToast('Tersimpan ✔')}).catch(function(e){alert('Gagal simpan: '+e.message)});
}
function stLoadData(d){
  if(Array.isArray(d))d={v:2,root:stLegacyTree(d)};
  if(!d||!d.root)throw new Error('bad');
  ST.root=d.root;ST.name=d.name||ST.name;
  var m=0;ST.root.forEach(function(r){m=Math.max(m,r.id)});stWalk(function(n){m=Math.max(m,n.id)});ST.uid=m+1;
  ST.sel=[];ST.open={};ST.open[ST.root[0].id]=true;ST.hist=[];ST.hi=-1;ST.gzKey='x';stCommit();stUI();
}
function stLoadList(){
  db.ref('maps/'+ME.uid).once('value').then(function(s){
    var v=s.val()||{},h='<h3 style="margin:0 0 6px">📂 Game Tersimpan</h3>';ST.maps=v;
    Object.keys(v).forEach(function(k){h+='<div class="stRow"><span class="stNm">'+esc(v[k].name||k)+'</span><button class="stBtn" onclick="stLoadKey(\''+k+'\')">Muat</button><button class="stBtn" style="background:#e53935" onclick="stDelKey(\''+k+'\')">Hapus</button></div>'});
    if(!Object.keys(v).length)h+='<div class="stHint">Belum ada game tersimpan.</div>';
    stPop(h);
  }).catch(function(e){alert(e.message)});
}
function stLoadKey(k){try{stLoadData(JSON.parse(ST.maps[k].data));stPopClose()}catch(e){alert('Gagal muat')}}
function stDelKey(k){if(confirm('Hapus game ini?'))db.ref('maps/'+ME.uid+'/'+k).remove().then(stLoadList)}
function stJson(){
  stPop('<h3 style="margin:0 0 6px">JSON Game</h3><textarea id="stJs" class="stN" style="height:40vh;font:11px monospace" spellcheck="false">'+esc(JSON.stringify(stGetMap()))+'</textarea><button class="stBtn" onclick="stJsCopy()">Salin</button><button class="stBtn" onclick="stJsLoad()">Muat dari teks</button><button class="stBtn" style="background:#666" onclick="stPopClose()">Tutup</button>');
}
function stJsCopy(){var t=$('stJs');t.select();try{document.execCommand('copy');stToast('Disalin')}catch(e){}}
function stJsLoad(){try{stLoadData(JSON.parse($('stJs').value));stPopClose()}catch(e){alert('JSON tidak valid')}}
function stPlay(){stPopClose();startGame({id:'__test',name:ST.name,map:JSON.stringify(stGetMap())})}

// -- buka/tutup studio
function openStudio(){
  if(!ME)return;
  $('vStudio').classList.remove('hide');stInit();
  if(!ST.run){ST.run=true;requestAnimationFrame(stLoop)}
}
function closeStudio(){$('vStudio').classList.add('hide');ST.run=false}
function stInit(){
  if(ST.built)return;
  var st=document.createElement('style');st.textContent=ST_CSS;document.head.appendChild(st);
  $('vStudio').innerHTML=ST_HTML;
  ST.ren=new THREE.WebGLRenderer({canvas:$('stc'),antialias:true});
  ST.ren.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  ST.sc=new THREE.Scene();ST.sc.background=new THREE.Color(0x7b8fa6);
  ST.cam=new THREE.PerspectiveCamera(60,1,.1,1000);ST.rc=new THREE.Raycaster();
  makeLights(ST.sc);
  ST.edge=new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1));ST.em=new THREE.LineBasicMaterial({color:0x4da3ff});
  stReset();stBind();$('stTbxBox').innerHTML=stTbxHtml();
  ST.built=true;stCommit();stUI();
}

var ST_CSS=`
#vStudio{position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;background:#222;color:#111}
#vStudio input,#vStudio textarea,#stPop input,#stPop textarea{user-select:text;-webkit-user-select:text}
#stBar,#stBar2{display:flex;gap:4px;padding:4px;background:#e4e4e8;overflow-x:auto;flex:0 0 auto;scrollbar-width:none;align-items:center}
#stBar::-webkit-scrollbar,#stBar2::-webkit-scrollbar{display:none}
.stB{flex:0 0 auto;min-width:48px;height:44px;background:#fff;color:#111;border:1px solid #b8b8c0;border-radius:6px;font-size:10px;font-weight:bold;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 6px;gap:1px;cursor:pointer}
.stB i{font-style:normal;font-size:18px;line-height:1}
.stB.on{background:#bcd3ff;border-color:#4f86e0}.stB.y{background:#fff2a8}.stB.g{background:#b7f0c0}
.stSn{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;font-size:10px;font-weight:bold;gap:1px;color:#111}
.stSn input{width:46px;height:24px;padding:2px;text-align:center;background:#fff;color:#111;border:1px solid #888;border-radius:4px;font-size:13px}
#stMain{flex:1;min-height:0;display:flex;flex-direction:column}
#stView{flex:1;min-height:120px;position:relative;background:#7b8fa6}
#stc{width:100%;height:100%;display:block;touch-action:none}
#stDock{flex:0 0 42%;display:flex;flex-direction:column;background:#f2f2f4;min-height:0}
@media (orientation:landscape){#stMain{flex-direction:row}#stDock{flex:0 0 46%}}
#stTabs{display:flex;background:#d8d8de;flex:0 0 auto}
#stTabs button{flex:1;padding:9px 4px;background:none;border:0;border-radius:0;font-size:13px;font-weight:bold;color:#444;border-bottom:3px solid transparent}
#stTabs button.on{color:#111;border-bottom-color:#2f6bff;background:#f2f2f4}
.stPane{flex:1;overflow-y:auto;min-height:0;-webkit-overflow-scrolling:touch}
.stRow{display:flex;align-items:center;gap:5px;padding:7px 6px;font-size:14px;border-bottom:1px solid #e2e2e6;color:#111;cursor:pointer}
.stRow.sel{background:#4f86e0;color:#fff}
.stArr{width:16px;text-align:center;font-size:13px}
.stNm{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stPlus{width:24px;height:24px;border-radius:50%;background:#3a8bff;color:#fff;text-align:center;line-height:24px;font-size:18px}
.stPH{padding:8px;font-weight:bold;font-size:14px;background:#e4e4e8;color:#111}
.stP{display:grid;grid-template-columns:34% 66%;align-items:center;border-bottom:1px solid #e2e2e6;padding:3px 6px;font-size:12px;min-height:34px;color:#111}
.stP label{font-weight:bold}
.stN{width:100%;padding:5px;font-size:12px;background:#fff;color:#111;border:1px solid #aaa;border-radius:4px}
.stN[type=checkbox]{width:22px;height:22px}
.stC{width:100%;height:30px;padding:0;border:1px solid #aaa;background:#fff}
.stV{display:flex;gap:3px}
.stHint{padding:12px;font-size:12px;color:#555}
.stBtn{background:#2f6bff;color:#fff;border:0;border-radius:8px;padding:9px 12px;font-weight:bold;font-size:13px;cursor:pointer;margin:3px}
.stTbx{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px}
.stTc{background:#fff8dc;border:1px solid #d8cfa0;border-radius:8px;text-align:center;padding:8px 2px;font-size:11px;color:#111;cursor:pointer}
.stTc i{display:block;font-style:normal;font-size:28px}
#stPop{position:fixed;inset:0;z-index:420;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;padding:10px}
#stPop.on{display:flex}
#stPopBox{background:#f6f6f8;color:#111;border-radius:12px;padding:12px;width:100%;max-width:520px;max-height:92vh;overflow:auto}
#stToast{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;padding:6px 12px;border-radius:14px;font-size:12px;display:none;pointer-events:none}`;

var ST_HTML=`
<div id="stBar">
<button class="stB y" onclick="closeStudio()"><i>←</i>Keluar</button>
<button class="stB y" onclick="stFile()"><i>📁</i>FILE</button>
<button class="stB y" onclick="stRename()" style="min-width:92px"><i>🎮</i><span id="stNm">Game</span></button>
<button class="stB" onclick="stUndo()"><i>↶</i>Undo</button>
<button class="stB" onclick="stRedo()"><i>↷</i>Redo</button>
<button class="stB g" onclick="stPlay()"><i>▶</i>Play</button>
<button class="stB y" onclick="openPublishModal()"><i>🚀</i>Publish</button>
</div>
<div id="stBar2">
<button class="stB" id="stT_select" onclick="stTool('select')"><i>↖</i>Select</button>
<button class="stB" id="stT_move" onclick="stTool('move')"><i>✥</i>Move</button>
<button class="stB" id="stT_scale" onclick="stTool('scale')"><i>⤢</i>Scale</button>
<button class="stB" id="stT_rotate" onclick="stTool('rotate')"><i>⟳</i>Rotate</button>
<button class="stB" onclick="stInsert(ST.root[0].id,'Part')"><i>🧊</i>Part Insert</button>
<button class="stB" onclick="stPlus(ST.root[0].id)"><i>▾</i>Jenis</button>
<div class="stSn"><input type="number" value="5" onchange="ST.snapR=Math.max(0,+this.value||0)"><span>Rotate</span></div>
<div class="stSn"><input type="number" value="1" step="0.5" onchange="ST.snapM=Math.max(0,+this.value||0)"><span>Move</span></div>
<button class="stB" onclick="stDup()"><i>⧉</i>Dupli</button>
<button class="stB" onclick="stPaste()"><i>📥</i>Paste into</button>
<button class="stB" onclick="stCopy()"><i>📄</i>Copy</button>
<button class="stB r" onclick="stDel()"><i>✂️</i>Cut/delete</button>
<button class="stB" onclick="stGroup()"><i>🗂</i>Group</button>
<button class="stB" onclick="stUngroup()"><i>📤</i>Ungroup</button>
<button class="stB" id="stMulti" onclick="stMulti()"><i>☑</i>Select Multi</button>
</div>
<div id="stMain">
<div id="stView"><canvas id="stc"></canvas><div id="stToast"></div></div>
<div id="stDock">
<div id="stTabs"><button id="stTab_exp" class="on" onclick="stDock('exp')">Explorer</button><button id="stTab_prop" onclick="stDock('prop')">Properties</button><button id="stTab_tbx" onclick="stDock('tbx')">Toolbox</button></div>
<div id="stExpBox" class="stPane"></div>
<div id="stPropBox" class="stPane" style="display:none"></div>
<div id="stTbxBox" class="stPane" style="display:none"></div>
</div>
</div>
<div id="stPop" onclick="if(event.target===this)stPopClose()"><div id="stPopBox"></div></div>`;
