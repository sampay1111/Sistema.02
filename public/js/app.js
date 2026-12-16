"use strict";
const $=id=>document.getElementById(id);
const DB_USERS="almox_pro_users_v2";
const DB_SESSION="almox_pro_session_v2";
const DB_PREFIX="almox_pro_data_v2_";
let currentUser=null,currentPage="home",photoData="",toastTimer=null;

function readJSON(key,fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch(e){return fallback}}
function writeJSON(key,value){localStorage.setItem(key,JSON.stringify(value))}
function users(){return readJSON(DB_USERS,[])}
function dataKey(){return DB_PREFIX+currentUser.id}
function getData(){
 const data=readJSON(dataKey(),{products:[],movements:[],contacts:[]});
 if(!Array.isArray(data.products))data.products=[];
 if(!Array.isArray(data.movements))data.movements=[];
 if(!Array.isArray(data.contacts))data.contacts=[];
 return data;
}
function saveData(data){writeJSON(dataKey(),data)}
function uid(){return "p_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,9)}
function esc(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showToast(message){$("toast").textContent=message;$("toast").classList.remove("hidden");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.add("hidden"),3000)}
function downloadBlob(content,filename,type){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}

let authMode="login";
function setAuthMode(mode){
 authMode=mode;
 $("loginTab").classList.toggle("active",mode==="login");
 $("registerTab").classList.toggle("active",mode==="register");
 $("authNameWrap").classList.toggle("hidden",mode!=="register");
 $("systemSetupFields").classList.toggle("hidden",mode!=="register");
 $("authConfirmWrap").classList.toggle("hidden",mode!=="register");
 $("authName").required=mode==="register";
 $("authConfirm").required=mode==="register";
 $("authPassword").autocomplete=mode==="register"?"new-password":"current-password";
 $("authSubmit").textContent=mode==="register"?"Criar minha conta":"Entrar no sistema";
}
$("authForm").addEventListener("submit",e=>{
 e.preventDefault();
 const email=$("authEmail").value.trim().toLowerCase(),password=$("authPassword").value;
 const list=users();
 if(authMode==="register"){
  const name=$("authName").value.trim();
  if(!name)return showToast("Informe seu nome.");
  if(password.length<6)return showToast("A senha precisa ter pelo menos 6 caracteres.");
  if(password!==$("authConfirm").value)return showToast("As senhas não são iguais.");
  if(list.some(u=>u.email===email))return showToast("Já existe uma conta com esse e-mail.");
  const purpose=$("systemPurpose").value||"almoxarifado",systemName=$("customSystemName").value.trim();
  const user={id:uid(),name,email,password,purpose,systemName};
  list.push(user);
  try{writeJSON(DB_USERS,list);writeJSON(DB_PREFIX+user.id,{products:[]});writeJSON(DB_SESSION,user.id)}catch(err){return showToast("Não foi possível salvar os dados.");}
  currentUser=user;enterApp();showToast("Conta criada neste navegador.");
 }else{
  const user=list.find(u=>u.email===email&&u.password===password);
  if(!user)return showToast("E-mail ou senha incorretos.");
  currentUser=user;writeJSON(DB_SESSION,user.id);enterApp();
 }
});
function logout(){
 localStorage.removeItem(DB_SESSION);currentUser=null;
 $("app").classList.add("hidden");$("authScreen").classList.remove("hidden");
 $("authForm").reset();setAuthMode("login");toggleMenu(false);
}
function systemTitle(user=currentUser){
 if(!user)return "Sistema de Gestão";
 const custom=String(user.systemName||"").trim();if(custom)return custom;
 const names={almoxarifado:"Sistema de Almoxarifado",estoque:"Sistema de Controle de Estoque",loja:"Sistema de Gestão de Loja",producao:"Sistema de Gestão da Produção"};
 return names[user.purpose]||"Sistema de Gestão";
}
function applySystemBrand(){
 const title=systemTitle();document.title=title;
 const authBrand=$("authBrand");if(authBrand)authBrand.textContent="▦ "+title;
 const topBrand=$("topBrand");if(topBrand)topBrand.textContent="▦ "+title;
}
function saveUserProfile(purpose,systemName){
 currentUser.purpose=purpose||"almoxarifado";currentUser.systemName=String(systemName||"").trim();
 const list=users(),i=list.findIndex(u=>u.id===currentUser.id);if(i>=0)list[i]={...list[i],purpose:currentUser.purpose,systemName:currentUser.systemName};
 writeJSON(DB_USERS,list);applySystemBrand();
}
function showSystemSetup(){
 const purpose=currentUser.purpose||"almoxarifado",name=currentUser.systemName||"";
 $("modalRoot").innerHTML=`<div class="modal-backdrop" role="presentation"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="systemSetupTitle"><h2 id="systemSetupTitle">Vamos configurar seu sistema</h2><p class="muted">Escolha a finalidade para personalizar o nome que aparece na página inicial.</p><form id="systemSetupForm"><div class="field"><label for="firstPurpose">Para que você vai usar?</label><select id="firstPurpose"><option value="almoxarifado">Sistema de Almoxarifado</option><option value="estoque">Sistema de Controle de Estoque</option><option value="loja">Sistema de Gestão de Loja</option><option value="producao">Sistema de Gestão da Produção</option></select></div><div class="field" style="margin-top:12px"><label for="firstSystemName">Nome do sistema (opcional)</label><input id="firstSystemName" maxlength="60" placeholder="Ex.: Gestão da Minha Loja" value="${esc(name)}"></div><div class="form-actions" style="margin-top:18px"><button class="btn btn-primary" type="submit">Salvar e continuar</button></div></form></div></div>`;
 $("firstPurpose").value=purpose;
 $("systemSetupForm").addEventListener("submit",e=>{e.preventDefault();saveUserProfile($("firstPurpose").value,$("firstSystemName").value);$("modalRoot").innerHTML="";navigate("home");showToast("Sistema personalizado!");});
}
function enterApp(){
 $("authScreen").classList.add("hidden");$("app").classList.remove("hidden");
 $("userNameTop").textContent=currentUser.name;$("userAvatar").textContent=currentUser.name.charAt(0).toUpperCase();
 applySystemBrand();navigate("home");
 if(!currentUser.purpose)showSystemSetup();
}
function restoreSession(){
 const id=readJSON(DB_SESSION,null),user=users().find(u=>u.id===id);
 if(user){currentUser=user;enterApp()}
}
function toggleMenu(force){
 const side=$("sidebar"),mobile=matchMedia("(max-width:700px)").matches;
 if(typeof force==="boolean")side.classList.toggle("closed",!force);else side.classList.toggle("closed");
 $("mobileOverlay").classList.toggle("show",mobile&&!side.classList.contains("closed"));
}
function navigate(page){
 currentPage=page;
 document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 const views={home:renderHome,products:()=>renderProducts(),search:renderSearch,stock:renderStock,daily:renderDaily,contacts:renderContacts,reports:renderReports,account:renderAccount,backup:renderBackup};
 if(page==="add")renderProductForm(null);else(views[page]||renderHome)();
 if(matchMedia("(max-width:700px)").matches)toggleMenu(false);
 window.scrollTo({top:0,behavior:"smooth"});
}
function newProductPage(){photoData="";navigate("add")}
function pageHead(title,subtitle,action=""){return `<div class="page-head"><div><h1>${title}</h1><p>${subtitle}</p></div>${action}</div>`}
function productStatus(p){const n=Number(p.real||0),m=Number(p.min||0);if(n<=0)return{label:"Sem estoque",cls:"out"};if(n<=m)return{label:"Estoque baixo",cls:"low"};return{label:"Disponível",cls:""}}