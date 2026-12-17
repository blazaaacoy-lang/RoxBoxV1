setTimeout(()=>{
 if(!currentUser)return;
 db.ref("games").once("value").then(s=>{
  if(!s.exists()||!s.val().g_base){
   db.ref("games/g_base").set({
    name:"Baseplate",desc:"Map kosong, bebas jalan-jalan.",
    thumb:"",creator:"system",creatorName:"RoxBox",creatorVerified:false,
    rating:80,active:1,visits:0,genre:"Sandbox",
    created:"1/1/2025",updated:"1/1/2025",maxPlayers:12,
    servers:{main:{players:0}},map:[]
   });
  }
 });
 // Pastikan avatar di-setup
 if(typeof setupAvatar3D==="function"&&!avR)setupAvatar3D();
 if(typeof renderShop==="function")renderShop();
},1000);
