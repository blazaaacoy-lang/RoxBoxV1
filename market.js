function loadMarket(){
 const el=$("marketList");if(!el)return;
 el.innerHTML=`
  <div class="card" style="margin:0 0 10px">
   <h4 style="margin:0 0 6px;color:var(--diamond)">➕ Publish Tool (Script JS)</h4>
   <input id="toolName" placeholder="Nama Tool" style="width:100%;margin-bottom:6px">
   <input id="toolPrice" type="number" placeholder="Harga Roxut (misal 50)" style="width:100%;margin-bottom:6px">
   <textarea id="toolCode" placeholder="// Script JS tool lo&#10;alert('Topi berapi edan!');" style="width:100%;height:70px;font-family:monospace;font-size:12px;margin-bottom:6px"></textarea>
   <button class="btn green" style="width:100%" onclick="publishTool()">🚀 Publish Tool</button>
  </div>
  <div id="toolItems"><small class="small">Memuat tool...</small></div>`;
 db.ref("tools").on("value",s=>{
  const d=s.val()||{},keys=Object.keys(d);
  const box=$("toolItems");if(!box)return;
  if(!keys.length){box.innerHTML="<small class='small'>Belum ada tool dijual.</small>";return}
  box.innerHTML=keys.map(k=>{
   const t=d[k];
   const owned=(userData.tools||[]).includes(k);
   return `<div class="friend-row" style="flex-direction:column;align-items:stretch;gap:6px">
    <div><b style="color:var(--diamond)">${esc(t.name)}</b> <span class="small">oleh ${esc(t.creatorName||"Anon")}</span></div>
    <div class="small">Harga: ⬡ ${t.price} Roxut · Terjual: ${t.sales||0}x</div>
    <div class="small" style="font-family:monospace;background:#0a1525;padding:6px;border-radius:6px;overflow-x:auto;white-space:pre">${esc((t.code||"").slice(0,80))}${(t.code||"").length>80?"...":""}</div>
    <div><button class="btn ${owned?"green":"gold"} sm" onclick="${owned?`useTool('${k}')`:`buyTool('${k}',${t.price},'${t.creator}')`}">${owned?"▶ Pakai":"🛒 Beli"}</button></div>
   </div>`;
  }).join("");
 });
}
function publishTool(){
 const nm=$("toolName").value.trim(),pr=parseInt($("toolPrice").value)||10,cd=$("toolCode").value.trim();
 if(!nm||!cd)return say("Isi nama & script tool");
 if(pr<1)return say("Harga minimal 1 Roxut");
 const tid="t"+Date.now();
 db.ref("tools/"+tid).set({
  name:nm,price:pr,code:cd,creator:currentUser.uid,
  creatorName:userData.name,sales:0,ts:Date.now()
 }).then(()=>{
  say("Tool dipublish ke market!");
  $("toolName").value="";$("toolPrice").value="";$("toolCode").value="";
 });
}
function buyTool(id,price,creator){
 if(userData.rx<price)return say("Roxut kurang buat beli tool ini");
 userData.rx-=price;
 userData.tools=userData.tools||[];
 userData.tools.push(id);
 saveUser();refresh();
 // transfer Roxut ke penjual
 if(creator&&creator!==currentUser.uid){
  db.ref("users/"+creator+"/rx").transaction(v=>(v||0)+price);
 }
 db.ref("tools/"+id+"/sales").transaction(v=>(v||0)+1);
 say("Tool berhasil dibeli! Roxut terkirim ke penjual.");
}
function useTool(id){
 db.ref("tools/"+id).once("value").then(s=>{
  const t=s.val();if(!t)return say("Tool tidak ada");
  try{
   // jalankan script tool di halaman (sandbox sederhana)
   const fn=new Function("userData","say",t.code);
   fn(userData,say);
   say("Tool '"+t.name+"' dijalankan!");
  }catch(e){say("Error tool: "+e.message)}
 });
                                  }
