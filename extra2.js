// ===== extra2.js RoxBox: PP Avatar, ganti nama pakai Roxut, Teman ala Roblox, Notifikasi =====
(function(){
 // -------- PP Avatar (render canvas 3D avatar → dataURL) --------
 function makePP(){
  var av=ME.avatar||{}; // {skin,shirt,pants}
  var c=document.createElement("canvas");c.width=128;c.height=128;var x=c.getContext("2d");
  x.fillStyle="#1b2436";x.fillRect(0,0,128,128);
  // badan
  x.fillStyle=av.shirt||"#2f6bff";x.fillRect(38,58,52,42);
  // kepala
  x.fillStyle=av.skin||"#f1c27d";x.fillRect(46,26,36,36);
  // mata
  x.fillStyle="#111";x.fillRect(54,38,5,7);x.fillRect(68,38,5,7);
  // kaki
  x.fillStyle=av.pants||"#3b3b4f";x.fillRect(42,98,18,26);x.fillRect(68,98,18,26);
  return c.toDataURL("image/png");
 }

 var _upd=updateUI;
 updateUI=function(){
  if(!ME.pp) ME.pp=makePP();
  _upd();
  var da=$("drAva");
  if(da) da.innerHTML='<img src="'+ME.pp+'" style="width:100%;height:100%;border-radius:50%;object-fit:cover">';
 };

 // -------- Ganti nama pakai Roxut --------
 openProfileModal=function(){
  toggleDrawer();
  openModal('<h3 style="margin:0 0 8px">👤 Edit Profil</h3>'+
   '<div class="row" style="margin-bottom:8px"><div class="dr-ava" style="width:56px;height:56px;overflow:hidden"><img src="'+(ME.pp||makePP())+'" style="width:100%;height:100%;object-fit:cover;border-radius:50%"></div><div><b>'+esc(ME.nick||ME.name)+'</b><div class="muted">@'+esc(ME.name)+'</div></div></div>'+
   '<input id="pfNick" placeholder="Nama tampilan baru" value="'+esc(ME.nick||ME.name)+'" style="width:100%;margin-bottom:6px">'+
   '<div class="muted" style="margin-bottom:8px">Ganti nama biaya <b class="rox">50 Roxut</b></div>'+
   '<button class="btn blue" style="width:100%" onclick="exRename()">💾 Simpan (50 Roxut)</button>');
 };
 window.exRename=function(){
  var n=$("pfNick").value.trim();
  if(!n) return;
  if(n===(ME.nick||ME.name)) return closeModal();
  if(ME.rox<50) return alert("Roxut kurang (butuh 50)");
  ME.rox-=50; ME.nick=n;
  db.ref("users/"+ME.uid).update({nick:n,rox:ME.rox});
  updateUI(); closeModal(); exToast("Nama diganti! -50 Roxut");
 };

 // -------- Teman ala Roblox (Beranda) --------
 renderHomeFriends=function(){
  var h='<div class="f-circle" onclick="go(\'chat\')"><div class="f-ava">➕</div><div class="f-name">Tambah</div></div>';
  for(var k in ME.friends){
   var n=ME.friends[k];
   h+='<div class="f-circle" onclick="exFriendCard(\''+k+'\',\''+esc(n)+'\')">'+
      '<div class="f-ava" style="overflow:hidden">'+(ME.pp?'<img src="'+ME.pp+'" style="width:100%;height:100%;object-fit:cover">':esc(n.charAt(0).toUpperCase()))+'</div>'+
      '<div class="f-name">'+esc(n)+'</div></div>';
  }
  $("homeFriends").innerHTML=h;
 };

 window.exFriendCard=function(uid,name){
  var online=false; // belum ada presence realtime; bisa tambah nanti
  openModal('<div style="text-align:center">'+
   '<div class="dr-ava" style="width:72px;height:72px;margin:0 auto 8px;overflow:hidden"><img src="'+(ME.pp||makePP())+'" style="width:100%;height:100%;object-fit:cover;border-radius:50%"></div>'+
   '<h3 style="margin:0">'+esc(name)+'</h3>'+
   '<div class="muted" style="margin:4px 0 10px">'+(online?'🟢 Online':'⚪ Offline')+'</div>'+
   '<div class="row">'+
    '<button class="btn green" style="flex:1" onclick="exJoin(\''+uid+'\')">🎮 Join</button>'+
    '<button class="btn gold" style="flex:1" onclick="exGift(\''+uid+'\',\''+esc(name)+'\')">🎁</button>'+
   '</div>'+
   '<button class="btn gray" style="width:100%;margin-top:8px" onclick="closeModal()">Tutup</button>'+
  '</div>');
 };
 window.exJoin=function(uid){
  closeModal(); exToast("Bergabung ke game teman… (butuh multiplayer realtime)");
 };

 // -------- Notifikasi --------
 function exNotify(title,body){
  var list=JSON.parse(localStorage.getItem("exNotif")||"[]");
  list.unshift({t:title,b:body,ts:Date.now()});localStorage.setItem("exNotif",JSON.stringify(list.slice(0,20)));
  renderNotifBadge();
 }
 function renderNotifBadge(){
  var list=JSON.parse(localStorage.getItem("exNotif")||"[]");
  var b=$("navNotif"); if(!b) return;
  b.querySelector(".badge")?.remove();
  if(list.length){var s=document.createElement("span");s.className="badge";s.textContent=list.length;s.style.cssText="position:absolute;top:4px;right:22px;background:#e53935;color:#fff;border-radius:10px;padding:1px 6px;font-size:10px";b.appendChild(s);}
 }
 window.exOpenNotif=function(){
  var list=JSON.parse(localStorage.getItem("exNotif")||"[]");
  openModal('<h3 style="margin:0 0 8px">🔔 Notifikasi</h3>'+
   (list.length?list.map(function(n){return '<div class="card" style="margin:4px 0"><b>'+esc(n.t)+'</b><div class="muted">'+esc(n.b)+'</div></div>'}).join(""):'<div class="muted">Belum ada notifikasi</div>')+
   '<button class="btn gray" style="width:100%;margin-top:8px" onclick="closeModal()">Tutup</button>');
  localStorage.setItem("exNotif","[]"); renderNotifBadge();
 };
 // contoh notifikasi saat masuk app
 var _enter=enterApp;
 enterApp=function(){
  _enter();
  exNotify("Selamat datang di RoxBox!","Game baru & fitur terbaru menunggumu.");
  exNotify("Game Anda terverifikasi","Game Anda mencapai 100 kunjungan. Centang biru aktif!");
  renderNotifBadge();
 };
 // tambahkan tombol notif di topBar
 window.addEventListener("load",function(){
  var tb=$("topBar"); if(tb&&!$("navNotif")){
   var b=document.createElement("button");b.id="navNotif";b.className="icon-btn";b.innerHTML="🔔";b.onclick=exOpenNotif;
   tb.querySelector(".row").appendChild(b);
  }
 });
})();
