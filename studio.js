let stR,stS,stC,stRay,studioParts=[],selectedPart=null,stMouse={x:0,y:0},stInit=false,stDrag=false,stLastX=0,stAngle=0;

function initStudio(){
 if(stInit||typeof THREE==="undefined")return;
 stInit=true;
 const wrap=$("studioCanvasWrap");
 stR=new THREE.WebGLRenderer({canvas:$("stc"),antialias:true});
 stR.setSize(wrap.clientWidth,wrap.clientHeight,false);
 stS=new THREE.Scene();stS.background=new THREE.Color(0x0a1525);
 stC=new THREE.PerspectiveCamera(50,wrap.clientWidth/wrap.clientHeight,.1,500);
 stS.add(new THREE.AmbientLight(0xffffff,.9));
 const d=new THREE.DirectionalLight(0xffffff,.8);d.position.set(20,30,10);stS.add(d);
 const grid=new THREE.GridHelper(80,40,0x1e3a5f,0x0e1d33);stS.add(grid);
 stC.position.set(14,12,14);stC.lookAt(0,1,0);
 stRay=new THREE.Raycaster();
 // drag muter kamera
 const c=$("stc");
 c.onpointerdown=e=>{stDrag=true;stLastX=e.clientX;c.setPointerCapture(e.pointerId)};
 c.onpointermove=e=>{if(!stDrag)return;stAngle+=(e.clientX-stLastX)*.01;stLastX=e.clientX;stC.position.x=Math.sin(stAngle)*20;stC.position.z=Math.cos(stAngle)*20;stC.lookAt(0,1,0)};
 c.onpointerup=c.onpointercancel=()=>stDrag=false;
 c.addEventListener("click",studioClick);
 resizeStudio();window.addEventListener("resize",resizeStudio);
 renderPartList();
}
function resizeStudio(){
 if(!stR)return;const w=$("studioCanvasWrap").clientWidth,h=$("studioCanvasWrap").clientHeight;
 stR.setSize(w,h,false);stC.aspect=w/h;stC.updateProjectionMatrix();
}
function addPart(type){
 if(!stInit)initStudio();
 const id="p"+Date.now();
 let geo;
 if(type==="sphere")geo=new THREE.SphereGeometry(1.2,16,16);
 else if(type==="cylinder")geo=new THREE.CylinderGeometry(1,1,2,16);
 else if(type==="cone")geo=new THREE.ConeGeometry(1.2,2.4,16);
 else if(type==="floor")geo=new THREE.BoxGeometry(10,.3,10);
 else geo=new THREE.BoxGeometry(2,2,2);
 const col=type==="floor"?0x4caf50:0x00d4ff;
 const m=new THREE.Mesh(geo,new THREE.MeshPhongMaterial({color:col,shininess:60}));
 m.position.set((Math.random()-.5)*6,type==="floor"?-.15:1,(Math.random()-.5)*6);
 m.userData={id,type,name:type.toUpperCase()+" "+id.slice(-3),anchored:true,cancollide:true,script:"",group:""};
 stS.add(m);studioParts.push(m);renderPartList();selectPart(m);
}
function renderPartList(){
 const el=$("partList");if(!el)return;
 el.innerHTML=studioParts.map(p=>`<div class="part-item ${p===selectedPart?'sel':''}" onclick="selectPartById('${p.userData.id}')">${esc(p.userData.name)} ${p.userData.group?"[G]":""}</div>`).join("")||"<small class='small'>Belum ada part.</small>";
}
function selectPartById(id){const p=studioParts.find(q=>q.userData.id===id);if(p)selectPart(p)}
function selectPart(m){selectedPart=m;renderPartList();renderProps()}
function renderProps(){
 const p=selectedPart;
 if(!p){$("propPanel").innerHTML="<small class='small'>Pilih part dulu.</small>";return}
 const u=p.userData,col="#"+p.material.color.getHexString();
 $("propPanel").innerHTML=`
  <div class="prop"><label>Nama</label><input value="${esc(u.name)}" onchange="pSet('name',this.value)"></div>
  <div class="prop"><label>Warna</label><input type="color" value="${col}" onchange="pSet('color',this.value)"></div>
  <div class="prop"><label>X</label><input type="number" step="0.5" value="${p.position.x}" onchange="pSet('x',parseFloat(this.value))"></div>
  <div class="prop"><label>Y</label><input type="number" step="0.5" value="${p.position.y}" onchange="pSet('y',parseFloat(this.value))"></div>
  <div class="prop"><label>Z</label><input type="number" step="0.5" value="${p.position.z}" onchange="pSet('z',parseFloat(this.value))"></div>
  <div class="prop"><label>Ukuran</label><input type="number" step="0.2" value="${p.scale.x}" onchange="pSet('scale',parseFloat(this.value))"></div>
  <div class="prop"><label>Anchored</label><input type="checkbox" ${u.anchored?"checked":""} onchange="pSet('anchored',this.checked)"></div>
  <div class="prop"><label>CanCollide</label><input type="checkbox" ${u.cancollide?"checked":""} onchange="pSet('cancollide',this.checked)"></div>`;
 $("partScript").value=u.script||"";
}
function pSet(k,v){
 if(!selectedPart)return;const p=selectedPart,u=p.userData;
 if(k==="name")u.name=v;
 else if(k==="color")p.material.color.set(v);
 else if(k==="scale")p.scale.set(v,v,v);
 else if(k==="anchored")u.anchored=v;
 else if(k==="cancollide")u.cancollide=v;
 else if(["x","y","z"].includes(k))p.position[k]=v;
 renderPartList();
}
function dupPart(){
 if(!selectedPart)return;
 const c=selectedPart.clone();
 c.userData={...selectedPart.userData,id:"p"+Date.now(),name:selectedPart.userData.name+" Copy"};
 c.position.x+=2;stS.add(c);studioParts.push(c);renderPartList();selectPart(c);
}
function delPart(){
 if(!selectedPart)return;
 stS.remove(selectedPart);
 studioParts=studioParts.filter(p=>p!==selectedPart);
 selectedPart=null;renderPartList();renderProps();
}
function groupParts(){
 if(!selectedPart)return say("Pilih part dulu");
 const gid="G"+Date.now();
 studioParts.forEach(p=>{if(p.userData.group===selectedPart.userData.group||p===selectedPart)p.userData.group=gid});
 renderPartList();say("Part digabung ke group");
}
function saveScript(){
 if(!selectedPart)return say("Pilih part dulu");
 selectedPart.userData.script=$("partScript").value;
 say("Script tersimpan di part");
}
function getMapData(){
 return studioParts.map(p=>({
  type:p.userData.type,name:p.userData.name,
  color:"#"+p.material.color.getHexString(),
  x:+p.position.x.toFixed(2),y:+p.position.y.toFixed(2),z:+p.position.z.toFixed(2),
  sx:+p.scale.x.toFixed(2),anchored:p.userData.anchored,cancollide:p.userData.cancollide,
  script:p.userData.script||""
 }));
}
function saveMap(){
 if(!currentUser)return;
 const map=getMapData();
 if(!selectedGameId){say("Publish game dulu biar map tersimpan");return}
 db.ref("games/"+selectedGameId+"/map").set(map).then(()=>say("Map tersimpan ke cloud!"));
}
function publishGame(){
 const nm=$("pubName").value.trim(),desc=$("pubDesc").value.trim(),f=$("pubThumb")?.files[0];
 if(!nm)return say("Isi nama game dulu");
 const finish=thumb=>{
  const gid="g"+Date.now();
  const map=getMapData();
  const data={
   name:nm,desc,thumb:thumb||"",creator:currentUser.uid,
   creatorName:userData.name,creatorVerified:!!userData.verified,
   created:Date.now(),visits:0,map,
   servers:{main:{players:1,created:Date.now()}}
  };
  db.ref("games/"+gid).set(data).then(()=>{
   selectedGameId=gid;
   say("Game dipublish!");
   $("pubName").value="";$("pubDesc").value="";
   if($("pubThumb"))$("pubThumb").value="";
   if(typeof renderGames==="function")renderGames();
   tab("home");
  });
 };
 if(f&&typeof resizeImg==="function")resizeImg(f,finish);else finish("");
}
function publishItem(){
 const nm=$("itemName").value.trim(),pr=parseInt($("itemPrice").value)||10,tp=$("itemType").value;
 if(!nm)return say("Isi nama item dulu");
 if(!selectedPart)return say("Pilih part dulu buat dijadikan item");
 const col=selectedPart.material.color.getHex();
 const iid="i"+Date.now();
 db.ref("items/"+iid).set({
  name:nm,price:pr,type:tp,color:col,
  creator:currentUser.uid,creatorName:userData.name,ts:Date.now()
 }).then(()=>{
  say("Item dipublish ke komunitas!");
  $("itemName").value="";$("itemPrice").value="";
  if(typeof renderCommShop==="function")renderCommShop();
 });
}
function studioClick(e){
 if(!stInit||!stRay)return;
 const r=$("stc").getBoundingClientRect();
 stMouse.x=((e.clientX-r.left)/r.width)*2-1;
 stMouse.y=-((e.clientY-r.top)/r.height)*2+1;
 stRay.setFromCamera(stMouse,stC);
 const hits=stRay.intersectObjects(studioParts);
 if(hits.length){selectPart(hits[0].object)}
                                }
