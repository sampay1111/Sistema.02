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
}
function handlePhoto(e){
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(!file.type.startsWith("image/"))return showToast("Selecione uma imagem.");
 if(file.size>5*1024*1024)return showToast("A imagem deve ter até 5 MB.");
 const reader=new FileReader();
 reader.onload=()=>{
  const img=new Image();
  img.onload=()=>{
   const scale=Math.min(1,1000/Math.max(img.width,img.height)),canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
   photoData=canvas.toDataURL("image/jpeg",.82);
   $("photoPreview").src=photoData;$("photoPreview").classList.remove("hidden");
  };
  img.onerror=()=>showToast("Não foi possível abrir a imagem.");img.src=reader.result;
 };
 reader.onerror=()=>showToast("Erro ao ler imagem.");reader.readAsDataURL(file);
}
function editProduct(id){
 const p=getData().products.find(x=>x.id===id);if(!p)return showToast("Produto não encontrado.");
 currentPage="add";document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.page==="add"));renderProductForm(p);window.scrollTo({top:0,behavior:"smooth"});
}

/* JANELA DE DETALHES */
function detail(label,value){return `<div class="detail"><span>${esc(label)}</span><strong>${esc(value===0?0:(value||"—"))}</strong></div>`}
function closeModal(){$("modalRoot").innerHTML=""}
function showProduct(id){
 const p=getData().products.find(x=>x.id===id);if(!p)return showToast("Produto não encontrado.");
 const status=productStatus(p),diff=Number(p.real||0)-Number(p.expected||0);
 $("modalRoot").innerHTML=`
 <div class="modal-backdrop" onclick="if(event.target===this)closeModal()">
  <section class="modal" role="dialog" aria-modal="true" aria-label="Detalhes do produto">
   <div class="modal-head"><h2 style="margin:0">Detalhes do produto</h2><button class="btn" onclick="closeModal()" aria-label="Fechar">✕</button></div>
   ${p.photo?`<img class="modal-image" src="${esc(p.photo)}" alt="${esc(p.name)}">`:`<div class="visual-placeholder" style="height:150px;margin:12px 0">▦</div>`}
   <h2>${esc(p.name)}</h2><p><span class="pill ${status.cls}">${status.label}</span></p>
   <div class="detail-grid">
    ${detail("Código / referência",p.code)}
    ${detail("Descrição",p.description)}
    ${detail("Quantidade registrada",p.expected)}
    ${detail("Contagem física",p.real)}
    ${detail("Diferença (físico − registrado)",diff>0?"+"+diff:String(diff))}
    ${detail("Quantidade mínima",p.min)}
    ${detail("Fornecedor",p.supplier)}
    ${detail("Telefone do fornecedor",p.supplierPhone)}
    ${detail("Localização",p.location)}
    ${detail("Observações",p.notes)}
   </div>
   <div class="form-actions"><button class="btn btn-primary" onclick="closeModal();editProduct('${esc(p.id)}')">Editar produto</button><button class="btn btn-danger" onclick="deleteProduct('${esc(p.id)}')">Excluir produto</button><button class="btn" onclick="closeModal()">Fechar</button></div>
  </section>
 </div>`;
}
function deleteProduct(id){
 if(!confirm("Deseja excluir este produto?"))return;
 const data=getData();data.products=data.products.filter(p=>p.id!==id);saveData(data);closeModal();navigate(currentPage==="search"?"search":"products");showToast("Produto excluído.");
}

/* CONTROLE DE ESTOQUE */
function renderStock(){
 const list=getData().products,diffs=list.filter(p=>Number(p.expected||0)!==Number(p.real||0)),low=list.filter(p=>Number(p.real||0)<=Number(p.min||0));
 $("main").innerHTML=`
 ${pageHead("Controle de estoque","Compare o saldo registrado com a contagem física real.")}
 <div class="grid">
  <div class="card stat"><div class="stat-icon">▦</div><div><span>Itens cadastrados</span><strong>${list.length}</strong></div></div>
  <div class="card stat"><div class="stat-icon">⇄</div><div><span>Divergências</span><strong>${diffs.length}</strong></div></div>
  <div class="card stat"><div class="stat-icon">⚠</div><div><span>Estoque baixo</span><strong>${low.length}</strong></div></div>
  <div class="card stat"><div class="stat-icon">▤</div><div><span>Unidades físicas</span><strong>${list.reduce((s,p)=>s+Number(p.real||0),0)}</strong></div></div>
 </div>
 ${list.length?`<div class="table-wrap"><table><thead><tr><th>Produto</th><th>Localização</th><th>Registrado</th><th>Físico</th><th>Diferença</th><th>Situação</th><th>Ação</th></tr></thead><tbody>
 ${list.map(p=>{const d=Number(p.real||0)-Number(p.expected||0),s=productStatus(p);return `<tr><td><strong>${esc(p.name)}</strong><br><span class="small muted">${esc(p.code||"")}</span></td><td>${esc(p.location||"—")}</td><td>${Number(p.expected||0)}</td><td>${Number(p.real||0)}</td><td style="font-weight:bold;color:${d===0?"var(--green)":"var(--red)"}">${d>0?"+":""}${d}</td><td><span class="pill ${d===0?"":s.cls}">${d===0?"Conferido":s.label+" / Divergência"}</span></td><td><button class="btn btn-small" onclick="quickCount('${esc(p.id)}')">Atualizar contagem</button></td></tr>`}).join("")}
 </tbody></table></div>`:`<div class="card empty"><strong>Nenhum produto para conferir.</strong></div>`}`;
}
function quickCount(id){
 const p=getData().products.find(x=>x.id===id);if(!p)return;
 const value=prompt("Quantidade física encontrada para "+p.name+":",String(p.real||0));if(value===null)return;
 if(value.trim()===""||!Number.isInteger(Number(value))||Number(value)<0)return showToast("Informe um número inteiro válido.");
 const data=getData(),item=data.products.find(x=>x.id===id);item.real=Number(value);item.updatedAt=new Date().toISOString();saveData(data);renderStock();showToast("Contagem atualizada.");
}

/* AGENDA DE MOVIMENTAÇÕES: PLANILHA COM SAÍDA (-) E DEVOLUÇÃO/ENTRADA (+) */
function todayKey(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function fmtDate(key){if(!key)return '—';const a=key.split('-');return a.length===3?a[2]+'/'+a[1]+'/'+a[0]:key}
function dailyDraftRows(){return Array.from(document.querySelectorAll('#dailyRows tr')).map(tr=>({productId:tr.querySelector('.daily-product')?.value||'',direction:tr.querySelector('.daily-direction')?.value||'-',qty:Number(tr.querySelector('.daily-qty')?.value||0),requester:tr.querySelector('.daily-requester')?.value.trim()||'',note:tr.querySelector('.daily-note')?.value.trim()||''})).filter(r=>r.productId||r.requester||r.note||r.qty!==1)}
function addDailyRow(values={}){
 const data=getData(),body=$('dailyRows');if(!body)return;
 const tr=document.createElement('tr');
 tr.innerHTML=`<td data-label="Material / produto"><input class="daily-product" list="dailyProductList" autocomplete="off" placeholder="Digite o nome do material" aria-label="Produto" value="${esc(values.productName||'')}"></td><td data-label="Movimento (+ / −)"><select class="daily-direction sign-select ${values.direction==='+'?'plus':'minus'}" aria-label="Tipo de movimento" onchange="this.classList.toggle('plus',this.value==='+');this.classList.toggle('minus',this.value==='-')"><option value="-" ${values.direction!=='+'?'selected':''}>− Saída</option><option value="+" ${values.direction==='+'?'selected':''}>＋ Devolução/entrada</option></select></td><td data-label="Quantidade"><input class="daily-qty qty-input" type="number" min="1" step="1" inputmode="numeric" value="${values.qty?Math.abs(Number(values.qty)):1}" aria-label="Quantidade"></td><td data-label="Quem pediu / observação"><input class="daily-requester" maxlength="100" value="${esc(values.requester||'')}" placeholder="Quem pediu (opcional)" aria-label="Solicitante"><input class="daily-note" maxlength="180" value="${esc(values.note||'')}" placeholder="Observação (opcional)" aria-label="Observação" style="margin-top:6px"></td><td data-label="Remover linha"><button type="button" class="btn btn-small btn-danger" aria-label="Remover linha" onclick="this.closest('tr').remove()">Remover ×</button></td>`;
 if(values.direction==='+'){tr.querySelector('.daily-direction').classList.remove('minus');tr.querySelector('.daily-direction').classList.add('plus')}
 body.appendChild(tr);
}
function renderDaily(){
 const data=getData(),today=todayKey(),todayMoves=data.movements.filter(m=>m.date===today),net=todayMoves.reduce((n,m)=>n+Number(m.qty||0),0),low=data.products.filter(p=>Number(p.real||0)<=Number(p.min||0));
 const options=data.products.slice().sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).map(p=>`<option value="${esc(p.name)}"></option>`).join('');
 $('main').innerHTML=`${pageHead('Agenda de materiais','Lance retiradas e devoluções em uma planilha simples. O saldo do estoque muda assim que você confirma.',`<button class="btn" onclick="exportDailyCSV()">⇩ Exportar CSV</button>`)}
 <div class="daily-intro"><div class="intro-icon">▦</div><div><strong>Uma linha por material. Use − para retirar e + para devolver ou acrescentar.</strong><p>Digite o nome do produto já cadastrado, escolha o sinal e a quantidade. Ao confirmar, o saldo será atualizado no estoque e o lançamento ficará no histórico.</p></div></div>
 ${low.length?`<div class="card" style="margin-bottom:16px"><h2>⚠ Estoque baixo</h2>${low.map(p=>`<div class="stock-alert ${Number(p.real||0)<=0?'out':''}"><span>⚠</span><div><strong>${esc(p.name)}</strong> — saldo atual <b>${Number(p.real||0)}</b>, mínimo ${Number(p.min||0)}.</div></div>`).join('')}</div>`:''}
 <div class="daily-summary"><div class="daily-chip"><b>Data:</b> ${fmtDate(today)}</div><div class="daily-chip"><b>Lançamentos hoje:</b> ${todayMoves.length}</div><div class="daily-chip"><b>Saldo líquido de movimentos:</b> ${net>0?'+':''}${net}</div></div>
 <datalist id="dailyProductList">${options}</datalist>
 <div class="card"><div class="section-title"><h2 style="margin:0">Planilha de movimentação</h2><span class="small muted">Não precisa preencher todas as colunas</span></div>
 ${data.products.length?`<div class="sheet-wrap"><table class="sheet"><thead><tr><th>Material / produto</th><th>Movimento</th><th>Quantidade</th><th>Solicitante / observação</th><th></th></tr></thead><tbody id="dailyRows"></tbody></table></div>
 <div class="sheet-actions"><button class="btn" onclick="addDailyRow()">＋ Nova linha</button><button class="btn" onclick="clearDailyRows()">Limpar linhas</button><button class="btn btn-primary" onclick="confirmDailyIssue()">✓ Enviar e atualizar estoque</button></div>`:`<div class="empty"><div class="big">▦</div><strong>Cadastre seus materiais primeiro.</strong><p>Depois, basta digitar o nome aqui para registrar retirada ou devolução.</p><button class="btn btn-primary" onclick="newProductPage()">＋ Cadastrar material</button></div>`}</div>
 <div class="card daily-history"><div class="section-title"><h2 style="margin:0">Movimentações de hoje</h2><span class="small muted">${fmtDate(today)}</span></div>${renderMovementTable(todayMoves)}</div>
 <div class="card daily-history"><div class="section-title"><h2 style="margin:0">Histórico completo</h2><button class="btn btn-small" onclick="showAllMovements()">Ver tudo</button></div><div id="allMovements">${renderMovementTable(data.movements.slice(0,30))}</div></div>`;
 if(data.products.length){addDailyRow();addDailyRow()}
}
function clearDailyRows(){const b=$('dailyRows');if(!b)return;b.innerHTML='';addDailyRow();addDailyRow()}
function renderMovementTable(moves){if(!moves.length)return '<div class="empty"><strong>Nenhuma movimentação registrada ainda.</strong><p>Os lançamentos confirmados aparecerão aqui.</p></div>';return `<div class="table-wrap"><table><thead><tr><th>Data / hora</th><th>Produto</th><th>Movimento</th><th>Solicitante</th><th>Observação</th><th>Saldo após</th></tr></thead><tbody>${moves.map(m=>{const q=Number(m.qty||0),positive=m.direction==='+'||m.type==='entry';return `<tr><td>${fmtDate(m.date)}<br><span class="small muted">${esc(m.time||'')}</span></td><td><strong>${esc(m.productName||'Produto removido')}</strong></td><td style="font-weight:800;color:${positive?'var(--green)':'var(--red)'}">${positive?'+':'−'}${Math.abs(q)}</td><td>${esc(m.requester||'—')}</td><td>${esc(m.note||'—')}</td><td><span class="balance-badge">${Number.isInteger(Number(m.balanceAfter))?Number(m.balanceAfter):'—'}</span></td></tr>`}).join('')}</tbody></table></div>`}
function confirmDailyIssue(){
 const rows=dailyDraftRows();if(!rows.length)return showToast('Adicione pelo menos um material à planilha.');
 const data=getData(),resolved=[];
 for(const r of rows){if(!r.productId&&!r.requester&&!r.note&&r.qty===1)continue;if(!r.productId)return showToast('Digite o nome do produto em todas as linhas usadas.');if(!Number.isInteger(r.qty)||r.qty<1)return showToast('Use uma quantidade inteira maior que zero.');const p=data.products.find(x=>x.name.trim().toLocaleLowerCase('pt-BR')===r.productId.trim().toLocaleLowerCase('pt-BR'));if(!p)return showToast(`“${r.productId}” não está cadastrado. Cadastre o material primeiro ou confira a escrita.`);resolved.push({...r,product:p});}
 if(!resolved.length)return showToast('Preencha pelo menos uma linha válida.');
 const totals={};for(const r of resolved){const delta=(r.direction==='+'?1:-1)*r.qty;totals[r.product.id]=(totals[r.product.id]||0)+delta;}
 for(const [id,delta] of Object.entries(totals)){const p=data.products.find(x=>x.id===id);if(Number(p.real||0)+delta<0)return showToast(`Saldo insuficiente para ${p.name}: disponível ${Number(p.real||0)}. Não é possível retirar essa quantidade.`)}
 const outs=resolved.filter(r=>r.direction==='-').reduce((n,r)=>n+r.qty,0),ins=resolved.filter(r=>r.direction==='+').reduce((n,r)=>n+r.qty,0);
 if(!confirm(`Confirmar ${resolved.length} linha(s)?\n− Saídas: ${outs} unidade(s)\n+ Entradas/devoluções: ${ins} unidade(s)\nO estoque será atualizado imediatamente.`))return;
 const now=new Date(),date=todayKey(),time=now.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});if(!Array.isArray(data.movements))data.movements=[];
 resolved.forEach(r=>{const p=data.products.find(x=>x.id===r.product.id),delta=(r.direction==='+'?1:-1)*r.qty;p.real=Number(p.real||0)+delta;p.expected=Math.max(0,Number(p.expected||0)+delta);p.updatedAt=now.toISOString();data.movements.unshift({id:uid(),date,time,productId:p.id,productName:p.name,qty:r.qty,direction:r.direction,requester:r.requester,note:r.note,balanceAfter:p.real,createdAt:now.toISOString()})});
 try{saveData(data)}catch(e){return showToast('Falha ao salvar. Confira o espaço disponível no navegador.');}
 renderDaily();showToast('Movimentações confirmadas: estoque atualizado!');
}
function showAllMovements(){const box=$('allMovements');if(box)box.innerHTML=renderMovementTable(getData().movements)}
function exportDailyCSV(){const data=getData(),moves=data.movements,headers=['Data','Hora','Produto','Movimento','Quantidade','Solicitante','Observação','Saldo após'];const rows=moves.map(m=>[m.date,m.time,m.productName,(m.direction==='+'||m.type==='entry')?'Entrada/devolução':'Saída',m.qty,m.requester,m.note,m.balanceAfter]);const csv=[headers,...rows].map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');downloadBlob('\uFEFF'+csv,'agenda_movimentacoes_almoxarifado.csv','text/csv;charset=utf-8');showToast('Agenda exportada em CSV.')}

/* RELATÓRIOS */
function renderReports(){
 const list=getData().products,diffs=list.filter(p=>Number(p.expected||0)!==Number(p.real||0)),low=list.filter(p=>Number(p.real||0)<=Number(p.min||0));
 const shortage=list.reduce((s,p)=>s+Math.max(0,Number(p.expected||0)-Number(p.real||0)),0),excess=list.reduce((s,p)=>s+Math.max(0,Number(p.real||0)-Number(p.expected||0)),0);
 $("main").innerHTML=`
 ${pageHead("Relatórios","Resumo das divergências e da situação do estoque.",`<button class="btn" onclick="exportStockCSV()">⇩ Exportar CSV</button>`)}
 <div class="result-box" style="margin-bottom:18px">
  <div class="card"><span class="muted small">Produtos cadastrados</span><strong style="display:block;font-size:28px;margin-top:8px">${list.length}</strong></div>
  <div class="card"><span class="muted small">Produtos com divergência</span><strong style="display:block;font-size:28px;margin-top:8px">${diffs.length}</strong></div>
  <div class="card"><span class="muted small">Unidades faltantes</span><strong style="display:block;font-size:28px;margin-top:8px">${shortage}</strong></div>
  <div class="card"><span class="muted small">Unidades excedentes</span><strong style="display:block;font-size:28px;margin-top:8px">${excess}</strong></div>
 </div>
 <div class="card" style="margin-bottom:18px"><h2>Produtos com estoque baixo</h2>${low.length?`<div class="table-wrap"><table><thead><tr><th>Produto</th><th>Registrado</th><th>Físico</th><th>Mínimo</th></tr></thead><tbody>${low.map(p=>`<tr><td>${esc(p.name)}</td><td>${Number(p.expected||0)}</td><td>${Number(p.real||0)}</td><td>${Number(p.min||0)}</td></tr>`).join("")}</tbody></table></div>`:`<p class="muted">Nenhum produto está abaixo do limite mínimo.</p>`}</div>
 <div class="card"><h2>Produtos com divergências</h2>${diffs.length?`<div class="table-wrap"><table><thead><tr><th>Produto</th><th>Registrado</th><th>Físico</th><th>Diferença</th></tr></thead><tbody>${diffs.map(p=>{const d=Number(p.real||0)-Number(p.expected||0);return `<tr><td>${esc(p.name)}</td><td>${Number(p.expected||0)}</td><td>${Number(p.real||0)}</td><td style="color:var(--red);font-weight:bold">${d>0?"+":""}${d}</td></tr>`}).join("")}</tbody></table></div>`:`<p class="muted">Todas as quantidades estão iguais.</p>`}</div>`;
}
function exportStockCSV(){
 const list=getData().products,headers=["Nome","Código","Descrição","Registrado","Físico","Diferença","Mínimo","Fornecedor","Telefone","Localização"];
 const rows=list.map(p=>[p.name,p.code,p.description,p.expected,p.real,Number(p.real||0)-Number(p.expected||0),p.min,p.supplier,p.supplierPhone,p.location]);
 const csv=[headers,...rows].map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\r\n");
 downloadBlob("\uFEFF"+csv,"relatorio_estoque.csv","text/csv;charset=utf-8");showToast("Relatório CSV exportado.");
}

/* MINHA CONTA */
function editSystemSetup(){
 const purpose=currentUser.purpose||"almoxarifado",name=currentUser.systemName||"";
 $("modalRoot").innerHTML=`<div class="modal-backdrop" role="presentation"><div class="modal" role="dialog" aria-modal="true"><h2>Personalizar sistema</h2><form id="editSystemForm"><div class="field"><label for="editPurpose">Finalidade</label><select id="editPurpose"><option value="almoxarifado">Sistema de Almoxarifado</option><option value="estoque">Sistema de Controle de Estoque</option><option value="loja">Sistema de Gestão de Loja</option><option value="producao">Sistema de Gestão da Produção</option></select></div><div class="field" style="margin-top:12px"><label for="editSystemName">Nome personalizado (opcional)</label><input id="editSystemName" maxlength="60" value="${esc(name)}" placeholder="Ex.: Gestão da Minha Loja"></div><div class="form-actions" style="margin-top:18px"><button class="btn btn-primary" type="submit">Salvar</button><button class="btn" type="button" onclick="$('modalRoot').innerHTML=''">Cancelar</button></div></form></div></div>`;
 $("editPurpose").value=purpose;$("editSystemForm").addEventListener("submit",e=>{e.preventDefault();saveUserProfile($("editPurpose").value,$("editSystemName").value);$("modalRoot").innerHTML="";navigate("account");showToast("Personalização salva.");});
}
function renderAccount(){
 $("main").innerHTML=`
 ${pageHead("Minha conta","Gerencie os dados básicos do seu perfil.")}
 <div class="notice warning"><strong>Protótipo local:</strong> as contas existem somente neste navegador e ainda não têm autenticação segura de servidor.</div>
 <form id="accountForm" class="card"><div class="form-grid">
  <div class="field"><label for="accountName">Nome</label><input id="accountName" required maxlength="100" value="${esc(currentUser.name)}"></div>
  <div class="field"><label for="accountEmail">E-mail</label><input id="accountEmail" type="email" value="${esc(currentUser.email)}" disabled><p class="small muted">Não editável nesta versão.</p></div>
 </div><div class="form-actions"><button class="btn btn-primary">Salvar perfil</button></div></form>
 <div class="card" style="margin-top:18px"><h2>Conta local</h2><p class="muted">Os produtos são separados por conta neste navegador, mas não sincronizam entre dispositivos.</p><button class="btn btn-danger" onclick="deleteMyAccount()">Excluir minha conta e meus dados</button></div>`;
 $("accountForm").addEventListener("submit",e=>{
  e.preventDefault();const name=$("accountName").value.trim();if(!name)return showToast("Informe seu nome.");
  const list=users(),u=list.find(x=>x.id===currentUser.id);if(!u)return showToast("Conta não encontrada.");
  u.name=name;writeJSON(DB_USERS,list);currentUser=u;$("userNameTop").textContent=name;$("userAvatar").textContent=name.charAt(0).toUpperCase();showToast("Perfil atualizado.");
 });
}
function deleteMyAccount(){
 if(!confirm("Excluir sua conta local e todos os seus produtos?"))return;
 writeJSON(DB_USERS,users().filter(u=>u.id!==currentUser.id));localStorage.removeItem(dataKey());logout();showToast("Conta excluída.");
}

/* CONTATOS / FORNECEDORES */
function renderContacts(){
 const data=getData();
 $('main').innerHTML=`${pageHead('Contatos e fornecedores','Guarde telefones e abra uma conversa no WhatsApp sem sair do sistema.',`<button class="btn btn-primary" onclick="showContactForm()">＋ Novo contato</button>`)}
 <div class="notice">Os contatos ficam salvos somente neste navegador. Para WhatsApp, use o número com DDD; o sistema abre a conversa no WhatsApp quando disponível.</div>
 <div id="contactFormRoot"></div>
 ${data.contacts.length?`<div class="contact-grid">${data.contacts.map(c=>`<article class="card contact-card"><div class="contact-avatar">${esc((c.name||'?').trim().charAt(0).toUpperCase())}</div><div class="contact-info"><h3>${esc(c.name)}</h3><div class="muted small">${esc(c.company||'Contato / fornecedor')}</div><div class="contact-phone">${esc(c.phone||'Sem telefone')}</div>${c.notes?`<p class="small muted">${esc(c.notes)}</p>`:''}<div class="form-actions"><button class="btn btn-primary" onclick="openWhatsApp('${String(c.phone||'').replace(/\D/g,'')}')">☏ WhatsApp</button><button class="btn" onclick="showContactForm('${esc(c.id)}')">Editar</button><button class="btn btn-danger" onclick="deleteContact('${esc(c.id)}')">Excluir</button></div></div></article>`).join('')}</div>`:`<div class="card empty"><div class="big">☎</div><strong>Nenhum contato cadastrado</strong><p>Adicione fornecedores, responsáveis ou pessoas que pedem materiais.</p><button class="btn btn-primary" onclick="showContactForm()">＋ Adicionar primeiro contato</button></div>`}`;
}
function showContactForm(id=''){
 const data=getData(),c=data.contacts.find(x=>x.id===id)||{name:'',company:'',phone:'',notes:''};
 $('contactFormRoot').innerHTML=`<form class="card contact-form" id="contactForm"><div class="section-title"><h2 style="margin:0">${id?'Editar contato':'Novo contato'}</h2><button type="button" class="btn btn-small" onclick="$('contactFormRoot').innerHTML=''">Fechar</button></div><div class="form-grid"><div class="field"><label for="cName">Nome *</label><input id="cName" required maxlength="120" value="${esc(c.name)}" placeholder="Nome da pessoa"></div><div class="field"><label for="cCompany">Empresa / tipo</label><input id="cCompany" maxlength="150" value="${esc(c.company)}" placeholder="Fornecedor, setor, empresa"></div><div class="field"><label for="cPhone">Telefone / WhatsApp *</label><input id="cPhone" type="tel" required maxlength="40" value="${esc(c.phone)}" placeholder="Ex.: (28) 99999-9999"></div><div class="field"><label for="cNotes">Observações</label><input id="cNotes" maxlength="300" value="${esc(c.notes)}" placeholder="O que fornece ou contato de referência"></div></div><div class="form-actions"><button class="btn btn-primary" type="submit">Salvar contato</button></div></form>`;
 $('contactForm').addEventListener('submit',e=>{e.preventDefault();const d=getData(),item={id:id||uid(),name:$('cName').value.trim(),company:$('cCompany').value.trim(),phone:$('cPhone').value.trim(),notes:$('cNotes').value.trim()};if(!item.name||!item.phone)return showToast('Informe nome e telefone.');const i=d.contacts.findIndex(x=>x.id===item.id);if(i>=0)d.contacts[i]=item;else d.contacts.unshift(item);saveData(d);renderContacts();showToast('Contato salvo.');});
}
function openWhatsApp(phone){const digits=String(phone||'').replace(/\D/g,'');if(!digits)return showToast('Cadastre um telefone primeiro.');const full=digits.length<=11?'55'+digits:digits;window.open('https://wa.me/'+full,'_blank','noopener');}
function deleteContact(id){if(!confirm('Excluir este contato?'))return;const d=getData();d.contacts=d.contacts.filter(c=>c.id!==id);saveData(d);renderContacts();showToast('Contato excluído.');}

/* BACKUP */
function renderBackup(){
 $("main").innerHTML=`
 ${pageHead("Backup de dados","Exporte seus produtos ou importe um backup anterior.")}
 <div class="notice"><strong>Importante:</strong> faça backups regulares. Limpar os dados do navegador pode apagar os produtos locais.</div>
 <div class="card" style="margin-bottom:18px"><h2>Exportar backup</h2><p class="muted">Baixe produtos e fotos em um arquivo JSON.</p><button class="btn btn-primary" onclick="exportBackup()">⇩ Baixar backup JSON</button></div>
 <div class="card"><h2>Importar backup</h2><p class="muted">Os produtos serão adicionados à conta atual.</p><label for="importFile">Arquivo JSON</label><input id="importFile" type="file" accept=".json,application/json"><div class="form-actions"><button class="btn btn-primary" onclick="importBackup()">Importar backup</button></div></div>`;
}
function exportBackup(){
 downloadBlob(JSON.stringify({format:"almoxarifado-pro-v2",exportedAt:new Date().toISOString(),products:getData().products,movements:getData().movements,contacts:getData().contacts},null,2),"backup_almoxarifado.json","application/json");showToast("Backup exportado.");
}
function importBackup(){
 const file=$("importFile").files[0];if(!file)return showToast("Escolha um arquivo JSON.");
 if(file.size>25*1024*1024)return showToast("O arquivo excede 25 MB.");
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const parsed=JSON.parse(reader.result);if(!parsed||!Array.isArray(parsed.products))throw new Error("Formato inválido");
   const data=getData();let count=0;
   parsed.products.forEach(p=>{
    if(!p||typeof p.name!=="string"||!p.name.trim())return;
    data.products.push({id:uid(),name:p.name.slice(0,120),code:String(p.code||"").slice(0,60),description:String(p.description||"").slice(0,2000),expected:validQty(p.expected),real:validQty(p.real),min:validQty(p.min),supplier:String(p.supplier||"").slice(0,150),supplierPhone:String(p.supplierPhone||"").slice(0,40),location:String(p.location||"").slice(0,120),notes:String(p.notes||"").slice(0,2000),photo:typeof p.photo==="string"&&p.photo.startsWith("data:image/")?p.photo:"",createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});count++;
   });
   if(Array.isArray(parsed.movements))data.movements=data.movements.concat(parsed.movements.filter(m=>m&&typeof m==='object'&&typeof m.productName==='string').map(m=>({...m,id:uid(),qty:validQty(m.qty)})));if(Array.isArray(parsed.contacts))data.contacts=data.contacts.concat(parsed.contacts.filter(c=>c&&typeof c.name==='string').map(c=>({...c,id:uid()})));saveData(data);showToast(count+" produto(s) importado(s).");navigate("products");
  }catch(e){showToast("Arquivo JSON inválido.");}
 };
 reader.readAsText(file);
}
function validQty(v){const n=Number(v);return Number.isInteger(n)&&n>=0&&n<100000000?n:0}

window.addEventListener("resize",()=>{if(!matchMedia("(max-width:700px)").matches)$("mobileOverlay").classList.remove("show")});
restoreSession();