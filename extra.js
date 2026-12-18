// ===== extra.js RoxBox =====
var EX={bots:[],raf:0,last:0,chat:12,t:0,gl:false};
function dayKey(d){return (d||new Date()).toLocaleDateString('en-CA')}
function exRp(a){return a[Math.floor(Math.random()*a.length)]}
function exRnd(a,b){return a+Math.random()*(b-a)}
function exToast(m){
  var d=document.createElement('div');d.textContent=m;
  d.style.cssText='position:fixed;top:64px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.88);color:#fff;padding:9px 16px;border-radius:20px;font-size:13px;z-index:700;max-width:90%;text-align:center;border:1px solid #2f6bff';
  document.body.appendChild(d);setTimeout(function(){d.remove()},3200);
}

// -- Roxut tidak NaN (jadi 0) + hook saat masuk app
var _exUpd=updateUI;
updateUI=function(){ if(ME&&!(ME.rox>=0)) ME.rox=0; _exUpd(); };
var _exEnter=enterApp;
enterApp=function(){ _exEnter(); exDaily(); exGiftListen(); };

// -- hadiah harian (otomatis saat login pertama tiap hari)
function exDaily(){
  var t=dayKey();
  if(ME.lastDaily===t) return;
  var y=dayKey(new Date(Date.now()-864e5));
  var st=(ME.lastDaily===y)?(ME.streak||0)+1:1, amt=100+Math.min(st-1,6)*20;
  ME.lastDaily=t; ME.streak=st; ME.rox+=amt;
  db.ref('users/'+ME.uid).update({lastDaily:t,streak:st,rox:ME.rox});
  updateUI();
  openModal('<div style="text-align:center"><div style="font-size:54px">🎁</div><h3 style="margin:6px 0">Hadiah Harian!</h3><div class="rox" style="font-size:28px">+'+amt+' Roxut</div><div class="muted" style="margin:6px 0 12px">Login beruntun: '+st+' hari 🔥</div><button class="btn green" style="width:100%" onclick="closeModal()">Ambil</button></div>');
}

// -- Top Up: nonton iklan animasi RoxBox
openRoxutModal=function(){
  var t=dayKey(); if(ME.adDay!==t){ME.adDay=t;ME.adN=0}
  openModal('<h3 style="margin:0 0 8px">⬡ Top Up Roxut</h3><div class="card between" style="margin:0 0 10px"><span>Saldo</span><b class="rox">'+ME.rox+'</b></div>'+
   '<button class="btn gold" style="width:100%;margin-bottom:8px;padding:12px" onclick="exAd()">🎬 Tonton Iklan RoxBox +50 <span style="font-size:11px">('+(10-(ME.adN||0))+' sisa hari ini)</span></button>'+
   '<div class="muted" style="margin-bottom:10px">🎁 Hadiah harian otomatis masuk saat pertama login tiap hari. Login beruntun = hadiah makin besar.</div>'+
   '<button class="btn gray" style="width:100%" onclick="closeModal()">Tutup</button>');
};
function exAd(){
  var t=dayKey(); if(ME.adDay!==t){ME.adDay=t;ME.adN=0}
  if((ME.adN||0)>=10) return alert('Batas iklan hari ini 10x. Besok lagi ya!');
  if(Date.now()-(ME.adLast||0)<20000) return alert('Tunggu 20 detik sebelum iklan berikutnya');
  closeModal();
  var o=document.createElement('div');o.id='exAd';
  o.innerHTML='<div class="exLogo">ROXBOX</div><div class="exHero"><i class="h"></i><i class="b"></i><i class="l"></i></div><div class="exSl" id="exSl"></div><button class="btn green" id="exAdBtn" disabled style="opacity:.5;padding:12px 26px;font-size:16px">Tunggu 8…</button>';
  document.body.appendChild(o);
  var sl=['Buat game sendiri! 🛠','Main bareng teman! 👥','Dandani avatarmu! 🧢','Kumpulkan Roxut! ⬡'],i=0,n=8;
  $('exSl').textContent=sl[0];
  var tm=setInterval(function(){
    n--; if(n%2===0){i=(i+1)%sl.length;$('exSl').textContent=sl[i]}
    var b=$('exAdBtn'); if(!b){clearInterval(tm);return}
    if(n>0){b.textContent='Tunggu '+n+'…';return}
    clearInterval(tm);b.disabled=false;b.style.opacity=1;b.textContent='Ambil +50 Roxut';
    b.onclick=function(){
      o.remove();ME.rox+=50;ME.adN=(ME.adN||0)+1;ME.adLast=Date.now();
      db.ref('users/'+ME.uid).update({rox:ME.rox,adDay:ME.adDay,adN:ME.adN});
      updateUI();exToast('+50 Roxut! 🎉');
    };
  },1000);
}

// -- kasih Roxut ke teman (tanpa ngetik nama)
function exGiftListen(){
  if(EX.gl) return; EX.gl=true;
  db.ref('gifts/'+ME.uid).on('child_added',function(s){
    var g=s.val()||{},a=Math.floor(+g.amt)||0; s.ref.remove();
    if(a<=0) return;
    ME.rox+=a; saveRox(); exToast('🎁 '+(g.from||'Seseorang')+' memberi '+a+' Roxut!');
  });
}
function exGift(uid,name){
  openModal('<h3 style="margin:0 0 8px">🎁 Kasih Roxut ke '+esc(name)+'</h3><div class="muted" style="margin-bottom:6px">Saldo kamu: '+ME.rox+'</div><div class="row" style="margin-bottom:8px">'+[10,50,100].map(function(a){return '<button class="btn gray sm" style="flex:1" onclick="$(\'gAmt\').value='+a+'">'+a+'</button>'}).join('')+'</div><input id="gAmt" type="number" value="10" style="width:100%;margin-bottom:8px"><button class="btn green" style="width:100%" onclick="exSend(\''+uid+'\',\''+esc(name)+'\')">Kirim</button>');
}
function exSend(uid,name){
  var a=Math.floor(+$('gAmt').value);
  if(!(a>0)) return alert('Isi jumlah');
  if(a>ME.rox) return alert('Roxut kamu kurang');
  ME.rox-=a; saveRox();
  db.ref('gifts/'+uid).push({from:ME.nick||ME.name,amt:a,ts:Date.now()})
    .then(function(){closeModal();exToast('Terkirim '+a+' Roxut ke '+name+' 🎁')})
    .catch(function(e){ME.rox+=a;saveRox();alert('Gagal kirim: '+e.message)});
}
renderFriends=function(){
  var h='';
  for(var k in ME.friends) h+='<div class="between card" style="margin:4px 0"><span>👤 '+esc(ME.friends[k])+'</span><span class="row"><button class="btn gold sm" onclick="exGift(\''+k+'\',\''+esc(ME.friends[k])+'\')">🎁</button><button class="btn red sm" onclick="delFriend(\''+k+'\')">✖</button></span></div>';
  $('friendList').innerHTML=h||'<div class="muted">Belum ada teman</div>';
};
renderHomeFriends=function(){
  var h='';
  for(var k in ME.friends){var n=ME.friends[k];h+='<div class="f-circle" onclick="exGift(\''+k+'\',\''+esc(n)+'\')"><div class="f-ava">'+esc(n.charAt(0).toUpperCase())+'</div><div class="f-name">'+esc(n)+'</div></div>'}
  $('homeFriends').innerHTML=h||'<div class="muted">Tambah teman di tab Chat</div>';
};

// -- cari orang random
function exFind(){
  var L=$('exPeople');L.innerHTML='<div class="muted">Mencari…</div>';
  db.ref('names').limitToLast(60).once('value').then(function(s){
    var v=s.val()||{},a=[];
    for(var n in v){ if(v[n]===ME.uid||ME.friends[v[n]]) continue; a.push({id:v[n],n:n}); }
    a.sort(function(){return Math.random()-.5}); a=a.slice(0,8);
    L.innerHTML=a.map(function(p){return '<div class="between card" style="margin:4px 0"><span>👤 '+esc(p.n)+'</span><span class="row"><button class="btn blue sm" onclick="exAdd(\''+p.id+'\',\''+esc(p.n)+'\')">➕</button><button class="btn gold sm" onclick="exGift(\''+p.id+'\',\''+esc(p.n)+'\')">🎁</button></span></div>'}).join('')||'<div class="muted">Belum ada orang lain</div>';
  }).catch(function(e){L.innerHTML='<div class="muted">'+esc(e.message)+'</div>'});
}
function exAdd(uid,name){
  ME.friends[uid]=name; db.ref('users/'+ME.uid+'/friends/'+uid).set(name);
  updateUI(); renderFriends(); exToast('Teman ditambahkan: '+name);
}

// -- promosi hanya untuk pembuat game, server minimal 3 pemain
promoteGame=function(){
  if(!CUR) return;
  if(CUR.demo||CUR.cid!==ME.uid) return alert('Hanya pembuat game yang bisa promosi 🚀');
  if(ME.rox<10) return alert('Roxut kurang (butuh 10)');
  ME.rox-=10; saveRox();
  CUR.visits=(CUR.visits||0)+50;
  db.ref('games/'+CUR.id+'/visits').transaction(function(v){return (v||0)+50});
  fillDetail(); renderGames(); exToast('🚀 Game dipromosikan! +50 kunjungan');
};
findServer=function(){ if(!CUR) return; CUR.active=3+Math.floor(Math.random()*20); fillDetail(); exToast('Server ditemukan: '+CUR.active+' pemain'); };
var _exFill=fillDetail;
fillDetail=function(){
  _exFill();
  var b=document.querySelector('#vDetail button[onclick="promoteGame()"]');
  if(b) b.style.display=(CUR&&CUR.cid===ME.uid)?'':'none';
};

// -- mode HP tidur (layar penuh + kunci landscape)
function exLand(){
  var el=document.documentElement;
  if(!document.fullscreenElement){
    (el.requestFullscreen?el.requestFullscreen():Promise.reject()).then(function(){
      if(screen.orientation&&screen.orientation.lock) return screen.orientation.lock('landscape');
    }).catch(function(){exToast('Browser tidak bisa kunci layar. Matikan kunci rotasi lalu putar HP.')});
  }else{
    try{screen.orientation.unlock()}catch(e){}
    document.exitFullscreen();
  }
}

// -- bot pemain di server (simulasi, bukan multiplayer asli)
var EX_NAMES=['Budi','Sari','Rafi','Dina','Kevin','Mira','Zaki','Lala','Bima','Nanda'];
var EX_SAY=['halo semua!','ayo main bareng','mapnya keren','gg','ada yang mau jadi teman?','lompat lompat 😆'];
function exTag(nm){
  var c=document.createElement('canvas');c.width=256;c.height=64;var x=c.getContext('2d');
  x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,8,256,48);
  x.font='bold 30px Arial';x.textAlign='center';x.fillStyle='#fff';x.fillText(nm,128,44);
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));
  s.scale.set(4,1,1);s.position.y=4.3;return s;
}
function exGround(x,z,y0){
  var best=0;
  for(var i=0;i<RT.parts.length;i++){
    var r=RT.parts[i];if(!r.cc||!r.alive)continue;var h=r.h;
    if(x>r.x-h.x&&x<r.x+h.x&&z>r.z-h.z&&z<r.z+h.z){var top=r.y+h.y;if(top<=y0+1.6&&top>best)best=top}
  }
  return best;
}
var _exSG=startGame;
startGame=function(g){_exSG(g);exBots(g)};
function exBots(g){
  EX.bots=[];cancelAnimationFrame(EX.raf);
  if(g.id==='__test'||!W.sc) return;
  var n=Math.min(10,g.active||0);
  for(var i=0;i<n;i++){
    var nm=exRp(EX_NAMES)+Math.floor(exRnd(1,99));
    var ch=buildChar({skin:exRp(AV_SKIN),shirt:exRp(AV_CLOTH),pants:exRp(AV_CLOTH)});
    ch.add(exTag(nm));
    var x=W.spawn.x+exRnd(-12,12),z=W.spawn.z+exRnd(-12,12),y=exGround(x,z,W.spawn.y+1);
    ch.position.set(x,y,z);W.sc.add(ch);
    EX.bots.push({n:nm,ch:ch,x:x,y:y,z:z,tx:x,tz:z,w:exRnd(0,3),o:exRnd(0,6)});
  }
  EX.last=performance.now();EX.chat=10;EX.raf=requestAnimationFrame(exBotLoop);
}
function exBotLoop(now){
  if(!W.on||!W.sc||!EX.bots.length) return;
  EX.raf=requestAnimationFrame(exBotLoop);
  var dt=Math.min((now-EX.last)/1000,.05);EX.last=now;EX.t+=dt;EX.chat-=dt;
  if(EX.chat<0){EX.chat=exRnd(15,40);addChat(exRp(EX.bots).n,exRp(EX_SAY))}
  EX.bots.forEach(function(b){
    var u=b.ch.userData,mv=false;b.w-=dt;
    if(b.w<=0){
      var dx=b.tx-b.x,dz=b.tz-b.z,d=Math.sqrt(dx*dx+dz*dz);
      if(d<.7){b.w=exRnd(1,4);b.tx=W.spawn.x+exRnd(-18,18);b.tz=W.spawn.z+exRnd(-18,18)}
      else{
        var nx=b.x+dx/d*6*dt,nz=b.z+dz/d*6*dt,ny=exGround(nx,nz,b.y);
        if(ny-b.y>1.6){b.tx=b.x+exRnd(-15,15);b.tz=b.z+exRnd(-15,15);b.w=.3}
        else{b.x=nx;b.z=nz;b.y+=(ny-b.y)*Math.min(1,dt*12);b.ch.rotation.y=Math.atan2(dx,dz);mv=true}
      }
    }
    b.ch.position.set(b.x,b.y,b.z);
    var sw=mv?Math.sin(EX.t*12+b.o)*.9:0,k=Math.min(1,dt*12);
    u.lL.rotation.x+=(sw-u.lL.rotation.x)*k;u.lR.rotation.x+=(-sw-u.lR.rotation.x)*k;
    u.aL.rotation.x+=(-sw-u.aL.rotation.x)*k;u.aR.rotation.x+=(sw-u.aR.rotation.x)*k;
  });
}

// -- outline karakter (garis hitam tipis biar lucu)
var EX_OL=null;
function exOutline(root){
  if(!EX_OL) EX_OL=new THREE.MeshBasicMaterial({color:0x111111,side:THREE.BackSide});
  var list=[];
  root.traverse(function(o){ if(o.isMesh&&o.geometry&&o.geometry.type==='BoxGeometry'&&!o.userData.ol&&!o.userData.isOl) list.push(o); });
  list.forEach(function(m){
    var p=m.geometry.parameters;
    if(p.width<.3||p.height<.3||p.depth<.1) return;
    var o=new THREE.Mesh(m.geometry,EX_OL);
    o.scale.set((p.width+.1)/p.width,(p.height+.1)/p.height,(p.depth+.1)/p.depth);
    o.userData.isOl=true;m.userData.ol=true;m.add(o);
  });
}
var _exBC=buildChar;
buildChar=function(c){var g=_exBC(c);exOutline(g);return g};
var _exAI=applyItems;
applyItems=function(ch,av){_exAI(ch,av);exOutline(ch)};

// -- CSS + tombol tambahan (jalan sekali saat file dimuat)
(function(){
  var st=document.createElement('style');
  st.textContent='#exAd{position:fixed;inset:0;z-index:650;background:linear-gradient(160deg,#0b1e3d,#1a0b3d,#0b3d3a);background-size:300% 300%;animation:exBg 6s ease infinite;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:20px}@keyframes exBg{0%,100%{background-position:0 0}50%{background-position:100% 100%}}.exLogo{font-size:40px;font-weight:900;letter-spacing:4px;color:#8ff3ff;text-shadow:0 0 14px #2f6bff}.exHero{position:relative;width:60px;height:110px;margin:34px auto;animation:exHop 1s ease-in-out infinite;transform-origin:bottom}.exHero i{position:absolute;display:block;border:3px solid #111}.exHero .h{left:12px;top:0;width:36px;height:36px;background:#f1c27d}.exHero .b{left:8px;top:36px;width:44px;height:38px;background:#ee88dd}.exHero .l{left:8px;top:74px;width:44px;height:32px;background:#2d49c8}@keyframes exHop{0%,100%{transform:scale(1.2,.8)}40%{transform:translateY(-60px) scale(.85,1.2)}70%{transform:translateY(0) scale(1.25,.75)}}.exSl{font-size:18px;min-height:26px;margin-bottom:22px}';
  document.head.appendChild(st);
  var pill=$('rx').parentNode;pill.style.cursor='pointer';pill.onclick=function(){openRoxutModal()};
  var pl=document.createElement('b');pl.textContent=' ＋';pl.style.color='#18a957';pill.appendChild(pl);
  var gt=$('gTop'),b=document.createElement('button');b.className='btn gray sm';b.textContent='📱 Tidur';b.onclick=exLand;gt.insertBefore(b,gt.children[1]);
  var d=document.createElement('div');d.className='card';
  d.innerHTML='<h3 style="margin:0 0 8px">🎲 Cari Orang</h3><button class="btn green sm" onclick="exFind()">Cari Random</button><div id="exPeople" style="margin-top:8px"></div>';
  $('vChat').appendChild(d);
})();
