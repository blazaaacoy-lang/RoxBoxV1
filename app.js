const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let app,auth,db,currentUser=null,userData=null;
let tabNow="home",adT=null,adSkipped=false,inGame=0;
let onlinePlayers={},friendsData={},pendingReqs={};
let selectedGameId=null;

const toEmail=n=>n.toLowerCase().replace(/[^a-z0-9]/g,"")+"@roxbox.app";
function say(t){const m=$("msg");m.textContent=t;m.style.display="block";clearTimeout(window._mt);window._mt=setTimeout(()=>m.style.display="none",2800)}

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
  await db.ref("users/"+cred.user.uid).set({
   name:nm,gender:gd,rx:50,own:[],wear:[],bio:"",accType:"email",
   verified:false,created:Date.now()
  });
 }catch(e){say("Gagal daftar: "+e.message)}
}
async function doGuest(){
 try{
  const cred=await auth.signInAnonymously();
  const nm="Guest"+Math.floor(Math.random()*9999);
  await db.ref("users/"+cred.user.uid).set({
   name:nm,gender:"L",rx:30,own:[],wear:[],bio:"",accType:"guest",
   verified:false,created:Date.now()
  });
 }catch(e){say("Guest gagal: "+e.message)}
}
async function loadUserData(){
 const snap=await db.ref("users/"+currentUser.uid).get();
 if(snap.exists())userData=snap.val();
 else{
  userData={name:"Player",gender:"L",rx:0,own:[],wear:[],bio:"",
   accType:currentUser.isAnonymous?"guest":"email",verified:false};
  await db.ref("users/"+currentUser.uid).set(userData);
 }
 if(!userData.bio)userData.bio="";
}
function saveUser(){if(currentUser)db.ref("users/"+currentUser.uid).update(userData)}

function initAfterLogin(){
 refresh();loadFriends();loadMarket();loadCommunityItems();renderGames();
 if(typeof setupAvatar==="function")setupAvatar();
 loop();
}
function refresh(){
 if(!userData)return;
 $("rx").textContent=userData.rx;
 $("nm").innerHTML=esc(userData.name)+(userData.verified?' <span class="verified">✔</span>':"");
 $("bd").innerHTML=userData.accType==="guest"?'<span style="color:#ffb800">👤 Guest</span>':(userData.verified?'<span class="verified">💎 Terverifikasi</span>':'<span style="color:var(--diamond)">💎 Akun</span>');
 $("bioShow").textContent=userData.bio||"";
 $("accType").textContent=currentUser?(currentUser.email||"Akun Tamu"):"";
}
function tab(t){
 const L=["home","detail","av","rx","studio","market","prof"];
 tabNow=t;
 L.forEach(i=>{const el=$("t_"+i);if(el)el.classList.toggle("hide",i!=t)});
 document.querySelectorAll("#nav button").forEach((b,i)=>{
  const order=["home","av","rx","studio","market","prof"];
  b.classList.toggle("on",order[i]==t);
 });
 if(t==="av"&&typeof drawAvatar==="function")drawAvatar();
 if(t==="market")loadMarket();
 if(t==="studio"&&typeof initStudio==="function")initStudio();
}
function saveProfile(){
 const nm=$("profName").value.trim(),bio=$("profBio").value.trim();
 if(nm)userData.name=nm;
 userData.bio=bio;
 saveUser();refresh();say("Profil disimpan");
}
function loadProfileForm(){
 $("profName").value=userData.name||"";
 $("profBio").value=userData.bio||"";
}

// ===== TEMAN =====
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
  return `<div class="friend-row"><span>${esc(r.name)}</span><span><button class="btn green sm" onclick="acceptFriend('${uid}','${esc(r.name)}')">✔</button> <button class="btn red sm" onclick="rejectFriend('${uid}')">✖</button></span></div>`;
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
 if(!k.length){el.innerHTML="<small class='small'>Belum ada teman.</small>";return}
 el.innerHTML=k.map(uid=>{
  const f=friendsData[uid];
  const on=onlinePlayers[uid]?`<span style="color:#00e676">● Online</span>`:`<span class="small">○ Offline</span>`;
  return `<div class="friend-row"><span>${esc(f.name)}<br>${on}</span>${onlinePlayers[uid]?`<button class="btn green sm" onclick="joinFriend('${uid}')">Join</button>`:""}</div>`;
 }).join("");
}
function joinFriend(uid){
 if(!onlinePlayers[uid])return say("Teman offline");
 const gid=onlinePlayers[uid].game||"default";
 say("Join game teman...");
 if(typeof enterGame==="function")enterGame(gid);
}
function startOnlineTracking(gameId){
 db.ref("online/"+currentUser.uid).set({name:userData.name,game:gameId,ts:Date.now()});
 db.ref("online").on("value",s=>{onlinePlayers=s.val()||{};renderFriends()});
 window.addEventListener("beforeunload",()=>{db.ref("online/"+currentUser.uid).remove()});
}

// ===== IKLAN & ROXUT =====
let adIndex=0;
function watchAd(){
 const want=parseInt($("rxWant").value)||10;
 if(want<1)return say("Minimal 1 Roxut");
 const sec=Math.max(5,want); // 1 Roxut ≈ 1 detik (bisa diubah)
 adSkipped=false;
 db.ref("ads").once("value").then(snap=>{
  const ads=snap.val()?Object.values(snap.val()):[];
  const adv=$("adv");let url=null;
  if(ads.length){
   const a=ads[adIndex%ads.length];adIndex++;
   if(a&&a.url){url=a.url;adv.innerHTML=`<video id="vd" src="${url}" autoplay loop playsinline style="width:100%;max-height:60vh"></video>`;}
   else{adv.textContent="IKLAN ROXBOX";}
  }else{adv.textContent="IKLAN ROXBOX";}
  let t=sec;$("ov").classList.remove("hide");$("cd").textContent="Sisa "+t+" dtk";
  clearInterval(adT);
  adT=setInterval(()=>{
   t--;$("cd").textContent="Sisa "+t+" dtk";
   if(t<=0){
    clearInterval(adT);$("ov").classList.add("hide");adv.innerHTML="";
    if(!adSkipped){
     userData.rx+=want;saveUser();refresh();
     say("+"+want+" Roxut!");
    }else{say("Iklan di-skip. Gagal dapat Roxut.");}
   }
  },1000);
 });
}
function skipAd(){
 adSkipped=true;
 clearInterval(adT);$("ov").classList.add("hide");$("adv").innerHTML="";
 say("Iklan di-skip. Gagal dapat Roxut.");
}
function uploadAd(){
 const f=$("adFile").files[0];
 if(!f)return say("Pilih video dulu");
 if(f.size>5e6)return say("Video maksimal 5MB (biar cepat)");
 const r=new FileReader();
 r.onload=()=>{
  db.ref("ads").push({url:r.result,name:f.name,ts:Date.now()}).then(()=>{
   say("Iklan diupload!");
   loadAdList();
  });
 };
 r.readAsDataURL(f);
}
function loadAdList(){
 db.ref("ads").once("value").then(s=>{
  const d=s.val()||{};
  $("adList").innerHTML=Object.keys(d).map(k=>`<div class="small">🎬 ${esc(d[k].name||"iklan")} <button class="btn red sm" onclick="delAd('${k}')">Hapus</button></div>`).join("")||"<small class='small'>Belum ada iklan.</small>";
 });
}
function delAd(k){db.ref("ads/"+k).remove().then(loadAdList)}
