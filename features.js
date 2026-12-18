// ===== features.js — Emote, Postur, R6/R16, Izin Terbang, Mobil, Jual Baju dari Model + Gambar =====
(function(){
 const $=i=>document.getElementById(i);
 function log(t,m){ if(typeof window.log==="function") window.log(t,m); }
 function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
 function toast(m){
  let d=document.createElement("div");
  d.style.cssText="position:fixed;top:64px;left:50%;transform:translateX(-50%);background:#2f6bff;color:#fff;padding:8px 14px;border-radius:20px;font-size:13px;z-index:999";
  d.textContent=m; document.body.appendChild(d); setTimeout(()=>d.remove(),2600);
 }

 // ---------- 1. EMOTE (5 animasi) ----------
 const EMOTES=[
  {id:"wave",n:"👋 Lambaian",fn:emoteWave},
  {id:"dance",n:"💃 Joget",fn:emoteDance},
  {id:"sit",n:"🪑 Duduk",fn:emoteSit},
  {id:"cry",n:"😭 Nangis",fn:emoteCry},
  {id:"laugh",n:"😂 Ketawa",fn:emoteLaugh}
 ];
 let emoteT=null;
 function stopEmote(){ if(emoteT){clearInterval(emoteT);emoteT=null;} if(W.ch){ W.ch.rotation.z=0; W.ch.position.y=W.p.y; } }
 function playEmote(fn){
  stopEmote();
  emoteT=setInterval(fn,80);
  setTimeout(()=>{stopEmote();},2500);
 }
 function emoteWave(){
  if(!W.ch) return;
  W.ch.userData.aR.rotation.x=-2;
  W.ch.userData.aR.rotation.z=Math.sin(Date.now()/120)*0.4;
 }
 function emoteDance(){
  if(!W.ch) return;
  const t=Date.now()/150;
  W.ch.rotation.z=Math.sin(t)*0.2;
  W.ch.position.y=W.p.y+Math.abs(Math.sin(t))*0.25;
  W.ch.userData.lL.rotation.x=Math.sin(t)*0.7;
  W.ch.userData.lR.rotation.x=-Math.sin(t)*0.7;
  W.ch.userData.aL.rotation.x=-Math.sin(t)*0.7;
  W.ch.userData.aR.rotation.x=Math.sin(t)*0.7;
 }
 function emoteSit(){
  if(!W.ch) return;
  W.ch.position.y=W.p.y-0.5;
  W.ch.userData.lL.rotation.x=1.5;
  W.ch.userData.lR.rotation.x=1.5;
 }
 function emoteCry(){
  if(!W.ch) return;
  W.ch.userData.aL.rotation.x=-1.5;
  W.ch.userData.aR.rotation.x=-1.5;
  W.ch.rotation.z=Math.sin(Date.now()/100)*0.1;
 }
 function emoteLaugh(){
  if(!W.ch) return;
  const t=Date.now()/100;
  W.ch.position.y=W.p.y+Math.abs(Math.sin(t))*0.15;
  W.ch.userData.head.rotation.x=Math.sin(t)*0.3;
 }
 function openEmoteMenu(){
  let html='<h3 style="margin:0 0 8px">🎭 Emote</h3>';
  EMOTES.forEach(e=>{ html+='<button class="btn blue" style="width:100%;margin-bottom:6px" onclick="FE_emote(\''+e.id+'\')">'+e.n+'</button>'; });
  html+='<button class="btn gray" style="width:100%;margin-top:6px" onclick="closeModal()">Tutup</button>';
  openModal(html);
 }
 window.FE_emote=function(id){
  const e=EMOTES.find(x=>x.id===id); if(!e) return;
  playEmote(e.fn); closeModal(); toast("Emote: "+e.n);
 };

 // ---------- 2. POSTUR TUBUH (kerempeng/gendut/tinggi) ----------
 const POSTURES=[
  {id:"normal",n:"Normal",sx:1,sy:1,sz:1},
  {id:"slim",n:"Kerempeng",sx:0.75,sy:1.1,sz:0.75},
  {id:"fat",n:"Gendut",sx:1.35,sy:0.95,sz:1.35},
  {id:"tall",n:"Tinggi",sx:1,sy:1.25,sz:1}
 ];
 function applyPosture(){
  if(!W.ch) return;
  const p=POSTURES.find(x=>x.id===(ME.posture||"normal"))||POSTURES[0];
  W.ch.scale.set(p.sx,p.sy,p.sz);
 }
 function openPostureMenu(){
  let html='<h3 style="margin:0 0 8px">🧍 Postur Tubuh</h3>';
  POSTURES.forEach(p=>{
   html+='<button class="btn '+(ME.posture===p.id?'green':'blue')+'" style="width:100%;margin-bottom:6px" onclick="FE_posture(\''+p.id+'\')">'+p.n+'</button>';
  });
  html+='<button class="btn gray" style="width:100%;margin-top:6px" onclick="closeModal()">Tutup</button>';
  openModal(html);
 }
 window.FE_posture=function(id){
  ME.posture=id;
  db.ref("users/"+ME.uid+"/posture").set(id);
  applyPosture(); closeModal(); toast("Postur: "+id);
 };

 // ---------- 3. R6 / R16 (tipe rig) ----------
 const RIGS=[{id:"R6",n:"R6 (blocky)"},{id:"R16",n:"R16 (lengkap)"}];
 function openRigMenu(){
  let html='<h3 style="margin:0 0 8px">🧩 Tipe Karakter</h3>';
  RIGS.forEach(r=>{
   html+='<button class="btn '+(ME.rig===r.id?'green':'blue')+'" style="width:100%;margin-bottom:6px" onclick="FE_rig(\''+r.id+'\')">'+r.n+'</button>';
  });
  html+='<button class="btn gray" style="width:100%;margin-top:6px" onclick="closeModal()">Tutup</button>';
  openModal(html);
 }
 window.FE_rig=function(id){
  ME.rig=id; db.ref("users/"+ME.uid+"/rig").set(id); closeModal();
  toast("Rig: "+id+" (butuh rebuild karakter)");
  if(typeof buildChar==="function" && W.ch){
   W.sc.remove(W.ch);
   W.ch=buildChar(ME.avatar,id);
   W.sc.add(W.ch);
  }
 };

 // ---------- 4. IZIN TERBANG (admin/owner kasih izin) ----------
 // default: tidak boleh terbang. Disimpan di users/{uid}/allowFly
 function checkFlyPerm(cb){
  db.ref("users/"+ME.uid+"/allowFly").once("value").then(s=>{ cb(!!s.val()); });
 }
 // override tombol fly di play.js (rtHook) supaya cek izin
 const _oldFly=window.rtFlyUI;
 window.rtFlyUI=function(){
  if(!RT.fly) checkFlyPerm(ok=>{ if(ok){RT.fly=true; if(_oldFly)_oldFly();} else toast("Kamu belum diizinkan terbang"); });
  else { RT.fly=false; if(_oldFly)_oldFly(); }
 };

 // ---------- 5. MOBIL BISA DIKENDARAI ----------
 // Tambahin mobil ke map game (spawn otomatis 1 mobil di dekat spawn)
 function spawnCar(){
  if(!W.sc) return;
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(2.2,.8,4.2),new THREE.MeshLambertMaterial({color:0xff3b30}));
  body.position.y=1; g.add(body);
  const top=new THREE.Mesh(new THREE.BoxGeometry(2,.7,2),new THREE.MeshLambertMaterial({color:0x222222}));
  top.position.y=1.6; g.add(top);
  [[-1.2,.4,-1.4],[1.2,.4,-1.4],[-1.2,.4,1.4],[1.2,.4,1.4]].forEach(p=>{
   const w=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.3,12),new THREE.MeshLambertMaterial({color:0x111}));
   w.rotation.z=Math.PI/2; w.position.set(p[0],p[1],p[2]); g.add(w);
  });
  g.position.set(W.spawn.x+4,0,W.spawn.z+2);
  W.sc.add(g);
  W.car={mesh:g,speed:0,drive:false};
 }
 function updateCar(dt){
  if(!W.car||!W.car.mesh) return;
  const c=W.car, m=c.mesh;
  // masuk/keluar mobil: tekan E saat dekat
  if(W.keys.e){
   const dx=W.p.x-m.position.x, dz=W.p.z-m.position.z;
   if(Math.hypot(dx,dz)<3.5){
    c.drive=!c.drive;
    if(c.drive){ W.p.x=m.position.x; W.p.z=m.position.z; }
    toast(c.drive?"Masuk mobil":"Keluar mobil");
    W.keys.e=false;
   }
  }
  if(c.drive){
   let acc=0;
   if(W.keys.w||W.keys.arrowup||W.jy<-.2) acc=1;
   if(W.keys.s||W.keys.arrowdown||W.jy>.2) acc=-.5;
   c.speed+=(acc*14)*dt; c.speed*=.97;
   if(c.speed>22)c.speed=22;
   if(c.speed<-8)c.speed=-8;
   const turn=(W.keys.a||W.keys.arrowleft||W.jx<-.2?-1:W.keys.d||W.keys.arrowright||W.jx>.2?1:0);
   m.rotation.y+=turn*2*dt*(Math.abs(c.speed)>.1?1:0);
   m.position.x-=Math.sin(m.rotation.y)*c.speed*dt;
   m.position.z-=Math.cos(m.rotation.y)*c.speed*dt;
   W.p.x=m.position.x; W.p.z=m.position.z; W.p.y=1.2;
  }
 }

 // ---------- 6. JUAL BAJU/CELANA/AKSESORIS PAKAI MODEL + GAMBAR ----------
 // Model item: kumpulan part (weld) + opsional gambar (base64)
 function openItemCreator(){
  if(!currentUser&&!ME) return toast("Login dulu");
  let html='<h3 style="margin:0 0 8px">🧢 Buat Item Avatar</h3>'+
   '<select id="feItemSlot" style="width:100%;margin-bottom:6px"><option value="shirt">Baju</option><option value="pants">Celana</option><option value="hat">Topi</option><option value="acc">Aksesoris</option></select>'+
   '<input id="feItemName" placeholder="Nama item" style="width:100%;margin-bottom:6px">'+
   '<input id="feItemPrice" type="number" value="25" placeholder="Harga Roxut" style="width:100%;margin-bottom:6px">'+
   '<input type="file" id="feItemImg" accept="image/*" style="width:100%;margin-bottom:6px">'+
   '<div class="muted" style="margin-bottom:8px">Bisa pakai gambar dari gallery. Warna part pakai gambar itu.</div>'+
   '<button class="btn green" style="width:100%" onclick="FE_pubItem()">Publish Item</button>';
  openModal(html);
 }
 window.FE_pubItem=function(){
  const slot=$("feItemSlot").value, nm=$("feItemName").value.trim(), pr=parseInt($("feItemPrice").value)||25;
  if(!nm) return toast("Isi nama item");
  const f=$("feItemImg").files[0];
  const finish=(img)=>{ 
   const data={name:nm,price:pr,slot,img:img||"",creator:ME.uid,creatorName:ME.nick||ME.name,ts:Date.now()};
   db.ref("commItems").push(data).then(()=>{
    closeModal(); toast("Item dipublish ke Shop Avatar!");
   });
  };
  if(f){ const r=new FileReader(); r.onload=()=>{ const im=new Image(); im.onload=()=>{
   const c=document.createElement("canvas");c.width=128;c.height=128;c.getContext("2d").drawImage(im,0,0,128,128);
   finish(c.toDataURL("image/png"));
  }; im.src=r.result; }; r.readAsDataURL(f); }
  else finish("");
 };

 // override buy item komunitas: biar pakai gambar di avatar
 const _buyComm=window.buyComm;
 window.buyComm=function(id,name,price,type,creator,creatorName,img){
  if(_buyComm) _buyComm(id,name,price,type,creator,creatorName);
  if(img && W.ch){
   const tex=new THREE.TextureLoader().load(img);
   const mat=new THREE.MeshLambertMaterial({map:tex});
   if(type==="shirt"){
    W.ch.userData.torso.material=mat;
    W.ch.userData.aL.children[0].material=mat;
    W.ch.userData.aR.children[0].material=mat;
   } else if(type==="pants"){
    W.ch.userData.lL.children[0].material=mat;
    W.ch.userData.lR.children[0].material=mat;
   } else if(type==="hat"){
    const h=new THREE.Mesh(new THREE.BoxGeometry(.9,.4,.9),mat);
    h.position.y=3.2; W.ch.add(h);
   } else {
    const a=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,.5),mat);
    a.position.set(.8,2,.3); W.ch.add(a);
   }
  }
 };

 // ---------- 7. TAMBAHIN MENU DI DRAWER ----------
 window.addEventListener("load",()=>{
  setTimeout(()=>{
   const menu=document.querySelector(".dr-menu");
   if(!menu) return;
   const add=(txt,fn)=>{ const d=document.createElement("div"); d.textContent=txt; d.onclick=fn; menu.appendChild(d); };
   if(!document.getElementById("feMenuEmote")){
    add("🎭 Emote",()=>{toggleDrawer();openEmoteMenu();});
    add("🧍 Postur",()=>{toggleDrawer();openPostureMenu();});
    add("🧩 Tipe Rig",()=>{toggleDrawer();openRigMenu();});
    add("🧢 Buat Item",()=>{toggleDrawer();openItemCreator();});
   }
  },600);
 });

 // ---------- HOOK startGame: spawn mobil + posture + rig ----------
 const _sg=window.startGame;
 if(typeof _sg==="function"){
  window.startGame=function(g){
   _sg(g);
   setTimeout(()=>{ applyPosture(); spawnCar(); },300);
  };
 }
 // update loop mobil (dipanggil dari rtLoop)
 const _rl=window.rtLoop;
 if(typeof _rl==="function"){
  window.rtLoop=function(now){
   _rl(now);
   try{ updateCar(1/60); }catch(e){}
  };
 }
})();
