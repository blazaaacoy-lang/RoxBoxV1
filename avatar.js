// ===== avatar.js RoxBox =====
var AV={ren:null,sc:null,cam:null,ch:null,run:false,rot:-0.5,mode:'custom',tab:'Avatar',mtab:'Kepala',hist:[],hi:-1,built:false,saveT:0,t:0};
var AV_SKIN=['#fddcc0','#f1c27d','#eecbab','#e0ac69','#c68642','#a9714b','#8d5524','#5c3a21','#ffe4b5','#ffd1dc','#c8e6c9','#b3e5fc'];
var AV_CLOTH=['#ee88dd','#e53935','#ff9800','#ffeb3b','#4caf50','#26a69a','#2f6bff','#3f51b5','#9c27b0','#795548','#ffffff','#212121'];

// -- helper kotak 3D
function avBox(g,w,h,d,c,x,y,z,rx,rz){
  var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:c}));
  m.position.set(x,y,z); if(rx)m.rotation.x=rx; if(rz)m.rotation.z=rz; g.add(m); return m;
}

// -- daftar item marketplace (s = slot, p = harga Roxut)
var AV_ITEMS=[
 {id:'cap',n:'Topi Merah',s:'Kepala',p:20,i:'🧢',b:function(g){avBox(g,1,.3,1,'#e53935',0,3.25,0);avBox(g,1,.08,.5,'#b71c1c',0,3.13,.7)}},
 {id:'tophat',n:'Topi Tinggi',s:'Kepala',p:40,i:'🎩',b:function(g){avBox(g,1.4,.08,1.4,'#212121',0,3.14,0);avBox(g,.85,.8,.85,'#212121',0,3.54,0);avBox(g,.87,.15,.87,'#e53935',0,3.25,0)}},
 {id:'crown',n:'Mahkota',s:'Kepala',p:100,i:'👑',b:function(g){avBox(g,1,.25,1,'#ffc107',0,3.22,0);[[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]].forEach(function(q){avBox(g,.18,.3,.18,'#ffd54f',q[0],3.5,q[1])})}},
 {id:'ears',n:'Telinga Kucing',s:'Kepala',p:30,i:'🐱',b:function(g){avBox(g,.3,.35,.15,'#fafafa',-.3,3.25,0,0,.3);avBox(g,.3,.35,.15,'#fafafa',.3,3.25,0,0,-.3)}},
 {id:'glass',n:'Kacamata',s:'Wajah',p:15,i:'👓',b:function(g){avBox(g,.9,.06,.05,'#111',0,2.7,.51);[-.22,.22].forEach(function(x){var m=avBox(g,.34,.26,.04,'#9be7ff',x,2.7,.5);m.material.transparent=true;m.material.opacity=.55})}},
 {id:'shades',n:'Kacamata Hitam',s:'Wajah',p:15,i:'🕶️',b:function(g){avBox(g,.9,.06,.05,'#111',0,2.7,.51);[-.22,.22].forEach(function(x){avBox(g,.38,.28,.04,'#111',x,2.7,.5)})}},
 {id:'mus',n:'Kumis',s:'Wajah',p:10,i:'👨',b:function(g){avBox(g,.5,.1,.05,'#4e342e',0,2.43,.5)}},
 {id:'mask',n:'Masker',s:'Wajah',p:25,i:'😷',b:function(g){avBox(g,.94,.4,.06,'#fafafa',0,2.35,.48)}},
 {id:'bag',n:'Ransel',s:'Belakang',p:40,i:'🎒',b:function(g){avBox(g,.9,1.1,.35,'#ff9800',0,1.7,-.48);avBox(g,.6,.4,.1,'#e65100',0,1.4,-.7)}},
 {id:'cape',n:'Jubah',s:'Belakang',p:60,i:'🦸',b:function(g){avBox(g,1.2,1.7,.06,'#d32f2f',0,1.45,-.36);avBox(g,1.2,.2,.5,'#b71c1c',0,2.3,-.1)}},
 {id:'wing',n:'Sayap',s:'Belakang',p:120,i:'🪽',b:function(g){[-1,1].forEach(function(k){avBox(g,.9,1.5,.1,'#ffffff',k*.7,2.0,-.5,0,-k*.45)})}},
 {id:'belt',n:'Sabuk',s:'Pinggang',p:15,i:'🥋',b:function(g){avBox(g,1.26,.2,.66,'#5d4037',0,1.12,0);avBox(g,.25,.2,.05,'#ffc107',0,1.12,.34)}},
 {id:'pouch',n:'Tas Pinggang',s:'Pinggang',p:25,i:'👝',b:function(g){avBox(g,.5,.4,.25,'#795548',.45,1.0,.42);avBox(g,.5,.1,.27,'#4e342e',.45,1.2,.42)}},
 {id:'tail',n:'Ekor Rubah',s:'Pinggang',p:50,i:'🦊',b:function(g){avBox(g,.35,.35,1.1,'#ff7043',0,1.0,-.85,.5);avBox(g,.36,.36,.3,'#fafafa',0,1.33,-1.46,.5)}}
];
function avItem(id){ for(var i=0;i<AV_ITEMS.length;i++) if(AV_ITEMS[i].id===id) return AV_ITEMS[i]; return null; }
function avDispose(o){ o.traverse(function(x){ if(x.geometry)x.geometry.dispose(); if(x.material)x.material.dispose(); }); }

// -- dipanggil world.js untuk memasang aksesori ke karakter
function applyItems(ch,av){
  var old=ch.getObjectByName('acc');
  if(old){ ch.remove(old); avDispose(old); }
  var g=new THREE.Group(); g.name='acc';
  var it=(av&&av.items)||{};
  for(var s in it){ var d=avItem(it[s]); if(d) d.b(g); }
  ch.add(g);
}

// -- data avatar pemain
function avData(){
  if(!ME.avatar||typeof ME.avatar!=='object') ME.avatar={};
  var a=ME.avatar,p=ME.gender==='P';
  if(!a.skin) a.skin='#eecbab';
  if(!a.shirt) a.shirt=p?'#ee88dd':'#2f6bff';
  if(!a.pants) a.pants=p?'#2d49c8':'#3b3b4f';
  if(!a.items) a.items={};
  if(!a.owned) a.owned=[];
  if(!a.outfits) a.outfits=[];
  return a;
}
function avSnap(){ var a=avData(); return JSON.stringify({skin:a.skin,shirt:a.shirt,pants:a.pants,items:a.items}); }
function avPush(){
  var s=avSnap(); if(s===AV.hist[AV.hi]) return;
  AV.hist=AV.hist.slice(0,AV.hi+1); AV.hist.push(s); AV.hi++;
  if(AV.hist.length>40){ AV.hist.shift(); AV.hi--; }
}
function avRestore(s){
  var d=JSON.parse(s),a=avData();
  a.skin=d.skin; a.shirt=d.shirt; a.pants=d.pants; a.items=d.items||{};
}
function avUndo(){ if(AV.hi<=0) return; AV.hi--; avRestore(AV.hist[AV.hi]); avRefresh(); avSaveSoon(); }
function avRedo(){ if(AV.hi>=AV.hist.length-1) return; AV.hi++; avRestore(AV.hist[AV.hi]); avRefresh(); avSaveSoon(); }
function avChange(fn){ fn(avData()); avPush(); avRefresh(); avSaveSoon(); }
function avSaveSoon(){
  clearTimeout(AV.saveT);
  AV.saveT=setTimeout(function(){
    try{ db.ref('users/'+ME.uid+'/avatar').set(JSON.parse(JSON.stringify(ME.avatar))).catch(function(){}); }catch(e){}
  },500);
}

// -- aksi: warna, beli, pakai, outfit
function avSet(k,c){ avChange(function(a){ a[k]=c; }); }
function avBuy(id){
  var it=avItem(id),a=avData();
  if(a.owned.indexOf(id)>-1){
    return avChange(function(a){ if(a.items[it.s]===id) delete a.items[it.s]; else a.items[it.s]=id; });
  }
  if(ME.rox<it.p) return alert('Roxut kurang! Butuh '+it.p);
  if(!confirm('Beli '+it.n+' seharga '+it.p+' Roxut?')) return;
  ME.rox-=it.p; saveRox();
  avChange(function(a){ a.owned.push(id); a.items[it.s]=id; });
}
function avSaveOutfit(){
  var a=avData();
  if(a.outfits.length>=8) return alert('Maksimal 8 gaya');
  avChange(function(a){
    a.outfits.push({n:'Gaya '+(a.outfits.length+1),skin:a.skin,shirt:a.shirt,pants:a.pants,items:JSON.parse(JSON.stringify(a.items))});
  });
}
function avLoadOutfit(i){
  avChange(function(a){
    var o=a.outfits[i]; if(!o) return;
    a.skin=o.skin; a.shirt=o.shirt; a.pants=o.pants; a.items={};
    for(var s in (o.items||{})) if(a.owned.indexOf(o.items[s])>-1) a.items[s]=o.items[s];
  });
}
function avDelOutfit(i,ev){
  ev.stopPropagation();
  avChange(function(a){ a.outfits.splice(i,1); });
}
function avRand(){
  function r(x){ return x[Math.floor(Math.random()*x.length)]; }
  avChange(function(a){ a.skin=r(AV_SKIN); a.shirt=r(AV_CLOTH); a.pants=r(AV_CLOTH); });
}
function avReset(){
  avChange(function(a){
    var p=ME.gender==='P';
    a.skin='#eecbab'; a.shirt=p?'#ee88dd':'#2f6bff'; a.pants=p?'#2d49c8':'#3b3b4f'; a.items={};
  });
}
function avStrip(){ avChange(function(a){ a.items={}; }); }

// -- tampilan: tab & mode
function avMode(m){
  AV.mode=m;
  $('vAvatar').classList.toggle('mk',m==='market');
  $('avM1').classList.toggle('on',m==='market');
  $('avM2').classList.toggle('on',m==='custom');
  avSheet(); $('avBody').scrollTop=0;
}
function avTab(t){
  if(AV.mode==='market') AV.mtab=t; else AV.tab=t;
  avSheet(); $('avBody').scrollTop=0;
}
function avTile(it){
  var a=avData(),own=a.owned.indexOf(it.id)>-1,on=a.items[it.s]===it.id;
  var sub=on?'Dipakai':own?'Dimiliki':'⬡ '+it.p;
  return '<div class="avItem" onclick="avBuy(\''+it.id+'\')"><div class="avTile'+(on?' on':'')+'">'+it.i+'</div><div class="avLb">'+it.n+'</div><div class="avPr'+(own?' own':'')+'">'+sub+'</div></div>';
}
function avSwatches(k,list){
  var a=avData(),h='<div class="avSwG">';
  list.forEach(function(c){
    h+='<div class="avSw'+(a[k]===c?' on':'')+'" style="background:'+c+'" onclick="avSet(\''+k+'\',\''+c+'\')"></div>';
  });
  return h+'</div>';
}
function avBodyHtml(cur){
  var a=avData(),h='<div class="avGrid">';
  if(AV.mode==='market'){
    AV_ITEMS.forEach(function(it){ if(it.s===cur) h+=avTile(it); });
    return h+'</div>';
  }
  if(cur==='Avatar'){
    h+='<div class="avItem" onclick="avSaveOutfit()"><div class="avTile plus">+</div><div class="avLb">Tambah/Edit</div></div>';
    a.outfits.forEach(function(o,i){
      h+='<div class="avItem" onclick="avLoadOutfit('+i+')"><div class="avTile" style="background:linear-gradient('+o.skin+' 0 30%,'+o.shirt+' 30% 65%,'+o.pants+' 65% 100%)"><span class="avX" onclick="avDelOutfit('+i+',event)">✕</span></div><div class="avLb">'+o.n+'</div></div>';
    });
    return h+'</div>';
  }
  if(cur==='Tubuh') return '<div class="avH">Warna Kulit</div>'+avSwatches('skin',AV_SKIN);
  if(cur==='Pakaian') return '<div class="avH">Baju</div>'+avSwatches('shirt',AV_CLOTH)+'<div class="avH">Celana</div>'+avSwatches('pants',AV_CLOTH);
  if(cur==='Aksesori'){
    var n=0;
    AV_ITEMS.forEach(function(it){ if(a.owned.indexOf(it.id)>-1){ h+=avTile(it); n++; } });
    if(!n) return '<div class="avEmpty">Belum punya aksesori.<br>Beli dulu di tab Marketplace.</div>';
    return h+'</div>';
  }
  h+='<div class="avItem" onclick="avRand()"><div class="avTile">🎲</div><div class="avLb">Acak Warna</div></div>';
  h+='<div class="avItem" onclick="avStrip()"><div class="avTile">🚫</div><div class="avLb">Lepas Aksesori</div></div>';
  h+='<div class="avItem" onclick="avReset()"><div class="avTile">♻️</div><div class="avLb">Reset</div></div>';
  return h+'</div>';
}
function avSheet(){
  var tabs=AV.mode==='market'?['Kepala','Wajah','Belakang','Pinggang']:['Avatar','Tubuh','Pakaian','Aksesori','Lainnya'];
  var cur=AV.mode==='market'?AV.mtab:AV.tab,h='';
  tabs.forEach(function(t){ h+='<button class="'+(t===cur?'on':'')+'" onclick="avTab(\''+t+'\')">'+t+'</button>'; });
  var tb=$('avTabs'),sl=tb.scrollLeft; tb.innerHTML=h; tb.scrollLeft=sl;
  $('avBody').innerHTML=avBodyHtml(cur);
}

// -- 3D: karakter, bayangan, loop
function avBuildChar(){
  var a=avData();
  if(AV.ch){ AV.sc.remove(AV.ch); avDispose(AV.ch); }
  AV.ch=buildChar(a); applyItems(AV.ch,a); AV.sc.add(AV.ch);
}
function avMini(){
  var a=avData(),m=$('avMini');
  m.style.setProperty('--sk',a.skin); m.style.setProperty('--sh',a.shirt);
}
function avRefresh(){
  avBuildChar(); avMini();
  $('avRox').textContent=ME.rox;
  $('avUndo').style.opacity=AV.hi>0?1:.3;
  $('avRedo').style.opacity=AV.hi<AV.hist.length-1?1:.3;
  avSheet();
}
function avResize(){
  if(!AV.ren) return;
  var s=$('avStage'),w=s.clientWidth,h=s.clientHeight;
  if(!w||!h) return;
  AV.ren.setSize(w,h,false);
  AV.cam.aspect=w/h; AV.cam.updateProjectionMatrix();
}
function avLoop(){
  if(typeof curView!=='undefined'&&curView!=='avatar'){ AV.run=false; return; }
  requestAnimationFrame(avLoop);
  AV.t+=0.016;
  if(AV.ch){
    AV.ch.rotation.y=AV.rot;
    AV.ch.position.y=Math.sin(AV.t*2)*0.04;
    var u=AV.ch.userData;
    if(u&&u.aL){ u.aL.rotation.x=Math.sin(AV.t*2)*0.05; u.aR.rotation.x=-Math.sin(AV.t*2)*0.05; }
  }
  avResize();
  AV.ren.render(AV.sc,AV.cam);
}

// -- bangun halaman (sekali), dipanggil app.js saat buka tab Avatar
var AV_CSS=
'#vAvatar{position:fixed;inset:0;z-index:160;display:flex;flex-direction:column;background:#dcdde2;color:#111}'+
'#vAvatar button{background:none;border:0;padding:0;color:#111;font-weight:bold;cursor:pointer;border-radius:0}'+
'#avStage{position:relative;flex:0 0 47%;background:linear-gradient(#dedfe3,#e9e9ed);overflow:hidden}'+
'.avBg i{position:absolute;bottom:0;background:linear-gradient(90deg,#d0d1d7,#ebebef 50%,#d0d1d7);opacity:.85}'+
'#avc{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}'+
'.avPill{position:absolute;background:rgba(255,255,255,.88);border-radius:28px;box-shadow:0 2px 10px rgba(0,0,0,.08);display:flex;align-items:center}'+
'#avBack{position:absolute;top:16px;left:12px;width:44px;height:44px;display:flex!important;align-items:center;justify-content:center}'+
'#avModes{top:14px;left:62px;padding:5px;gap:2px}'+
'#avModes button{padding:9px 14px;border-radius:20px;font-size:14px}'+
'#avModes button.on{background:#d9dbe1}'+
'#avCapL{left:14px;top:78px;width:58px;flex-direction:column;padding:8px 0;gap:8px}'+
'#avMini{--sk:#eecbab;--sh:#ee88dd;width:42px;height:42px;border-radius:50%;background:radial-gradient(circle,#7a5560,#4a3038);position:relative;overflow:hidden}'+
'#avMini .f{position:absolute;left:10px;top:7px;width:22px;height:20px;background:var(--sk)}'+
'#avMini .f:before,#avMini .f:after{content:"";position:absolute;top:7px;width:3px;height:4px;background:#111}'+
'#avMini .f:before{left:5px}#avMini .f:after{left:14px}'+
'#avMini .s{position:absolute;left:6px;top:28px;width:30px;height:16px;background:var(--sh)}'+
'#avMiniBtn{width:40px;height:40px;display:flex!important;align-items:center;justify-content:center}'+
'#avRoxP{right:14px;top:84px;padding:10px 18px;gap:8px;font-size:18px;font-weight:bold}'+
'#avCapU{left:14px;bottom:44px;padding:8px 10px;gap:6px}'+
'#avCapU button{width:48px;height:40px;display:flex!important;align-items:center;justify-content:center}'+
'#vAvatar.mk #avCapL,#vAvatar.mk #avCapU{display:none}'+
'#avSheet{flex:1;min-height:0;margin-top:-24px;position:relative;z-index:3;background:#f5f5f7;border-radius:24px 24px 0 0;display:flex;flex-direction:column}'+
'.avHandle{width:56px;height:6px;border-radius:3px;background:#c4c6cf;margin:12px auto 6px;flex:0 0 auto}'+
'#avTabs{display:flex;gap:26px;overflow-x:auto;padding:6px 22px 0;border-bottom:1px solid #dcdde2;flex:0 0 auto;scrollbar-width:none}'+
'#avTabs::-webkit-scrollbar{display:none}'+
'#avTabs button{font-size:17px;padding:10px 0 12px;color:#555;border-bottom:3px solid transparent;white-space:nowrap}'+
'#avTabs button.on{color:#111;border-bottom-color:#111}'+
'#avBody{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch}'+
'.avGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 12px;padding:14px 16px 40px}'+
'.avTile{position:relative;aspect-ratio:1;background:#e4e5ea;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:42px;border:3px solid transparent}'+
'.avTile.on{border-color:#2f6bff}'+
'.avTile.plus{font-size:44px;font-weight:bold}'+
'.avLb{font-size:13px;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.avPr{font-size:12px;color:#555;font-weight:bold;margin-top:2px}'+
'.avPr.own{color:#18a957}'+
'.avX{position:absolute;top:4px;right:6px;font-size:13px;color:#fff;text-shadow:0 0 3px #000;padding:2px}'+
'.avH{font-size:15px;font-weight:bold;padding:16px 18px 0}'+
'.avSwG{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:12px 18px 6px}'+
'.avSw{aspect-ratio:1;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #c4c6cf}'+
'.avSw.on{box-shadow:0 0 0 3px #2f6bff}'+
'.avEmpty{padding:40px 20px;text-align:center;color:#666;font-size:14px;line-height:1.6}';

var AV_HTML=
'<div id="avStage">'+
 '<div class="avBg"><i style="left:-4%;width:22%;height:62%"></i><i style="left:14%;width:18%;height:42%"></i><i style="left:28%;width:26%;height:76%"></i><i style="left:52%;width:20%;height:50%"></i><i style="left:66%;width:22%;height:82%"></i><i style="left:90%;width:16%;height:38%"></i></div>'+
 '<canvas id="avc"></canvas>'+
 '<button id="avBack" onclick="go(\'home\')"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button>'+
 '<div id="avModes" class="avPill"><button id="avM1" onclick="avMode(\'market\')">Marketplace</button><button id="avM2" class="on" onclick="avMode(\'custom\')">Kustomisasi</button></div>'+
 '<div id="avCapL" class="avPill"><div id="avMini"><div class="f"></div><div class="s"></div></div>'+
  '<button id="avMiniBtn" onclick="avTab(\'Tubuh\')"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="7" r="3"/><path d="M3 20c0-3.5 2.5-6 6-6M17 14v6M14 17h6"/></svg></button></div>'+
 '<div id="avRoxP" class="avPill"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.4" stroke-linejoin="round"><path d="M12 2l8.5 5v10L12 22l-8.5-5V7z"/><circle cx="12" cy="12" r="3"/></svg><span id="avRox">0</span></div>'+
 '<div id="avCapU" class="avPill"><button id="avUndo" onclick="avUndo()"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#888" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg></button><button id="avRedo" onclick="avRedo()"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#888" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/></svg></button></div>'+
'</div>'+
'<div id="avSheet"><div class="avHandle"></div><div id="avTabs"></div><div id="avBody"></div></div>';

function initAvatar(){
  if(!ME) return;
  avData();
  if(!AV.built){
    var st=document.createElement('style'); st.textContent=AV_CSS; document.head.appendChild(st);
    $('vAvatar').innerHTML=AV_HTML;
    AV.ren=new THREE.WebGLRenderer({canvas:$('avc'),antialias:true,alpha:true});
    AV.ren.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    AV.ren.setClearColor(0x000000,0);
    AV.sc=new THREE.Scene();
    AV.cam=new THREE.PerspectiveCamera(32,1,0.1,100);
    AV.cam.position.set(0,2.8,12.5); AV.cam.lookAt(0,1.6,0);
    if(typeof makeLights==='function') makeLights(AV.sc);
    else{ AV.sc.add(new THREE.HemisphereLight(0xffffff,0x667788,0.9)); }
    var sh=new THREE.Mesh(new THREE.CircleGeometry(2,36),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.22,depthWrite:false}));
    sh.rotation.x=-Math.PI/2; sh.position.y=0.01; AV.sc.add(sh);
    var cv=$('avc'),px=null;
    cv.addEventListener('pointerdown',function(e){ px=e.clientX; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove',function(e){ if(px===null) return; AV.rot+=(e.clientX-px)*0.012; px=e.clientX; });
    cv.addEventListener('pointerup',function(){ px=null; });
    cv.addEventListener('pointercancel',function(){ px=null; });
    window.addEventListener('resize',avResize);
    AV.built=true;
    AV.hist=[avSnap()]; AV.hi=0;
  }
  avResize(); avRefresh();
  if(!AV.run){ AV.run=true; requestAnimationFrame(avLoop); }
                                                                                                                }
