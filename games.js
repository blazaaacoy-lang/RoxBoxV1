let selectedGameId=null, selectedServerId="main", gamesCache={};

function resizeImg(file,cb){
 const r=new FileReader();
 r.onload=()=>{
  const img=new Image();
  img.onload=()=>{
   const c=document.createElement("canvas");
   c.width=320;c.height=180;
   const x=c.getContext("2d");
   x.drawImage(img,0,0,320,180);
   cb(c.toDataURL("image/jpeg",.7));
  };
  img.src=r.result;
 };
 r.readAsDataURL(file);
}

function renderGames(){
 db.ref("games").once("value").then(s=>{
  gamesCache=s.val()||{};
  const q=($("searchGame")?.value||"").toLowerCase();
  const keys=Object.keys(gamesCache).filter(k=>{
   const g=gamesCache[k];
   return !q || (g.name||"").toLowerCase().includes(q) || (g.creatorName||"").toLowerCase().includes(q);
  }).sort((a,b)=>(gamesCache[b].visits||0)-(gamesCache[a].visits||0));
  const el=$("gameList");if(!el)return;
  if(!keys.length){
   el.innerHTML="<small class='small'>Belum ada game. Klik Publish Game buat bikin!</small>";
   return;
  }
  el.innerHTML=keys.map(k=>{
   const g=gamesCache[k];
   const th=g.thumb||"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='180'%3E%3Crect width='320' height='180' fill='%230d2b4e'/%3E%3Ctext x='160' y='95' fill='%238ff3ff' font-size='20' text-anchor='middle'%3ERoxBox%3C/text%3E%3C/svg%3E";
   const dt=new Date(g.created||Date.now()).toLocaleDateString("id-ID");
   return `<div class="game-card" onclick="openGameDetail('${k}')">
    <img src="${th}">
    <div class="info">
     <div class="ttl">${esc(g.name||"Untitled")}</div>
     <div class="small">👤 ${esc(g.creatorName||"Anon")}</div>
     <div class="small">👁 ${g.visits||0} · ${dt}</div>
    </div></div>`;
  }).join("");
 });
}

function openGameDetail(gid){
 selectedGameId=gid;
 db.ref("games/"+gid).once("value").then(s=>{
  const g=s.val();if(!g)return say("Game tidak ditemukan");
  $("dThumb").src=g.thumb||"";
  $("dName").textContent=g.name||"Untitled";
  $("dCreator").innerHTML="👤 "+esc(g.creatorName||"Anon")+(g.creatorVerified?' <span class="verified">✔</span>':"");
  $("dDate").textContent="📅 Dibuat: "+new Date(g.created||Date.now()).toLocaleString("id-ID");
  $("dVisit").textContent="👁 "+(g.visits||0)+" kali dimainkan";
  $("dDesc").textContent=g.desc||"Tidak ada deskripsi.";
  tab("detail");
 });
}

function openPublish(){
 tab("studio");
 setTimeout(()=>{const el=$("pubName");if(el){el.scrollIntoView({behavior:"smooth"});el.focus();say("Isi data game di bawah lalu tap Publish");}},300);
}

function publishGame(){
 const nm=$("pubName").value.trim(),desc=$("pubDesc").value.trim(),f=$("pubThumb").files[0];
 if(!nm)return say("Isi nama game");
 const finish=thumb=>{
  const gid="g"+Date.now();
  const data={
   name:nm,desc:desc,thumb:thumb||"",creator:currentUser.uid,
   creatorName:userData.name,creatorVerified:!!userData.verified,
   created:Date.now(),visits:0,servers:{main:{players:1,created:Date.now()}}
  };
  db.ref("games/"+gid).set(data).then(()=>{
   say("Game dipublish!");
   $("pubName").value="";$("pubDesc").value="";
   if($("pubThumb"))$("pubThumb").value="";
   renderGames();
  });
 };
 if(f)resizeImg(f,finish);else finish("");
}

function playSelected(){
 if(!selectedGameId)return say("Pilih game dulu");
 const g=gamesCache[selectedGameId];
 if(!g){
  db.ref("games/"+selectedGameId).once("value").then(s=>{
   const gd=s.val();if(gd){gamesCache[selectedGameId]=gd;findServer();}
  });
 }else findServer();
}

function findServer(){
 if(!selectedGameId)return say("Pilih game dulu");
 db.ref("games/"+selectedGameId).once("value").then(s=>{
  const g=s.val();if(!g)return say("Game tidak ada");
  const servers=g.servers||{main:{players:0,created:Date.now()}};
  const keys=Object.keys(servers);
  // cari server yang ada pemainnya
  let pick=keys.find(k=>(servers[k].players||0)>0)||keys[0]||"main";
  selectedServerId=pick;
  // increment visit & kasih Roxut ke pembuat
  db.ref("games/"+selectedGameId+"/visits").transaction(v=>(v||0)+1);
  if(g.creator&&g.creator!==currentUser.uid){
   db.ref("users/"+g.creator+"/rx").transaction(v=>(v||0)+1);
  }
  // cek centang biru kalau visits > 100
  db.ref("games/"+selectedGameId+"/visits").once("value").then(vs=>{
   const visits=vs.val()||0;
   if(g.creator&&visits>100){
    db.ref("users/"+g.creator+"/verified").set(true);
    db.ref("games/"+selectedGameId+"/creatorVerified").set(true);
   }
  });
  say("Masuk server "+pick);
  if(typeof enterGame==="function")enterGame(selectedGameId,pick);
 });
}

// Promosi: bayar Roxut -> bot beneran masuk ke server game
const PROMO_COST=150;
function promoteGame(){
 if(!selectedGameId)return say("Pilih game dulu");
 if(userData.rx<PROMO_COST)return say("Butuh "+PROMO_COST+" Roxut buat promosi");
 db.ref("games/"+selectedGameId).once("value").then(s=>{
  const g=s.val();if(!g)return say("Game tidak ada");
  userData.rx-=PROMO_COST;saveUser();refresh();
  const sid=selectedServerId||"main";
  const names=["Budi","Andi","Siti","Rina","Joko","Dewi","Agus","Tono","Lala","Raka"];
  const now=Date.now(),exp=now+120000; // bot hidup 2 menit
  const updates={};
  for(let i=0;i<6;i++){
   const bid="bot_"+now+"_"+i;
   updates["online/"+bid]={
    name:names[i%names.length]+"_"+Math.floor(Math.random()*99),
    game:selectedGameId,server:sid,
    x:(Math.random()-.5)*20,y:0,z:(Math.random()-.5)*20,
    rot:Math.random()*6,isBot:true,expires:exp
   };
  }
  updates["games/"+selectedGameId+"/visits"]=(g.visits||0)+20;
  updates["games/"+selectedGameId+"/servers/"+sid+"/players"]=(g.servers?.[sid]?.players||0)+6;
  db.ref().update(updates).then(()=>{
   say("🚀 Promosi! 6 bot masuk ke game selama 2 menit.");
   // kasih sedikit chat bot
   for(let i=0;i<3;i++){
    setTimeout(()=>{
     db.ref("chat/"+selectedGameId+"/"+sid).push({
      name:names[i%names.length],msg:["Wih rame!","Game keren!","Ayo main!","Mantap!"][i%4],ts:Date.now()
     });
    },1500*(i+1));
   }
  });
 });
   }
