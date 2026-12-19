// ===== app.js RoxBox v3 (lengkap) =====
var db, auth, ME=null, GAMES=[], CUR=null, curView='home', busy=false, adT=null;
var DEMO=[
  {id:'demo1',name:'Obby Pelangi',desc:'Lompat sampai garis finish!',creator:'RoxBox',visits:1200,active:12,rating:92,demo:true},
  {id:'demo2',name:'Kota Santai',desc:'Jalan-jalan dan ngobrol.',creator:'RoxBox',visits:800,active:7,rating:88,demo:true},
  {id:'demo3',name:'Lari Lava',desc:'Hindari lava yang naik.',creator:'RoxBox',visits:500,active:4,rating:85,demo:true}
];

function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

try{
  if(!firebase.apps.length && typeof firebaseConfig!=='undefined') firebase.initializeApp(firebaseConfig);
  auth=firebase.auth(); db=firebase.database();
}catch(e){alert('Firebase error: '+e.message)}

function showAuth(t){
  $('loginForm').classList.toggle('hide',t!=='login');
  $('regForm').classList.toggle('hide',t!=='reg');
  $('tabLogin').classList.toggle('on',t==='login');
  $('tabReg').classList.toggle('on',t==='reg');
}
function cleanName(n){return String(n||'').trim().toLowerCase().replace(/[^a-z0-9_]/g,'')}
function toEmail(n){return cleanName(n)+'@roxbox.app'}
function errMsg(e){
  var c=e.code||'';
  if(c.indexOf('wrong-password')>-1||c.indexOf('user-not-found')>-1||c.indexOf('invalid-credential')>-1) return 'Nama atau password salah';
  if(c.indexOf('email-already')>-1) return 'Nama sudah dipakai';
  if(c.indexOf('unauthorized-domain')>-1) return 'Domain belum didaftarkan di Firebase (Authorized domains)';
  if(c.indexOf('operation-not-allowed')>-1) return 'Metode login ini belum diaktifkan di Firebase';
  return e.message||'Error';
}
function doLogin(){
  var n=cleanName($('liName').value), p=$('liPass').value;
  if(!n||!p) return alert('Isi nama dan password');
  auth.signInWithEmailAndPassword(toEmail(n),p).catch(function(e){alert(errMsg(e))});
}
function doRegister(){
  var n=cleanName($('rgName').value), p=$('rgPass').value, g=$('rgGender').value;
  if(n.length<3) return alert('Nama minimal 3 karakter (a-z, 0-9, _)');
  if(p.length<6) return alert('Password minimal 6');
  busy=true;
  auth.createUserWithEmailAndPassword(toEmail(n),p).then(function(c){
    var u={name:n,gender:g,rox:100,avatar:{skin:'#f1c27d',shirt:'#2f6bff',pants:'#3b3b4f'},verified:false,posture:'normal',rig:'R6'};
    return db.ref('users/'+c.user.uid).set(u).then(function(){
      return db.ref('names/'+n).set(c.user.uid);
    }).then(function(){busy=false;loadUser(c.user)});
  }).catch(function(e){busy=false;alert(errMsg(e))});
}
function doGuest(){
  auth.signInAnonymously().catch(function(e){alert(errMsg(e))});
}
function doLogout(){
  auth.signOut().then(function(){location.reload()});
}
if(auth) auth.onAuthStateChanged(function(u){ if(u&&!busy) loadUser(u); });

function loadUser(u){
  db.ref('users/'+u.uid).once('value').then(function(s){
    var d=s.val();
    if(!d){
      d={name:'guest'+Math.floor(1000+Math.random()*9000),gender:'L',rox:50,guest:true,
         avatar:{skin:'#f1c27d',shirt:'#2f6bff',pants:'#3b3b4f'}};
      db.ref('users/'+u.uid).set(d);
    }
    if(!d.avatar) d.avatar={skin:'#f1c27d',shirt:'#2f6bff',pants:'#3b3b4f'};
    if(!d.verified) d.verified=false;
    if(!d.posture) d.posture='normal';
    if(!d.rig) d.rig='R6';
    ME=d; ME.uid=u.uid; ME.friends=d.friends||{};
    if(!(ME.rox>=0)) ME.rox=0;
    enterApp();
  }).catch(function(e){alert('Gagal baca data: '+e.message)});
}
function enterApp(){
  $('loginScreen').classList.add('hide');
  ['topBar','main','nav'].forEach(function(i){$(i).classList.remove('hide')});
  updateUI(); loadGames(); go('home');
}
function updateUI(){
  var nm=ME.nick||ME.name;
  $('rx').textContent=ME.rox; $('drRx').textContent=ME.rox;
  $('drName').textContent=nm; $('drUser').textContent='@'+ME.name;
  $('drAva').textContent=nm.charAt(0).toUpperCase();
  var fc=Object.keys(ME.friends||{}).length;
  $('friendCountLabel').textContent=fc; $('drFriendCount').textContent=fc;
  renderHomeFriends();
}
function saveRox(){ db.ref('users/'+ME.uid+'/rox').set(ME.rox); updateUI(); }

function go(v){
  curView=v;
  ['home','detail','avatar','chat'].forEach(function(x){
    $('v'+x.charAt(0).toUpperCase()+x.slice(1)).classList.toggle('hide',x!==v);
  });
  $('playBar').classList.toggle('hide',v!=='detail');
  var t={home:'Teratas',detail:'Game',avatar:'Avatar',chat:'Teman'};
  $('topTitle').textContent=t[v];
  $('navHome').classList.toggle('on',v==='home'||v==='detail');
  $('navAv').classList.toggle('on',v==='avatar');
  $('navChat').classList.toggle('on',v==='chat');
  window.scrollTo(0,0);
  if(v==='avatar'&&typeof initAvatar==='function') initAvatar();
  if(v==='chat') renderFriends();
}
function toggleDrawer(){ $('drawer').classList.toggle('on'); }
function focusSearch(){ go('home'); if($('searchGame'))$('searchGame').focus(); }

function openModal(html){ $('modalBox').innerHTML=html; $('modal').classList.add('on'); }
function closeModal(){ $('modal').classList.remove('on'); }

function thumb(g){
  if(g.thumb) return g.thumb;
  var h=0,s=g.name||'';
  for(var i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))%360;
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="264" height="176"><rect width="264" height="176" fill="hsl('+h+',55%,35%)"/><text x="132" y="100" font-size="60" text-anchor="middle" opacity=".6">🎮</text></svg>';
  return 'data:image/svg+xml;utf8,'+encodeURIComponent(svg);
}
function gcard(g,full){
  var st=full?' style="width:100%"':'';
  var ist=full?' style="width:100%;height:96px"':'';
  return '<div class="gcard"'+st+' onclick="openGame(\''+g.id+'\')"><img'+ist+' src="'+esc(thumb(g))+'"><div class="gt">'+esc(g.name)+'</div><div class="gm">👁 '+(g.visits||0)+' · 👥 '+(g.active||0)+'</div></div>';
}
function loadGames(){
  db.ref('games').on('value',function(s){
    var v=s.val()||{};
    GAMES=DEMO.slice();
    for(var k in v){ var g=v[k]; g.id=k; GAMES.push(g); }
    renderGames();
    if(CUR&&curView==='detail'){ var f=findGame(CUR.id); if(f){CUR=f;fillDetail();} }
  });
}
function findGame(id){ for(var i=0;i<GAMES.length;i++) if(GAMES[i].id===id) return GAMES[i]; return null; }
function renderGames(){
  var q=($('searchGame').value||'').toLowerCase();
  var list=GAMES.filter(function(g){
    if(g.private && ME && g.creatorUid!==ME.uid) return false;
    return (g.name||'').toLowerCase().indexOf(q)>-1;
  });
  list.sort(function(a,b){return (b.visits||0)-(a.visits||0)});
  $('gameList').innerHTML=list.map(function(g){return gcard(g,true)}).join('')||'<div class="muted">Game tidak ditemukan</div>';
  var tr=GAMES.filter(function(g){return !g.private||(ME&&g.creatorUid===ME.uid)}).slice().sort(function(a,b){return (b.active||0)-(a.active||0)}).slice(0,10);
  $('trendRow').innerHTML=tr.map(function(g){return gcard(g,false)}).join('');
}

function openGame(id){ CUR=findGame(id); if(!CUR) return; fillDetail(); go('detail'); }
function fillDetail(){
  $('dThumb').src=thumb(CUR);
  $('dName').textContent=CUR.name;
  $('dCreator').textContent='oleh @'+(CUR.creator||'-');
  $('dRating').textContent='👍 '+(CUR.rating||90)+'%';
  $('dActive').textContent='👥 '+(CUR.active||0)+' aktif';
  $('dVisits').textContent='👁 '+(CUR.visits||0)+' kunjungan';
  $('dDesc').textContent=CUR.desc||'Belum ada deskripsi.';
}
function promoteGame(){
  if(!CUR) return;
  if(ME.rox<10) return alert('Roxut kurang (butuh 10)');
  ME.rox-=10; saveRox();
  CUR.visits=(CUR.visits||0)+50;
  if(!CUR.demo) db.ref('games/'+CUR.id+'/visits').transaction(function(v){return (v||0)+50});
  fillDetail(); renderGames();
}
function findServer(){
  if(!CUR) return;
  CUR.active=1+Math.floor(Math.random()*30);
  fillDetail();
}

function playSelected(){
  if(!CUR) return;
  var n=3;
  $('cd').textContent='Game mulai dalam '+n;
  $('ov').classList.add('on');
  clearInterval(adT);
  adT=setInterval(function(){
    n--;
    if(n<=0) skipAd(); else $('cd').textContent='Game mulai dalam '+n;
  },1000);
}
function skipAd(){
  clearInterval(adT);
  $('ov').classList.remove('on');
  if(!CUR) return;
  if(!CUR.demo) db.ref('games/'+CUR.id+'/visits').transaction(function(v){return (v||0)+1});
  if(typeof startGame==='function') startGame(CUR);
  else alert('world.js belum dibuat');
}

function openPublishModal(){
  openModal('<h3 style="margin:0 0 8px">🚀 Publish Game</h3>'+
    '<input id="pbName" placeholder="Nama game" style="width:100%;margin-bottom:8px">'+
    '<textarea id="pbDesc" placeholder="Deskripsi" style="width:100%;margin-bottom:8px"></textarea>'+
    '<input id="pbThumb" placeholder="Link gambar (boleh kosong)" style="width:100%;margin-bottom:8px">'+
    '<button class="btn green" style="width:100%" onclick="doPublish()">Publish</button>');
}
function doPublish(){
  var n=$('pbName').value.trim();
  if(!n) return alert('Isi nama game');
  var g={name:n,desc:$('pbDesc').value.trim(),thumb:$('pbThumb').value.trim(),
    creator:ME.name,cid:ME.uid,creatorUid:ME.uid,visits:0,active:0,rating:90,private:false,age:'Semua'};
  if(typeof stGetMap==='function') g.map=JSON.stringify(stGetMap());
  db.ref('games').push(g).then(function(){closeModal();alert('Game terpublish!')})
    .catch(function(e){alert(e.message)});
}

function addFriend(){
  var n=cleanName($('friendName').value);
  if(!n) return;
  if(n===ME.name) return alert('Itu kamu sendiri');
  db.ref('names/'+n).once('value').then(function(s){
    var uid=s.val();
    if(!uid) return alert('Pemain tidak ditemukan');
    ME.friends[uid]=n;
    return db.ref('users/'+ME.uid+'/friends/'+uid).set(n).then(function(){
      $('friendName').value=''; updateUI(); renderFriends();
    });
  }).catch(function(e){alert(e.message)});
}
function delFriend(uid){
  delete ME.friends[uid];
  db.ref('users/'+ME.uid+'/friends/'+uid).remove();
  updateUI(); renderFriends();
}
function renderFriends(){
  var h='';
  for(var k in ME.friends){
    h+='<div class="between card" style="margin:4px 0"><span>👤 '+esc(ME.friends[k])+'</span><button class="btn red sm" onclick="delFriend(\''+k+'\')">Hapus</button></div>';
  }
  $('friendList').innerHTML=h||'<div class="muted">Belum ada teman</div>';
}
function renderHomeFriends(){
  var h='';
  for(var k in ME.friends){
    var n=ME.friends[k];
    h+='<div class="f-circle"><div class="f-ava">'+esc(n.charAt(0).toUpperCase())+'</div><div class="f-name">'+esc(n)+'</div></div>';
  }
  $('homeFriends').innerHTML=h||'<div class="muted">Tambah teman di tab Chat</div>';
}

function openRoxutModal(){
  openModal('<h3 style="margin:0 0 8px">⬡ Roxut</h3><div class="muted" style="margin-bottom:8px">Saldo: '+ME.rox+'</div>'+
    '<button class="btn gold" style="width:100%" onclick="claimRox()">Klaim +100 Roxut gratis</button>');
}
function claimRox(){ ME.rox+=100; saveRox(); closeModal(); }
function openProfileModal(){
  toggleDrawer();
  openModal('<h3 style="margin:0 0 8px">👤 Edit Profil</h3>'+
    '<input id="pfNick" placeholder="Nama tampilan" value="'+esc(ME.nick||ME.name)+'" style="width:100%;margin-bottom:8px">'+
    '<button class="btn blue" style="width:100%" onclick="saveProfile()">Simpan</button>');
}
function saveProfile(){
  var n=$('pfNick').value.trim();
  if(!n) return;
  ME.nick=n;
  db.ref('users/'+ME.uid+'/nick').set(n);
  updateUI(); closeModal();
}

function avTab(t){ var a=$('avTabMarket'),b=$('avTabCustom'); if(a&&b){a.classList.toggle('on',t==='market');b.classList.toggle('on',t==='custom')} }
function setSlot(s){ if(typeof window.stSetSlot==='function') window.stSetSlot(s); }
