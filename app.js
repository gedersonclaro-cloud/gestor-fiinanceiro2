"use strict";
const $=s=>document.querySelector(s);
const KEY="gestor-financeiro-v1";
const BRL=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad2=n=>String(n).padStart(2,"0");
const localISO=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
const todayISO=()=>localISO(new Date());
const capFirst=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
const areaLabel=a=>({casa:"Casa",mesas:"Mesas",vakaaly:"Vakaaly",reserva:"Reserva"}[a]||a);
const monthKey=d=>d.slice(0,7);
let view="hoje", cursor=new Date(); cursor.setDate(1);
let undoState=null, toastTimer=null;

const blank=()=>({demo:false,hidden:false,entries:[],bills:[],paid:{},boxes:{reserva:0,giro:0,vakaaly:0},
 settings:{testCap:400,testAvg:190,premiumPrice:29.9,subscribers:0,subscriberGoal:200}});
let state=load();
function load(){try{return {...blank(),...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return blank()}}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function money(v){return state.hidden?"R$ ••••":BRL.format(v||0)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function curMonth(){return `${cursor.getFullYear()}-${pad2(cursor.getMonth()+1)}`}
function monthEntries(){return state.entries.filter(e=>monthKey(e.date)===curMonth())}
function sum(list){return list.reduce((a,e)=>a+Number(e.amount||0),0)}
function totals(){
  const es=monthEntries();
  const income=sum(es.filter(e=>e.kind==="income"));
  const expense=sum(es.filter(e=>e.kind==="expense"));
  const billsDue=state.bills.filter(b=>b.active!==false);
  const billsTotal=sum(billsDue.map(b=>({amount:b.amount})));
  const billsPaid=sum(billsDue.filter(b=>state.paid[curMonth()+":"+b.id]).map(b=>({amount:b.amount})));
  const saved=sum(es.filter(e=>e.kind==="save"));
  const safe=income-expense-billsTotal-saved;
  const now=new Date(), sameMonth=curMonth()===localISO(now).slice(0,7);
  const daysInMonth=new Date(cursor.getFullYear(),cursor.getMonth()+1,0).getDate();
  const daysLeft=sameMonth?Math.max(1,daysInMonth-now.getDate()+1):daysInMonth;
  const testSpend=sum(es.filter(e=>e.area==="mesas"&&e.category==="Compra de teste"));
  const funded=sum(es.filter(e=>e.category==="Saque de Funded"));
  const vakaalyIn=sum(es.filter(e=>e.area==="vakaaly"&&e.kind==="income"));
  const vakaalyOut=sum(es.filter(e=>e.area==="vakaaly"&&e.kind==="expense"));
  const incomeCasa=sum(es.filter(e=>e.area==="casa"&&e.kind==="income"));
  const expenseCasa=sum(es.filter(e=>e.area==="casa"&&e.kind==="expense"));
  const expenseMesas=sum(es.filter(e=>e.area==="mesas"&&e.kind==="expense"));
  const expenseOther=expense-expenseCasa-expenseMesas-vakaalyOut;
  return{es,income,expense,incomeCasa,expenseCasa,expenseMesas,expenseOther,billsDue,billsTotal,billsPaid,saved,safe,daysLeft,perDay:safe/daysLeft,testSpend,funded,vakaalyIn,vakaalyOut};
}
function monthProgress(){
  const now=new Date(), dim=new Date(cursor.getFullYear(),cursor.getMonth()+1,0).getDate();
  if(curMonth()<localISO(now).slice(0,7))return 100;
  if(curMonth()>localISO(now).slice(0,7))return 0;
  return Math.min(100,now.getDate()/dim*100);
}
let lastHeroValue=null, heroAnim=null;
function animateHero(){
  const el=document.querySelector("#heroValue"); if(!el)return;
  const target=Number(el.dataset.value||0);
  if(state.hidden||matchMedia("(prefers-reduced-motion: reduce)").matches){el.textContent=money(target);lastHeroValue=target;return}
  const from=lastHeroValue===null?0:lastHeroValue;
  lastHeroValue=target;
  if(from===target){el.textContent=money(target);return}
  cancelAnimationFrame(heroAnim);
  const start=performance.now(), dur=650;
  const step=now=>{const k=Math.min(1,(now-start)/dur), e=1-Math.pow(1-k,3);
    el.textContent=BRL.format(from+(target-from)*e);
    if(k<1)heroAnim=requestAnimationFrame(step)};
  heroAnim=requestAnimationFrame(step);
}
const navItems=[["hoje","⌂","Hoje"],["caixinhas","▦","Caixinhas"],["extrato","≡","Extrato"],["revisao","✓","Revisão"]];
function renderNav(){
  const html=navItems.map(([id,icon,label])=>`<button type="button" data-view="${id}" class="${view===id?"active":""}"><span>${icon}</span>${label}</button>`).join("");
  $("#sideNav").innerHTML=html;
  document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{view=b.dataset.view;closeDrawer();render()});
}
function exception(t){
  const unpaid=t.billsDue.filter(b=>!state.paid[curMonth()+":"+b.id]);
  const cap=state.settings.testCap;
  if(t.safe<0)return{ok:false,title:"A sobra segura ficou negativa",sub:"Olhe contas e gastos antes de qualquer compra nova."};
  if(cap&&t.testSpend>=cap*.7)return{ok:false,title:"Teto de testes quase fechado",sub:`${money(t.testSpend)} de ${money(cap)} usados neste mês.`};
  if(unpaid.length)return{ok:false,title:`${unpaid.length} conta${unpaid.length>1?"s":""} ainda em aberto`,sub:"A sobra já desconta todas, pagas ou não."};
  if(!t.es.length)return{ok:true,title:"Mês limpo para começar",sub:"Lance a renda primeiro e a sobra segura aparece aqui."};
  return{ok:true,title:"Está tudo sob controle",sub:"Nada pede ação agora."};
}
function line(area,icon,title,sub,value,detail){
 return `<button class="line-card" type="button" data-line="${area}">
  <span class="line-icon ${area}">${icon}</span>
  <span><h3>${title}</h3><p>${sub}</p></span>
  <span class="line-value">${value}<small>${detail}</small></span></button>`;
}
function renderHoje(){
 const t=totals(), ex=exception(t);
 const cap=state.settings.testCap||0, capPct=cap?Math.min(100,t.testSpend/cap*100):0;
 const caixaTestes=state.settings.testAvg?Math.floor((state.boxes.giro||0)/state.settings.testAvg):0;
 $("#view-hoje").innerHTML=`
 <div class="home-grid">
  <div>
   <section class="hero ${t.safe<0?"neg":""}" aria-label="Sobra segura">
    <div class="hero-label">Sobra segura do mês</div>
    <div class="hero-value" id="heroValue" data-value="${t.safe}">${money(t.safe)}</div>
    <div class="hero-sub">≈ <strong>${money(t.perDay)}</strong> por dia nos próximos ${t.daysLeft} dias</div>
    <div class="rhythm" aria-hidden="true"><i style="width:${t.income?Math.max(0,Math.min(100,t.safe/t.income*100)):0}%"></i></div>
    <div class="hero-meta"><span>Entrou ${money(t.income)}</span><span>Contas ${money(t.billsTotal)}</span></div>
    <div class="month-progress" aria-hidden="true"><i style="width:${monthProgress()}%"></i></div>
    <div class="hero-meta"><span>Mês ${Math.round(monthProgress())}% percorrido</span><span>${t.daysLeft} dia${t.daysLeft>1?"s":""} restantes</span></div>
    <button class="link-btn" type="button" id="howSafe">Como cheguei aqui</button>
   </section>
   <div class="exception ${ex.ok?"ok":""}"><span class="dot"></span><p><strong>${ex.title}</strong><br><small>${ex.sub}</small></p></div>
   <div class="quick">
     <button type="button" data-quick="income"><span>↓</span>Renda</button>
     <button type="button" data-quick="expense"><span>↑</span>Gasto</button>
     <button type="button" data-quick="test"><span>◎</span>Teste</button>
     <button type="button" data-quick="funded"><span>◆</span>Saque</button>
   </div>
  </div>
  <div class="lines">
    ${line("casa","C","Casa","Renda, contas e gastos da casa",money(t.incomeCasa-t.expenseCasa-t.billsTotal),`${money(t.billsPaid)} de contas pagas`)}
    ${line("mesas","M","Mesas","Testes, Funded e giro",money(state.boxes.giro),`caixa: ${caixaTestes} de 5 testes · teto ${Math.round(capPct)}%`)}
    ${line("vakaaly","V","Vakaaly","Projeto e assinantes",money(t.vakaalyIn-t.vakaalyOut),`${state.settings.subscribers} de ${state.settings.subscriberGoal} Premium`)}
    <section class="card">
      <h3>Posso comprar um teste?</h3>
      <p class="muted">Semáforo com a sua regra: grana em mãos, contas pagas, reserva separada e teto do mês.</p>
      <button class="primary" type="button" id="canTest">Conferir agora</button>
    </section>
  </div>
 </div>`;
 $("#howSafe").onclick=()=>openSheet("Como cheguei aqui",`
   <div class="row"><span>Renda do mês</span><strong class="amount pos">${money(t.income)}</strong></div>
   <div class="row"><span>Gastos da Casa</span><strong class="amount neg">− ${money(t.expenseCasa)}</strong></div>
   <div class="row"><span>Mesas (testes e taxas)</span><strong class="amount neg">− ${money(t.expenseMesas)}</strong></div>
   <div class="row"><span>Custos do Vakaaly</span><strong class="amount neg">− ${money(t.vakaalyOut)}</strong></div>
   ${t.expenseOther?`<div class="row"><span>Outros gastos</span><strong class="amount neg">− ${money(t.expenseOther)}</strong></div>`:""}
   <div class="row"><span>Contas fixas do mês</span><strong class="amount neg">− ${money(t.billsTotal)}</strong></div>
   <div class="row"><span>Guardado nas caixinhas</span><strong class="amount neg">− ${money(t.saved)}</strong></div>
   <div class="row"><span><strong>Sobra segura</strong></span><strong class="amount">${money(t.safe)}</strong></div>
   <p class="muted">É o número que pode gastar sem furar conta nem reserva. Saque de Funded não é salário: ele nasce destinado à reserva e à reposição de testes.</p>`);
 document.querySelectorAll("[data-quick]").forEach(b=>b.onclick=()=>quick(b.dataset.quick));
 document.querySelectorAll("[data-line]").forEach(b=>b.onclick=()=>lineDetail(b.dataset.line));
 $("#canTest").onclick=canTest;
 animateHero();
}
function lineDetail(area){
 const t=totals();
 if(area==="casa"){
   openSheet("Casa",`
    <div class="kpis"><div class="kpi">Renda da Casa<strong>${money(t.incomeCasa)}</strong></div><div class="kpi">Gastos da Casa<strong>${money(t.expenseCasa)}</strong></div><div class="kpi">Contas<strong>${money(t.billsTotal)}</strong></div></div>
    <p class="muted small">Só Casa aqui. Teste de mesa e custo do Vakaaly ficam nas linhas deles, sem dupla contagem.</p>
    <h3 style="margin-top:22px">Contas fixas</h3>
    ${t.billsDue.length?t.billsDue.map(b=>`<div class="row"><span><strong>${esc(b.name)}</strong><br><small class="muted">vence dia ${b.dueDay}</small></span><span><strong class="amount">${money(b.amount)}</strong> <button class="secondary ${state.paid[curMonth()+":"+b.id]?"paid":""}" data-pay="${b.id}" aria-pressed="${!!state.paid[curMonth()+":"+b.id]}">${state.paid[curMonth()+":"+b.id]?"Paga ✓ · reabrir":"Marcar paga"}</button></span></div>`).join(""):`<p class="muted">Nenhuma conta fixa cadastrada.</p>`}
    <div class="actions"><button class="secondary" id="addBill">Nova conta fixa</button><button class="primary" id="goExtrato">Ver extrato</button></div>`);
   document.querySelectorAll("[data-pay]").forEach(b=>b.onclick=()=>{const k=curMonth()+":"+b.dataset.pay;state.paid[k]=!state.paid[k];save();render();lineDetail("casa");toast(state.paid[k]?"Conta marcada como paga":"Conta reaberta")});
   $("#addBill").onclick=addBill; $("#goExtrato").onclick=()=>{closeSheet();view="extrato";render()};
 }
 if(area==="mesas"){
   const cap=state.settings.testCap, pct=cap?Math.min(100,t.testSpend/cap*100):0;
   openSheet("Mesas proprietárias",`
    <div class="row"><span>Caixa de giro</span><strong class="amount">${money(state.boxes.giro)}</strong></div>
    <div class="row"><span>Testes que a caixa cobre</span><strong>${state.settings.testAvg?Math.floor(state.boxes.giro/state.settings.testAvg):0} de 5</strong></div>
    <p><strong>Teto do mês:</strong> ${money(t.testSpend)} de ${money(cap)}</p>
    <div class="progress ${pct>=100?"red":pct>=70?"amber":""}"><i style="width:${pct}%"></i></div>
    <div class="row"><span>Saques de Funded no mês</span><strong class="amount pos">${money(t.funded)}</strong></div>
    <p class="muted">Método: caixa para pelo menos 5 testes, 2–3 Funded + 1 desafio ativo, risco maior no teste e menor na Funded.</p>
    <div class="actions"><button class="secondary" id="sheetTest">Comprar teste</button><button class="primary" id="sheetFunded">Registrar saque</button></div>`);
   $("#sheetTest").onclick=()=>quick("test"); $("#sheetFunded").onclick=()=>quick("funded");
 }
 if(area==="vakaaly"){
   const gross=state.settings.subscribers*state.settings.premiumPrice;
   openSheet("Vakaaly",`
    <div class="row"><span>Resultado do projeto no mês</span><strong class="amount">${money(t.vakaalyIn-t.vakaalyOut)}</strong></div>
    <div class="row"><span>Assinantes Premium</span><strong>${state.settings.subscribers} de ${state.settings.subscriberGoal}</strong></div>
    <div class="progress"><i style="width:${Math.min(100,state.settings.subscribers/state.settings.subscriberGoal*100)}%"></i></div>
    <p class="muted">Receita bruta atual pela conta simples: ${money(gross)}/mês, antes de taxas e impostos. Meta de ${state.settings.subscriberGoal} assinantes é referência, não promessa.</p>
    <div class="actions"><button class="secondary" id="vakCost">Custo do Vakaaly</button><button class="primary" id="vakIncome">Receita do Vakaaly</button></div>`);
   $("#vakCost").onclick=()=>entryForm({kind:"expense",area:"vakaaly",category:"Custo do Vakaaly"});
   $("#vakIncome").onclick=()=>entryForm({kind:"income",area:"vakaaly",category:"Receita do Vakaaly"});
 }
}
function renderCaixinhas(){
 const t=totals();
 const months=t.billsTotal?(state.boxes.reserva/t.billsTotal):0;
 const boxes=[
  ["reserva","Reserva","Sua estabilidade antes de qualquer risco",`${months.toFixed(1).replace(".",",")} meses de contas fixas`],
  ["giro","Giro de Testes","Caixa separada para desafios de mesa",`${state.settings.testAvg?Math.floor(state.boxes.giro/state.settings.testAvg):0} de 5 testes cobertos`],
  ["vakaaly","Vakaaly","Domínio, e-mail e custos do projeto","Projeto não mistura com casa"]];
 $("#view-caixinhas").innerHTML=`<div class="grid three">${boxes.map(([id,name,sub,detail])=>`
  <section class="card"><span class="pill">${name}</span><h2 style="font-size:34px;margin:14px 0 4px">${money(state.boxes[id])}</h2>
  <p class="muted">${sub}</p><p><strong>${detail}</strong></p>
  <div class="actions"><button class="secondary" data-box-out="${id}">Retirar</button><button class="primary" data-box-in="${id}">Guardar</button></div></section>`).join("")}</div>
  <section class="card" style="margin-top:14px"><h3>Divisão da sobra em cascata</h3>
  <p class="muted">Primeiro reserva, depois giro de testes dentro do teto, depois você, e a folga vira reserva no fechamento.</p>
  <button class="primary" id="splitBtn" type="button">Dividir um valor</button></section>`;
 document.querySelectorAll("[data-box-in]").forEach(b=>b.onclick=()=>boxForm(b.dataset.boxIn,1));
 document.querySelectorAll("[data-box-out]").forEach(b=>b.onclick=()=>boxForm(b.dataset.boxOut,-1));
 $("#splitBtn").onclick=splitForm;
}
function renderExtrato(){
 const es=[...monthEntries()].sort((a,b)=>b.date.localeCompare(a.date));
 if(!es.length){$("#view-extrato").innerHTML=`<section class="card empty"><div class="big">≡</div><h2>Nada lançado neste mês</h2><p class="muted">Toque no + e lance em poucos segundos.</p><button class="primary" onclick="document.querySelector('#fab').click()">Lançar agora</button></section>`;return}
 let html="",last="";
 for(const e of es){
  if(e.date!==last){last=e.date;html+=`<h3 class="day-title">${capFirst(new Date(e.date+"T12:00").toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"}))}</h3>`}
  html+=`<div class="card" style="padding:6px 18px;margin-bottom:10px"><div class="row">
   <span><strong>${esc(e.description||e.category)}</strong><br><small class="muted">${esc(e.category)} · ${esc(areaLabel(e.area))}</small></span>
   <span><strong class="amount ${e.kind==="income"?"pos":"neg"}">${e.kind==="income"?"+":"−"} ${money(e.amount)}</strong>
   <button class="secondary" data-del="${e.id}" aria-label="Apagar lançamento">Apagar</button></span></div></div>`;
 }
 $("#view-extrato").innerHTML=html+`<div class="actions"><button class="secondary" id="exportCsv">Exportar CSV</button><button class="secondary" id="exportJson">Backup JSON</button></div>`;
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{pushUndo();state.entries=state.entries.filter(e=>e.id!==b.dataset.del);save();render();toast("Lançamento apagado",true)});
 $("#exportCsv").onclick=exportCsv; $("#exportJson").onclick=exportJson;
}
function renderRevisao(){
 const t=totals();
 const gross=state.settings.subscribers*state.settings.premiumPrice;
 $("#view-revisao").innerHTML=`<div class="grid two">
  <section class="card"><h2>Revisão de 2 minutos</h2>
   <div class="check"><b>1</b><span><strong>Sobra segura</strong><br><span class="muted">${money(t.safe)} · ≈ ${money(t.perDay)}/dia</span></span></div>
   <div class="check"><b>2</b><span><strong>Contas</strong><br><span class="muted">${money(t.billsPaid)} pagas de ${money(t.billsTotal)}</span></span></div>
   <div class="check"><b>3</b><span><strong>Testes</strong><br><span class="muted">${money(t.testSpend)} de ${money(state.settings.testCap)} do teto</span></span></div>
   <div class="check"><b>4</b><span><strong>Reserva</strong><br><span class="muted">${money(state.boxes.reserva)} guardados</span></span></div>
  </section>
  <section class="card"><h2>Metas e plano</h2>
   <div class="row"><span>Assinantes Premium</span><strong>${state.settings.subscribers} de ${state.settings.subscriberGoal}</strong></div>
   <div class="row"><span>Receita bruta simples</span><strong>${money(gross)}/mês</strong></div>
   <div class="row"><span>Norte pessoal</span><strong>US$ 5.000/mês consistente</strong></div>
   <p class="muted">Emprego e renda estável vêm primeiro. Meta não é promessa: é direção para decidir sem pressão.</p>
   <button class="primary" id="settingsBtn" type="button">Ajustar plano</button>
  </section>
  <section class="card"><h2>Dados</h2><p class="muted">Tudo fica no localStorage deste navegador. Trocar de aparelho ou limpar o navegador apaga os dados se não houver backup.</p>
   <div class="actions"><button class="secondary" id="demoBtn" type="button">Ver demonstração</button><button class="secondary" id="importBtn" type="button">Importar backup</button></div>
   <div class="actions"><button class="secondary" id="resetBtn" type="button">Apagar tudo e começar do zero</button></div>
   <input type="file" id="importFile" accept="application/json" hidden>
  </section>
  <section class="card"><h2>Como usar bem</h2><p class="muted">Lance a renda quando cair, marque contas pagas, guarde antes de gastar e só compre teste com o semáforo verde. O HUD mostra uma decisão por vez; o detalhe abre no toque.</p></section>
 </div>`;
 $("#settingsBtn").onclick=settingsForm;
 $("#demoBtn").onclick=loadDemo;
 $("#resetBtn").onclick=confirmReset;
 $("#importBtn").onclick=()=>$("#importFile").click();
 $("#importFile").onchange=importJson;
}
function render(){
 renderNav();
 $("#viewTitle").textContent=navItems.find(n=>n[0]===view)[2];
 $("#monthLabel").textContent=capFirst(cursor.toLocaleDateString("pt-BR",{month:"long",year:"numeric"}));
 $("#demoBanner").hidden=!state.demo;
 $("#privacyBtn").textContent=state.hidden?"Mostrar valores":"Ocultar valores";
 navItems.forEach(([id])=>$("#view-"+id).hidden=view!==id);
 ({hoje:renderHoje,caixinhas:renderCaixinhas,extrato:renderExtrato,revisao:renderRevisao}[view])();
}
function openDrawer(){
 document.body.classList.add("drawer-open");
 $("#drawerBackdrop").hidden=false;
 $("#menuBtn").setAttribute("aria-expanded","true");
 $("#menuBtn").setAttribute("aria-label","Fechar menu");
 $("#drawerClose").focus();
}
function closeDrawer(){
 const wasOpen=document.body.classList.contains("drawer-open");
 document.body.classList.remove("drawer-open");
 $("#drawerBackdrop").hidden=true;
 $("#menuBtn").setAttribute("aria-expanded","false");
 $("#menuBtn").setAttribute("aria-label","Abrir menu");
 if(wasOpen&&matchMedia("(max-width:899px)").matches)$("#menuBtn").focus();
}
$("#menuBtn").onclick=()=>document.body.classList.contains("drawer-open")?closeDrawer():openDrawer();
$("#drawerClose").onclick=closeDrawer;
$("#drawerBackdrop").onclick=closeDrawer;
matchMedia("(min-width:900px)").addEventListener?.("change",e=>{if(e.matches)closeDrawer()});
function openSheet(title,html){$("#sheetTitle").textContent=title;$("#sheetBody").innerHTML=html;$("#sheetBackdrop").hidden=false}
function closeSheet(){$("#sheetBackdrop").hidden=true}
$("#sheetClose").onclick=closeSheet;
$("#sheetBackdrop").addEventListener("click",e=>{if(e.target.id==="sheetBackdrop")closeSheet()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeDrawer();closeSheet()}});
function pushUndo(){undoState=JSON.stringify(state)}
function toast(msg,canUndo=false){
 $("#toastText").textContent=msg; $("#toastUndo").hidden=!canUndo; $("#toast").hidden=false;
 clearTimeout(toastTimer); toastTimer=setTimeout(()=>$("#toast").hidden=true,4200);
}
$("#toastUndo").onclick=()=>{if(undoState){state=JSON.parse(undoState);save();render()} $("#toast").hidden=true;toast("Desfeito")};
function quick(type){
 if(type==="income")entryForm({kind:"income",area:"casa",category:"Salário"});
 if(type==="expense")entryForm({kind:"expense",area:"casa",category:"Gasto"});
 if(type==="test")canTest();
 if(type==="funded")fundedForm();
}
function entryForm(pref={}){
 const cats=pref.area==="mesas"?["Compra de teste","Saque de Funded","Taxa de mesa"]:pref.area==="vakaaly"?["Custo do Vakaaly","Receita do Vakaaly"]:pref.kind==="income"?["Salário","Renda extra","Sobra anterior"]:["Moradia","Alimentação","Transporte","Saúde","Lazer","Assinaturas","Gasto"];
 openSheet(pref.kind==="income"?"Lançar renda":"Lançar gasto",`
  <form id="entryForm">
   <div class="field"><label>Valor</label><input class="money-input" name="amount" inputmode="decimal" placeholder="0,00" required autofocus></div>
   <div class="field"><label>Categoria</label><div class="chips">${cats.map((c,i)=>`<button type="button" class="chip ${c===pref.category||(!pref.category&&i===0)?"active":""}" data-cat="${c}">${c}</button>`).join("")}</div></div>
   <div class="field"><label>Descrição (opcional)</label><input name="description" placeholder="Ex.: mercado, aluguel, teste 5k"></div>
   <div class="field"><label>Data</label><input type="date" name="date" value="${todayISO()}"></div>
   <p class="muted" id="preview"></p>
   <div class="actions"><button type="button" class="secondary" id="cancelForm">Cancelar</button><button class="primary">Salvar</button></div>
  </form>`);
 let category=pref.category||cats[0];
 const kindFor=c=>c==="Receita do Vakaaly"||c==="Saque de Funded"?"income":c==="Custo do Vakaaly"||c==="Compra de teste"?"expense":pref.kind;
 const amountInput=document.querySelector("[name=amount]");
 const updPreview=()=>{const v=parseMoney(amountInput.value);const t=totals();const next=kindFor(category)==="income"?t.safe+v:t.safe-v;
  $("#preview").textContent=v?`Sobra segura vira ${money(next)}.`:"";
  $("#sheetTitle").textContent=kindFor(category)==="income"?"Lançar renda":"Lançar gasto";};
 document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{category=b.dataset.cat;document.querySelectorAll("[data-cat]").forEach(x=>x.classList.toggle("active",x===b));updPreview()});
 amountInput.oninput=updPreview;
 $("#cancelForm").onclick=closeSheet;
 $("#entryForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const amount=parseMoney(f.get("amount"));if(!amount)return;
  pushUndo();state.demo=false;state.entries.push({id:uid(),kind:kindFor(category),area:pref.area||"casa",category,description:f.get("description"),date:f.get("date")||todayISO(),amount});
  save();closeSheet();render();toast("Lançado",true)};
}
function parseMoney(v){return Math.abs(Number(String(v).replace(/\./g,"").replace(",","."))||0)}
function addBill(){
 openSheet("Nova conta fixa",`<form id="billForm">
  <div class="field"><label>Nome</label><input name="name" required placeholder="Aluguel, energia, internet"></div>
  <div class="field"><label>Valor mensal</label><input name="amount" inputmode="decimal" required placeholder="0,00"></div>
  <div class="field"><label>Dia de vencimento</label><input name="dueDay" type="number" min="1" max="31" value="10"></div>
  <div class="actions"><button type="button" class="secondary" id="cancelBill">Cancelar</button><button class="primary">Salvar conta</button></div></form>`);
 $("#cancelBill").onclick=closeSheet;
 $("#billForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);pushUndo();
  state.demo=false;state.bills.push({id:uid(),name:f.get("name"),amount:parseMoney(f.get("amount")),dueDay:Number(f.get("dueDay")||10),active:true});
  save();closeSheet();render();toast("Conta fixa cadastrada",true)};
}
function canTest(){
 openSheet("Posso comprar um teste?",`
  <div class="field"><label>Valor do teste</label><input id="testPrice" inputmode="decimal" value="${String(state.settings.testAvg||0).replace(".",",")}"></div>
  <div class="field"><label>Mesa / descrição</label><input id="testName" placeholder="Ex.: teste 5k CFD"></div>
  <div id="testChecks"></div>
  <div id="testVerdict"></div>
  <div class="actions"><button type="button" class="secondary" id="waitTest">Esperar</button><button type="button" class="primary" id="buyTest">Registrar compra</button></div>`);
 let armed=false;
 const evaluate=()=>{
  const t=totals(), price=parseMoney($("#testPrice").value);
  const checks=[
   [t.income>0,"Grana em mãos","Renda lançada neste mês",false],
   [t.billsDue.every(b=>state.paid[curMonth()+":"+b.id]),"Contas pagas","Todas as contas fixas marcadas",false],
   [state.boxes.reserva>0,"Reserva separada","Caixinha de reserva com valor",false],
   [t.testSpend+price<=state.settings.testCap,"Dentro do teto",`${money(t.testSpend)} + ${money(price)} de ${money(state.settings.testCap)}`,true],
   [t.safe-price>=0,"Sobra continua positiva",`Depois da compra: ${money(t.safe-price)}`,true]];
  const hardFail=checks.some(c=>!c[0]&&c[3]);
  const anyFail=checks.some(c=>!c[0]);
  const level=!anyFail?"green":hardFail?"red":"amber";
  $("#testChecks").innerHTML=checks.map(([ok,title,sub])=>`<div class="check ${ok?"":"no"}"><b>${ok?"✓":"!"}</b><span><strong>${title}</strong><br><span class="muted">${sub}</span></span></div>`).join("");
  $("#testVerdict").innerHTML=`<div class="semaphore ${level}"><strong>${level==="green"?"Semáforo verde.":level==="amber"?"Semáforo amarelo.":"Semáforo vermelho."}</strong>
   <span class="muted">${level==="green"?`Teste de ${money(price)} cabe na regra.`:"Esperar também é gestão. Nada aqui bloqueia você, só mostra o custo da decisão."}</span>
   ${level==="red"&&armed?`<br><strong>Confirmar mesmo assim?</strong> <span class="muted">Toque de novo em “Registrar mesmo assim” para gravar.</span>`:""}</div>`;
  $("#buyTest").textContent=level==="red"?(armed?"Registrar mesmo assim":"Registrar compra"):"Registrar compra";
  return{price,level};
 };
 evaluate();
 $("#testPrice").oninput=()=>{armed=false;evaluate()};
 $("#waitTest").onclick=closeSheet;
 $("#buyTest").onclick=()=>{const{price,level}=evaluate();if(!price)return;
  if(level==="red"&&!armed){armed=true;evaluate();return}
  pushUndo();state.demo=false;
  state.entries.push({id:uid(),kind:"expense",area:"mesas",category:"Compra de teste",description:$("#testName").value,date:todayISO(),amount:price});
  state.boxes.giro=Math.max(0,state.boxes.giro-price);save();closeSheet();render();toast("Teste registrado",true)};
}
function fundedForm(){
 openSheet("Saque de Funded",`
  <p class="muted">Saque não é salário. Ele nasce destinado: primeiro reserva, depois reposição da caixa de testes.</p>
  <div class="field"><label>Valor líquido recebido</label><input class="money-input" id="fundedAmount" inputmode="decimal" placeholder="0,00"></div>
  <div class="field"><label>Descrição (opcional)</label><input id="fundedDesc" placeholder="Ex.: saque Lucid, conta 50k"></div>
  <div class="field"><label>Para reserva: <span id="reservePctLabel">50%</span></label><input type="range" id="reservePct" min="0" max="100" value="50"></div>
  <p id="fundedPreview" class="muted"></p>
  <div class="actions"><button type="button" class="secondary" id="cancelFunded">Cancelar</button><button type="button" class="primary" id="saveFunded">Registrar saque</button></div>`);
 const upd=()=>{const v=parseMoney($("#fundedAmount").value),p=Number($("#reservePct").value);
  $("#reservePctLabel").textContent=p+"%";
  $("#fundedPreview").textContent=v?`Prévia: ${money(v*p/100)} para Reserva · ${money(v*(100-p)/100)} para Giro de Testes`:"Digite o valor para ver a prévia em R$ da distribuição."};
 $("#fundedAmount").oninput=upd; $("#reservePct").oninput=upd; upd(); $("#cancelFunded").onclick=closeSheet;
 $("#saveFunded").onclick=()=>{const v=parseMoney($("#fundedAmount").value),p=Number($("#reservePct").value);if(!v)return;pushUndo();state.demo=false;
  state.entries.push({id:uid(),kind:"income",area:"mesas",category:"Saque de Funded",description:$("#fundedDesc").value||"Saque de conta financiada",date:todayISO(),amount:v});
  state.entries.push({id:uid(),kind:"save",area:"mesas",category:"Distribuição de saque",description:"Reserva + reposição",date:todayISO(),amount:v});
  state.boxes.reserva+=v*p/100; state.boxes.giro+=v*(100-p)/100;
  save();closeSheet();render();toast("Saque distribuído",true)};
}
function boxForm(box,dir){
 const names={reserva:"Reserva",giro:"Giro de Testes",vakaaly:"Vakaaly"};
 openSheet((dir>0?"Guardar em ":"Retirar de ")+names[box],`
  <div class="field"><label>Valor</label><input class="money-input" id="boxAmount" inputmode="decimal" placeholder="0,00"></div>
  <div class="actions"><button type="button" class="secondary" id="cancelBox">Cancelar</button><button type="button" class="primary" id="saveBox">Confirmar</button></div>`);
 $("#cancelBox").onclick=closeSheet;
 $("#saveBox").onclick=()=>{const v=parseMoney($("#boxAmount").value);if(!v)return;pushUndo();
  state.demo=false;state.boxes[box]=Math.max(0,state.boxes[box]+dir*v);
  if(dir>0)state.entries.push({id:uid(),kind:"save",area:box==="giro"?"mesas":box,category:"Guardado em "+names[box],description:"",date:todayISO(),amount:v});
  save();closeSheet();render();toast(dir>0?"Guardado":"Retirado",true)};
}
function splitForm(){
 openSheet("Dividir a sobra",`
  <div class="field"><label>Valor para dividir</label><input class="money-input" id="splitAmount" inputmode="decimal" placeholder="0,00"></div>
  <p class="muted" id="splitPreview">Referência: 50% reserva · 25% giro de testes · 15% você · 10% folga. Você e Folga não viram caixinha: ficam na sobra segura para gastar sem culpa e absorver imprevisto.</p>
  <div class="actions"><button type="button" class="secondary" id="cancelSplit">Cancelar</button><button type="button" class="primary" id="saveSplit">Aplicar divisão</button></div>`);
 $("#splitAmount").oninput=()=>{const v=parseMoney($("#splitAmount").value);
  $("#splitPreview").textContent=v?`Reserva ${money(v*.5)} · Giro ${money(v*.25)} · Você ${money(v*.15)} e Folga ${money(v*.1)} ficam na sobra segura (não viram caixinha).`:"Referência: 50% reserva · 25% giro de testes · 15% você · 10% folga. Você e Folga ficam na sobra segura."};
 $("#cancelSplit").onclick=closeSheet;
 $("#saveSplit").onclick=()=>{const v=parseMoney($("#splitAmount").value);if(!v)return;pushUndo();
  state.demo=false;state.boxes.reserva+=v*.5;state.boxes.giro+=v*.25;
  state.entries.push({id:uid(),kind:"save",area:"casa",category:"Divisão da sobra",description:"Reserva + giro",date:todayISO(),amount:v*.75});
  save();closeSheet();render();toast("Sobra dividida",true)};
}
function settingsForm(){
 const s=state.settings;
 openSheet("Ajustar plano",`<form id="settingsForm">
  <div class="field"><label>Teto mensal de testes (R$)</label><input name="testCap" inputmode="decimal" value="${s.testCap}"></div>
  <div class="field"><label>Valor médio de um teste (R$)</label><input name="testAvg" inputmode="decimal" value="${s.testAvg}"></div>
  <div class="field"><label>Preço do Premium Vakaaly (R$)</label><input name="premiumPrice" inputmode="decimal" value="${s.premiumPrice}"></div>
  <div class="field"><label>Assinantes atuais</label><input name="subscribers" type="number" min="0" value="${s.subscribers}"></div>
  <div class="field"><label>Meta de assinantes</label><input name="subscriberGoal" type="number" min="1" value="${s.subscriberGoal}"></div>
  <div class="actions"><button type="button" class="secondary" id="cancelSettings">Cancelar</button><button class="primary">Salvar plano</button></div></form>`);
 $("#cancelSettings").onclick=closeSheet;
 $("#settingsForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
  state.settings={testCap:parseMoney(f.get("testCap")),testAvg:parseMoney(f.get("testAvg")),premiumPrice:parseMoney(f.get("premiumPrice")),
   subscribers:Number(f.get("subscribers")||0),subscriberGoal:Number(f.get("subscriberGoal")||200)};
  save();closeSheet();render();toast("Plano ajustado")};
}
function download(name,content,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();URL.revokeObjectURL(a.href)}
function exportCsv(){
 const rows=[["data","tipo","area","categoria","descricao","valor"],...state.entries.map(e=>[e.date,e.kind,e.area,e.category,e.description||"",String(e.amount).replace(".",",")])];
 download("gestor-financeiro-extrato.csv",rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(";")).join("\n"),"text/csv;charset=utf-8");
}
function exportJson(){download("gestor-financeiro-backup.json",JSON.stringify(state,null,2),"application/json")}
function importJson(e){
 const file=e.target.files[0];if(!file)return;
 file.text().then(txt=>{try{const data=JSON.parse(txt);pushUndo();state={...blank(),...data,demo:false};save();render();toast("Backup importado",true)}catch{toast("Arquivo inválido")}});
}
function loadDemo(){
 pushUndo();const d=todayISO(),m=curMonth();
 state={...blank(),demo:true,
  entries:[
   {id:uid(),kind:"income",area:"casa",category:"Salário",description:"Exemplo de renda",date:d,amount:3200},
   {id:uid(),kind:"expense",area:"casa",category:"Alimentação",description:"Exemplo de gasto",date:d,amount:420},
   {id:uid(),kind:"expense",area:"vakaaly",category:"Custo do Vakaaly",description:"Exemplo de custo do projeto",date:d,amount:60}],
  bills:[{id:"demo-aluguel",name:"Aluguel (exemplo)",amount:800,dueDay:10,active:true},{id:"demo-internet",name:"Internet (exemplo)",amount:120,dueDay:15,active:true}],
  paid:{},boxes:{reserva:1500,giro:570,vakaaly:100},
  settings:{testCap:400,testAvg:190,premiumPrice:29.9,subscribers:0,subscriberGoal:200}};
 save();view="hoje";render();toast("Demonstração carregada",true);
}
$("#fab").onclick=()=>{
 openSheet("Lançar",`<div class="grid">
  <button class="line-card" type="button" data-fab="income"><span class="line-icon casa">↓</span><span><h3>Renda</h3><p>Salário ou entrada</p></span><span>›</span></button>
  <button class="line-card" type="button" data-fab="expense"><span class="line-icon vakaaly">↑</span><span><h3>Gasto</h3><p>Casa ou projeto</p></span><span>›</span></button>
  <button class="line-card" type="button" data-fab="test"><span class="line-icon mesas">◎</span><span><h3>Comprar teste</h3><p>Com semáforo da regra</p></span><span>›</span></button>
  <button class="line-card" type="button" data-fab="funded"><span class="line-icon mesas">◆</span><span><h3>Saque de Funded</h3><p>Reserva + reposição</p></span><span>›</span></button>
 </div>`);
 document.querySelectorAll("[data-fab]").forEach(b=>b.onclick=()=>quick(b.dataset.fab));
};
$("#prevMonth").onclick=()=>{cursor.setMonth(cursor.getMonth()-1);render()};
$("#nextMonth").onclick=()=>{cursor.setMonth(cursor.getMonth()+1);render()};
$("#privacyBtn").onclick=()=>{state.hidden=!state.hidden;save();render()};
function confirmReset(){
 openSheet("Começar do zero?",`
  <div class="confirm-box"><strong>Isso apaga tudo neste navegador:</strong>
  <span>lançamentos, contas fixas, caixinhas, plano e demonstração. Não tem volta depois que o aviso de desfazer sumir.</span></div>
  <p class="muted">Antes de apagar, baixe um backup JSON para poder importar depois.</p>
  <button type="button" class="secondary" id="backupBeforeReset">Baixar backup JSON</button>
  <div class="field"><label>Para confirmar, digite ZERAR</label><input id="resetWord" autocomplete="off" placeholder="ZERAR"></div>
  <div class="actions"><button type="button" class="secondary" id="cancelReset">Cancelar</button><button type="button" class="danger" id="doReset" disabled>Apagar tudo</button></div>`);
 $("#backupBeforeReset").onclick=exportJson;
 $("#cancelReset").onclick=closeSheet;
 $("#resetWord").oninput=e=>{$("#doReset").disabled=e.target.value.trim()!=="ZERAR"};
 $("#doReset").onclick=()=>{pushUndo();state=blank();save();closeSheet();render();toast("Começando do zero",true)};
}
$("#clearDemo").onclick=confirmReset;
function effectiveTheme(){
  const saved=document.documentElement.dataset.theme;
  if(saved==="dark"||saved==="light")return saved;
  return matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
}
function syncThemeButtons(){
  const dark=effectiveTheme()==="dark";
  document.querySelectorAll(".theme-toggle").forEach(b=>{
    if(b.classList.contains("theme-btn"))b.textContent=dark?"☀":"◐";
    else b.textContent=dark?"Tema claro":"Tema escuro";
    b.setAttribute("aria-pressed",String(dark));
  });
}
document.querySelectorAll(".theme-toggle").forEach(b=>b.onclick=()=>{
  const next=effectiveTheme()==="dark"?"light":"dark";
  document.documentElement.dataset.theme=next;
  try{localStorage.setItem("gestor-tema",next)}catch(e){}
  syncThemeButtons();
});
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",syncThemeButtons);
syncThemeButtons();
render();
requestAnimationFrame(()=>setTimeout(()=>{
  const sp=document.querySelector("#splash");
  if(sp){sp.classList.add("done");setTimeout(()=>sp.remove(),480)}
},matchMedia("(prefers-reduced-motion: reduce)").matches?0:520));
