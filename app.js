const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let app,auth,db,currentUser=null,userData=null;
let tabNow="home",adT=null,inGame=0;
let onlinePlayers={},friendsData={},pendingReqs={};

const ITEMS=[
 {id:"rambut",n:"Rambut",p:20},{id:"topi",n:"Topi",p:30},{id:"tanduk",n:"Tanduk",p:40},
 {id:"kacamata",n:"Kacamata",p:25},{id:"sayap",n:"Sayap",p:80},{id:"tas",n:"Tas",p:50},
 {id:"jubah",n:"Jubah",p:60},{id:"mahkota",n:"Mahkota",p:100},{id:"berlian",n:"Berlian 💎",p:150},
 {id:"baju1",n:"Baju Pink",p:35,shirt:1},{id:"baju2",n:"Baju Hijau",p:35,shirt:1}
];

function say(t){const m=$("msg");m.textContent=t;m.style.display="block";clearTimeout(window._mt);window._mt=setTimeout(()=>m.style.display="none",2800)}

// Login pakai NAMA (diubah jadi email internal)
const toEmail=n=>n.toLowerCase().replace(/[^a-z0-9]/g,"")+"@roxbox.app";

function initFirebase(){
 app=firebase.initializeApp(firebaseConfig);
 auth=firebase.auth();db=firebase.database();
 auth.onAuthStateChanged(async u=>{
  if(u){currentUser=u;await loadUserData();$("loginScreen").classList.add("hide");initAfterLogin();}
  else{currentUser=null;$("loginScreen").classList.remove("hide");}
 });
}
function showAuth(t){
 $("tabLogin").classList.toggle("on",t==="login");
 $("tabReg").classList.toggle("on",t==="reg");
 $("loginForm").classList.toggle("hide",t!=="login");
 $("regForm").classList.toggle("hide",t!=="reg");
}
async function doLogin(){
 const nm=$("liName").value.trim(),pw=$("liPass").value;
 if(!nm||!pw)return say("Isi nama & password");
 try{await auth.signInWithEmailAndPassword(toEmail(nm),pw)}
 catch(e){say("Gagal masuk: "+e.message)}
}
async function doRegister(){
 const nm=$("rgName").value.trim(),pw=$("rgPass").value,gd=$("rgGender").value;
 if(!nm||pw.length<6)return say("Nama & password min 6");
 try{
  const cred=await auth.createUserWithEmailAndPassword(toEmail(nm),pw);
  await db.ref("users/"+cred.user.uid).set({name:nm,gender:gd,rx:50,own:[],wear:[],accType:"email",created:Date.now()});
 }catch(e){say("Gagal daftar: "+e.message)}
}
async function doGuest(){
 try{
  const cred=await auth.signInAnonymously();
  const nm="Guest"+Math.floor(Math.random()*9999);
  await db.ref("users/"+cred.user.uid).set({name:nm,gender:"L",rx:30,own:[],wear:[],accType:"guest",created:Date.now()});
 }catch(e){say("Guest gagal: "+e.message)}
}
async function loadUserData(){
 const snap=await db.ref("users/"+currentUser.uid).get();
 if(snap.exists())userData=snap.val();
 else{userData={name:"Player",gender:"L",rx:0,own:[],wear:[],accType:currentUser.isAnonymous?"guest":"email"};await db.ref("users/"+currentUser.uid).set(userData)}
}
function saveUser(){if(currentUser)db.ref("users/"+currentUser.uid).update(userData)}
function initAfterLogin(){
 refresh();shop();loadFriends();startOnlineTracking("world");loop();
}
function refresh(){
 if(!userData)return;
 $("rx").textContent=userData.rx;$("nm").textContent=userData.name;
 $("bd").innerHTML=userData.accType==="guest"?'<span style="color:#ffb800">👤 Guest</span>':'<span style="color:var(--diamond)">💎 Terverifikasi</span>';
 $("accType").textContent=currentUser?(currentUser.email||"Akun Tamu"):"";
}
function tab(t){const L=["home","av","rx"];tabNow=t;
 L.forEach(i=>$("t_"+i).classList.toggle("hide",i!=t));
 document.querySelectorAll("#nav button").forEach((b,i)=>b.classList.toggle("on",L[i]==t));
}
function rename(){const v=$("ni").value.trim();if(v){userData.name=v;saveUser();refresh();$("ni").value=""}}

// Teman
async function addFriend(){
 const nm=$("friendName").value.trim();if(!nm)return say("Ketik nama teman");
 const snap=await db.ref("users").orderByChild("name").equalTo(nm).get();
 if(!snap.exists())return say("User tidak ditemukan");
 let tid=null;snap.forEach(c=>{if(c.key!==currentUser.uid)tid=c.key});
 if(!tid)return say("Itu nama kamu sendiri");
 await db.ref("friendRequests/"+tid+"/"+currentUser.uid).set({name:userData.name,ts:Date.now()});
 say("Permintaan dikirim ke "+nm);$("friendName").value="";
}
function loadFriends(){
 db.ref("friendRequests/"+currentUser.uid).on("value",s=>{pendingReqs=s.val()||{};renderNotif()});
 db.ref("friends/"+currentUser.uid).on("value",s=>{friendsData=s.val()||{};renderFriends()});
}
function renderNotif(){
 const el=$("notifList"),k=Object.keys(pendingReqs);
 if(!k.length){el.innerHTML="";return}
 el.innerHTML="<h4 style='color:var(--diamond)'>🔔 Permintaan</h4>"+k.map(uid=>{
  const r=pendingReqs[uid];
  return `<div class="friend-row"><span>${esc(r.name)}</span><span><button class="btn green" onclick="acceptFriend('${uid}','${esc(r.name)}')">✔</button> <button class="btn red" onclick="rejectFriend('${uid}')">✖</button></span></div>`;
 }).join("");
}
async function acceptFriend(uid,nm){
 await db.ref("friends/"+currentUser.uid+"/"+uid).set({name:nm});
 await db.ref("friends/"+uid+"/"+currentUser.uid).set({name:userData.name});
 await db.ref("friendRequests/"+currentUser.uid+"/"+uid).remove();
 say("Berteman dengan "+nm);
}
function rejectFriend(uid){db.ref("friendRequests/"+currentUser.uid+"/"+uid).remove()}
function renderFriends(){
 const el=$("friendList"),k=Object.keys(friendsData);
 if(!k.length){el.innerHTML="<small style='color:var(--muted)'>Belum ada teman.</small>";return}
 el.innerHTML=k.map(uid=>{
  const f=friendsData[uid];
  const on=onlinePlayers[uid]?`<span style="color:#00e676">● Online</span>`:`<span style="color:var(--muted)">○ Offline</span>`;
  return `<div class="friend-row"><span>${esc(f.name)}<br>${on}</span>${onlinePlayers[uid]?`<button class="btn green" onclick="joinFriend('${uid}')">Join</button>`:""}</div>`;
 }).join("");
}
function joinFriend(uid){if(!onlinePlayers[uid])return say("Teman offline");say("Join map teman...");startGame();}
function startOnlineTracking(mapId){
 db.ref("online/"+currentUser.uid).set({name:userData.name,map:mapId,ts:Date.now()});
 db.ref("online").on("value",s=>{onlinePlayers=s.val()||{};renderFriends()});
 window.addEventListener("beforeunload",()=>{db.ref("online/"+currentUser.uid).remove()});
}

// Avatar 2.5D (canvas, ringan, tanpa Three.js)
function drawAvatar(){
 const c=$("avc");if(!c)return;const x=c.getContext("2d");
 const w=userData.wear||[];
 const g=x.createLinearGradient(0,0,0,300);
 g.addColorStop(0,"#0d2b4e");g.addColorStop(1,"#050d18");
 x.fillStyle=g;x.fillRect(0,0,300,300);
 // badan
 const shirt=w.includes("baju1")?"#ff7ab8":w.includes("baju2")?"#3cb371":"#3a7bd5";
 x.fillStyle=w.includes("berlian")?"#8ff3ff":shirt;
 x.fillRect(110,120,80,100);
 // kepala
 x.fillStyle=userData.gender==="P"?"#ffd8c2":"#f5cd98";
 x.beginPath();x.arc(150,90,38,0,7);x.fill();
 // mata
 x.fillStyle="#000";x.beginPath();x.arc(138,85,4,0,7);x.arc(162,85,4,0,7);x.fill();
 x.beginPath();x.arc(150,100,8,0,Math.PI);x.stroke();
 // item
 if(w.includes("rambut")){x.fillStyle="#2a4bd8";x.fillRect(112,50,76,25);}
 if(w.includes("topi")){x.fillStyle="#dd2222";x.fillRect(110,48,80,15);x.fillRect(130,30,40,20);}
 if(w.includes("kacamata")){x.fillStyle="#111";x.fillRect(125,80,50,8);}
 if(w.includes("mahkota")){x.fillStyle="#ffd700";x.fillRect(120,42,60,14);x.fillRect(130,30,8,14);x.fillRect(146,30,8,14);x.fillRect(162,30,8,14);}
 if(w.includes("sayap")){x.fillStyle="#b04bff";x.beginPath();x.moveTo(110,140);x.lineTo(60,100);x.lineTo(80,180);x.fill();x.beginPath();x.moveTo(190,140);x.lineTo(240,100);x.lineTo(220,180);x.fill();}
 if(w.includes("berlian")){x.fillStyle="rgba(255,255,255,.6)";for(let i=0;i<8;i++){x.beginPath();x.arc(80+Math.random()*140,60+Math.random()*160,3,0,7);x.fill();}}
}
function shop(){
 $("shop").innerHTML=ITEMS.map(i=>{
  const o=(userData.own||[]).includes(i.id),w=(userData.wear||[]).includes(i.id);
  return `<div style="background:#122540;border:1px solid #1e3a5f;border-radius:10px;padding:8px;text-align:center;font-size:12px">${i.n}<br>${o?"✓":"⬡ "+i.p}<br><button class="btn" style="width:100%;margin-top:6px;padding:6px;font-size:12px" onclick="buy('${i.id}')">${w?"Lepas":o?"Pakai":"Beli"}</button></div>`;
 }).join("");drawAvatar();
}
function buy(id){
 const i=ITEMS.find(q=>q.id==id);
 userData.own=userData.own||[];userData.wear=userData.wear||[];
 if(!userData.own.includes(id)){
  if(userData.rx<i.p){say("Roxut kurang");return}
  userData.rx-=i.p;userData.own.push(id);
 }
 if(userData.wear.includes(id))userData.wear=userData.wear.filter(q=>q!=id);
 else{if(i.shirt)userData.wear=userData.wear.filter(q=>!ITEMS.find(z=>z.id==q).shirt);userData.wear.push(id)}
 saveUser();shop();
}
function watch(){
 let sec=10;$("ov").classList.remove("hide");$("cd").textContent="Sisa "+sec+" dtk";
 clearInterval(adT);adT=setInterval(()=>{
  sec--;$("cd").textContent="Sisa "+sec+" dtk";
  if(sec<=0){clearInterval(adT);$("ov").classList.add("hide");userData.rx+=10;saveUser();say("+10 Roxut!");}
 },1000);
}
function loop(){requestAnimationFrame(loop);if(tabNow==="av")drawAvatar();}

initFirebase();
