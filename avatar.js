const ITEMS=[
 {id:"rambut",n:"Rambut",p:20},{id:"topi",n:"Topi",p:30},{id:"tanduk",n:"Tanduk",p:40},
 {id:"kacamata",n:"Kacamata",p:25},{id:"sayap",n:"Sayap",p:80},{id:"tas",n:"Tas",p:50},
 {id:"jubah",n:"Jubah",p:60},{id:"mahkota",n:"Mahkota",p:100},{id:"berlian",n:"Berlian 💎",p:150},
 {id:"baju1",n:"Baju Pink",p:35,shirt:1},{id:"baju2",n:"Baju Hijau",p:35,shirt:1}
];

let avR,avS,avC,avG,avRotY=0,avDrag=false,avLastX=0,avTime=0;
const DM=new THREE.MeshPhongMaterial({color:0x8ff3ff,specular:0xffffff,shininess:250,emissive:0x2299bb,flatShading:true});
function mat(c){return new THREE.MeshPhongMaterial({color:c,shininess:80})}
function mkBox(w,h,d,c,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),c instanceof THREE.Material?c:mat(c));m.position.set(x,y,z);return m}
function mkLimb(w,h,d,c,x,y,z){const g=new THREE.Group();g.position.set(x,y,z);g.add(mkBox(w,h,d,c,0,-h/2,0));return g}

function setupAvatar(){
 const c=$("avc");if(!c||typeof THREE==="undefined")return;
 avR=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true});
 avR.setSize(320,320,false);avR.setPixelRatio(Math.min(devicePixelRatio,2));
 avS=new THREE.Scene();
 avC=new THREE.PerspectiveCamera(40,1,.1,100);
 avC.position.set(0,2.8,11);avC.lookAt(0,2.2,0);
 avS.add(new THREE.AmbientLight(0xffffff,.85));
 const d1=new THREE.DirectionalLight(0xffffff,1);d1.position.set(4,8,6);avS.add(d1);
 const d2=new THREE.DirectionalLight(0x00d4ff,.6);d2.position.set(-5,3,-4);avS.add(d2);
 // drag buat muter
 c.onpointerdown=e=>{avDrag=true;avLastX=e.clientX;c.setPointerCapture(e.pointerId)};
 c.onpointermove=e=>{if(!avDrag)return;avRotY+=(e.clientX-avLastX)*0.012;avLastX=e.clientX;if(avG)avG.rotation.y=avRotY};
 c.onpointerup=c.onpointercancel=()=>avDrag=false;
 buildAvatar();
 renderShop();
 renderCommShop();
}

function buildAvatar(){
 if(!avS)return;
 if(avG)avS.remove(avG);
 const w=userData.wear||[],g=new THREE.Group(),add=(...a)=>a.forEach(m=>g.add(m));
 const isDia=w.includes("berlian");
 const skin=userData.gender==="P"?0xffd8c2:0xf5cd98;
 const shirt=w.includes("baju1")?0xff7ab8:w.includes("baju2")?0x3cb371:0x3a7bd5;
 const pants=0x2b2f3a;
 const bodyMat=isDia?DM:mat(shirt);
 // badan proporsional ala Roblox
 add(
  mkBox(1.2,1.2,1.2,isDia?DM:mat(skin),0,3.75,0), // kepala
  mkBox(1.6,1.8,.9,bodyMat,0,2.25,0),             // torso
  mkLimb(.6,1.7,.6,bodyMat,-1.1,3.1,0),           // lengan kiri
  mkLimb(.6,1.7,.6,bodyMat,1.1,3.1,0),            // lengan kanan
  mkLimb(.7,1.6,.7,isDia?DM:mat(pants),-.45,1.3,0), // kaki kiri
  mkLimb(.7,1.6,.7,isDia?DM:mat(pants),.45,1.3,0)   // kaki kanan
 );
 // wajah
 add(
  mkBox(.18,.22,.05,0,-.27,3.85,.61),
  mkBox(.18,.22,.05,0,.27,3.85,.61),
  mkBox(.35,.07,.05,0,0,3.5,.61)
 );
 // item standar
 if(w.includes("rambut"))add(mkBox(1.3,.35,1.3,0x2a4bd8,0,4.42,0),mkBox(1.3,.8,.35,0x2a4bd8,0,3.95,-.55));
 if(w.includes("topi"))add(mkBox(1.4,.3,1.4,0xdd2222,0,4.45,0),mkBox(.9,.4,.9,0xdd2222,0,4.75,0),mkBox(1.2,.12,.55,0xaa1111,0,4.3,.8));
 if(w.includes("tanduk")){
  const c1=new THREE.Mesh(new THREE.ConeGeometry(.18,.8,8),mat(0xeeeeee));c1.position.set(-.4,4.7,0);
  const c2=c1.clone();c2.position.x=.4;add(c1,c2);
 }
 if(w.includes("kacamata"))add(mkBox(1.3,.28,.1,0x111111,0,3.85,.65));
 if(w.includes("sayap")){
  const a=mkBox(.12,1.9,1.2,0xb04bff,-1.3,2.5,-.75),b=mkBox(.12,1.9,1.2,0xb04bff,1.3,2.5,-.75);
  a.rotation.z=.4;b.rotation.z=-.4;add(a,b);
 }
 if(w.includes("tas"))add(mkBox(.6,.6,.35,0xee3333,.65,1.6,.6));
 if(w.includes("jubah"))add(mkBox(1.8,2.4,.12,0x8a1a1a,0,2.0,-.55));
 if(w.includes("mahkota"))add(
  mkBox(1.2,.35,1.2,0xffd700,0,4.45,0),
  mkBox(.22,.35,.22,0xffd700,-.45,4.75,0),
  mkBox(.22,.35,.22,0xffd700,0,4.75,0),
  mkBox(.22,.35,.22,0xffd700,.45,4.75,0)
 );
 // item komunitas (berdasarkan ID di wear)
 (userData.commWear||[]).forEach(ci=>{
  if(ci.type==="hat")add(mkBox(1.2,.25,1.2,ci.color||0x00d4ff,0,4.5,0));
  else if(ci.type==="shirt")add(mkBox(1.65,1.85,.95,ci.color||0xff00aa,0,2.25,0));
  else add(mkBox(.5,.5,.5,ci.color||0xffaa00,0,3.0,.8));
 });
 avG=g;avG.rotation.y=avRotY;avS.add(g);
}

function drawAvatar(){
 if(!avR||!avG||tabNow!=="av")return;
 avTime+=0.05;
 if(!avDrag)avRotY+=0.012;
 avG.rotation.y=avRotY;
 avG.position.y=Math.sin(avTime)*0.08; // idle bob
 DM.emissiveIntensity=.6+.4*Math.sin(Date.now()/250);
 avR.render(avS,avC);
}

// ===== TOKO STANDAR =====
function renderShop(){
 const el=$("shop");if(!el)return;
 el.innerHTML=ITEMS.map(i=>{
  const o=(userData.own||[]).includes(i.id),w=(userData.wear||[]).includes(i.id);
  return `<div style="background:#122540;border:1px solid #1e3a5f;border-radius:10px;padding:8px;text-align:center;font-size:12px">${i.n}<br>${o?"✓":"⬡ "+i.p}<br><button class="btn sm" style="width:100%;margin-top:6px" onclick="buyItem('${i.id}')">${w?"Lepas":o?"Pakai":"Beli"}</button></div>`;
 }).join("");
}
function buyItem(id){
 const i=ITEMS.find(q=>q.id==id);if(!i)return;
 userData.own=userData.own||[];userData.wear=userData.wear||[];
 if(!userData.own.includes(id)){
  if(userData.rx<i.p)return say("Roxut kurang");
  userData.rx-=i.p;userData.own.push(id);
 }
 if(userData.wear.includes(id))userData.wear=userData.wear.filter(q=>q!=id);
 else{
  if(i.shirt)userData.wear=userData.wear.filter(q=>!ITEMS.find(z=>z.id==q&&z.shirt));
  userData.wear.push(id);
 }
 saveUser();refresh();renderShop();buildAvatar();
}

// ===== ITEM KOMUNITAS (dari Studio) =====
function renderCommShop(){
 const el=$("commItems");if(!el)return;
 db.ref("items").once("value").then(s=>{
  const d=s.val()||{},keys=Object.keys(d);
  if(!keys.length){el.innerHTML="<small class='small'>Belum ada item komunitas.</small>";return}
  el.innerHTML=keys.map(k=>{
   const it=d[k];const owned=(userData.commOwn||[]).includes(k);
   const wore=(userData.commWear||[]).some(x=>x.id===k);
   return `<div style="background:#122540;border:1px solid #1e3a5f;border-radius:10px;padding:8px;text-align:center;font-size:12px">${esc(it.name)}<br>⬡ ${it.price}<br><button class="btn sm" style="width:100%;margin-top:6px" onclick="buyComm('${k}','${esc(it.name)}',${it.price},'${it.type}','${it.creator}','${esc(it.creatorName)}')">${wore?"Lepas":owned?"Pakai":"Beli"}</button></div>`;
  }).join("");
 });
}
function buyComm(id,name,price,type,creator,creatorName){
 userData.commOwn=userData.commOwn||[];
 userData.commWear=userData.commWear||[];
 if(!userData.commOwn.includes(id)){
  if(userData.rx<price)return say("Roxut kurang");
  userData.rx-=price;
  userData.commOwn.push(id);
  // transfer Roxut ke penjual
  if(creator)db.ref("users/"+creator+"/rx").transaction(v=>(v||0)+price);
 }
 if(userData.commWear.some(x=>x.id===id)){
  userData.commWear=userData.commWear.filter(x=>x.id!==id);
 }else{
  userData.commWear.push({id,name,type,color:0x00d4ff});
 }
 saveUser();refresh();renderCommShop();buildAvatar();
  }
