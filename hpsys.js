// ===== hpsys.js — bar HP + sistem damage + hotbar tool =====
(function(){
 const $=i=>document.getElementById(i);
 let HP=100, maxHP=100, hotbar=[null,null,null,null,null], activeSlot=0;

 // tambah bar HP + hotbar di UI game
 window.addEventListener("load",()=>{
  const gui=$("gameUI"); if(!gui) return;
  const hpWrap=document.createElement("div");
  hpWrap.id="hpWrap";
  hpWrap.style.cssText="position:absolute;top:8px;left:50%;transform:translateX(-50%);width:200px;height:16px;background:rgba(0,0,0,.55);border:2px solid #fff;border-radius:10px;overflow:hidden;pointer-events:none;z-index:50";
  hpWrap.innerHTML='<div id="hpFill" style="height:100%;width:100%;background:linear-gradient(90deg,#18a957,#00e676);transition:width .2s"></div>';
  gui.appendChild(hpWrap);

  const hb=document.createElement("div");
  hb.id="hotbar";
  hb.style.cssText="position:absolute;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:6px;pointer-events:auto;z-index:50";
  for(let i=0;i<5;i++){
   const b=document.createElement("button");
   b.textContent=(i+1);
   b.style.cssText="width:48px;height:48px;border-radius:10px;background:rgba(0,0,0,.55);border:2px solid #fff;color:#fff;font-weight:bold;font-size:14px;padding:0";
   b.onclick=()=>{ activeSlot=i; updateHB(); };
   hb.appendChild(b);
  }
  gui.appendChild(hb);
  updateHB();
 });

 function updateHB(){
  const hb=$("hotbar"); if(!hb) return;
  [...hb.children].forEach((b,i)=>{
   b.style.borderColor=(i===activeSlot)?"#2f6bff":"#fff";
   b.style.background=(i===activeSlot)?"rgba(47,107,255,.7)":"rgba(0,0,0,.55)";
  });
 }

 function updateHP(){
  const f=$("hpFill"); if(!f) return;
  f.style.width=Math.max(0,Math.min(100,(HP/maxHP)*100))+"%";
  f.style.background=HP>50?"linear-gradient(90deg,#18a957,#00e676)":HP>25?"linear-gradient(90deg,#ffb300,#ff6a00)":"linear-gradient(90deg,#e53935,#ff0066)";
 }

 window.damagePlayer=function(d){
  HP=Math.max(0,HP-d); updateHP();
  if(HP<=0){ if(typeof resetChar==="function") resetChar(); HP=maxHP; setTimeout(updateHP,300); }
 };
 window.healPlayer=function(d){ HP=Math.min(maxHP,HP+d); updateHP(); };
 window.getHP=function(){ return HP; };
 window.getActiveSlot=function(){ return activeSlot; };

 // pasang ke RT.P player (biar script part bisa pakai)
 const _boot=window.rtBoot;
 if(typeof _boot==="function"){
  window.rtBoot=function(root){
   _boot(root);
   if(RT&&RT.P){
    RT.P.hp=HP;
    RT.P.damage=function(d){ window.damagePlayer(d); RT.P.hp=getHP(); };
    RT.P.heal=function(d){ window.healPlayer(d); RT.P.hp=getHP(); };
   }
  };
 }
})();
