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
function load(){try{const b=blank(),d=JSON.parse(localStorage.getItem(KEY)||"{}");
 return {...b,...d,boxes:{...b.boxes,...(d.boxes||{})},settings:{...b.settings,...(d.settings||{})},
 entries:Array.isArray(d.entries)?d.entries:[],bills:Array.isArray(d.bills)?d.bills:[],paid:d.paid||{}}}catch{return blank()}}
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
const navItems=[["hoje","⌂","Hoje"],["assistente","◉","Assistente"],["caixinhas","▦","Caixinhas"],["extrato","≡","Extrato"],["revisao","✓","Revisão"]];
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
      <button class="secondary assistant-open" type="button" id="openAssistant">Perguntar ao assistente</button>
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
 $("#openAssistant").onclick=()=>{view="assistente";render()};
 animateHero();
}
function lineDetail(area){
 const t=totals();
 if(area==="casa"){
   openSheet("Casa",`
    <div class="kpis"><div class="kpi">Renda da Casa<strong>${money(t.incomeCasa)}</strong></div><div class="kpi">Gastos da Casa<strong>${money(t.expenseCasa)}</strong></div><div class="kpi">Contas<strong>${money(t.billsTotal)}</strong></div></div>
    <p class="muted small">Só Casa aqui. Teste de mesa e custo do Vakaaly ficam nas linhas deles, sem dupla contagem.</p>
    <h3 style="margin-top:22px">Contas fixas</h3>
    ${state.bills.length?state.bills.map(b=>{const paid=!!state.paid[curMonth()+":"+b.id],paused=b.active===false;
     return `<div class="bill-row ${paused?"paused":""}">
      <div class="bill-main"><span><strong>${esc(b.name)}</strong>${paused?' <span class="pill amber">Pausada</span>':""}<br><small class="muted">vence dia ${b.dueDay}${paused?" · fora do cálculo":""}</small></span>
      <strong class="amount">${money(b.amount)}</strong></div>
      <div class="bill-actions">
       ${paused?"":`<button class="mini-btn ${paid?"paid":""}" data-pay="${b.id}" aria-pressed="${paid}">${paid?"Paga ✓ · desfazer":"Marcar paga"}</button>`}
       <button class="mini-btn" data-bill-edit="${b.id}">Editar</button>
       <button class="mini-btn" data-bill-pause="${b.id}">${paused?"Retomar":"Pausar"}</button>
       <button class="mini-btn danger-ghost" data-bill-del="${b.id}">Excluir</button>
      </div></div>`}).join(""):`<p class="muted">Nenhuma conta fixa cadastrada.</p>`}
    <div class="actions"><button class="secondary" id="addBill">Nova conta fixa</button><button class="primary" id="goExtrato">Ver extrato</button></div>`);
   document.querySelectorAll("[data-pay]").forEach(b=>b.onclick=()=>{const k=curMonth()+":"+b.dataset.pay;pushUndo();state.paid[k]=!state.paid[k];save();render();lineDetail("casa");toast(state.paid[k]?"Conta marcada como paga":"Pagamento desfeito",true)});
   document.querySelectorAll("[data-bill-edit]").forEach(b=>b.onclick=()=>billForm(state.bills.find(x=>x.id===b.dataset.billEdit)));
   document.querySelectorAll("[data-bill-pause]").forEach(b=>b.onclick=()=>{const bill=state.bills.find(x=>x.id===b.dataset.billPause);if(!bill)return;pushUndo();bill.active=bill.active===false;save();render();lineDetail("casa");toast(bill.active?"Conta retomada":"Conta pausada",true)});
   document.querySelectorAll("[data-bill-del]").forEach(b=>b.onclick=()=>confirmDeleteBill(b.dataset.billDel));
   $("#addBill").onclick=()=>billForm(); $("#goExtrato").onclick=()=>{closeSheet();view="extrato";render()};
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
/* Assistente sem IA: regra e cálculo sobre os lançamentos reais deste navegador. */
let assistantMessages=[];
let assistantTestValue="";
function assistantData(){
 const t=totals();
 const unpaid=t.billsDue.filter(b=>!state.paid[curMonth()+":"+b.id]);
 const unpaidTotal=sum(unpaid.map(b=>({amount:b.amount})));
 const reserve=state.boxes.reserva||0, giro=state.boxes.giro||0;
 const reserveGoal=t.billsTotal*3;
 const testAvg=state.settings.testAvg||0;
 const caixaGoal=testAvg*5;
 const cap=state.settings.testCap||0;
 const capLeft=Math.max(0,cap-t.testSpend);
 const missing=[];
 if(t.income<=0)missing.push("lançar a renda do mês");
 if(!t.billsDue.length)missing.push("cadastrar as contas fixas");
 return{t,unpaid,unpaidTotal,reserve,giro,reserveGoal,testAvg,caixaGoal,cap,capLeft,missing};
}
function assistantRows(d,extra=[]){
 return [
  ["Sobra segura do mês",money(d.t.safe)],
  ["Contas fixas do mês",money(d.t.billsTotal)],
  ["Contas ainda em aberto",d.unpaid.length?`${money(d.unpaidTotal)} (${d.unpaid.map(b=>esc(b.name)).join(", ")})`:money(0)],
  ["Reserva",d.reserveGoal?`${money(d.reserve)} de ${money(d.reserveGoal)}`:money(d.reserve)],
  ["Caixa de testes",d.caixaGoal?`${money(d.giro)} de ${money(d.caixaGoal)}`:money(d.giro)],
  ...extra
 ];
}
function missingAnswer(d,question){
 return{level:"amber",label:"Âmbar · falta dado",title:"Ainda não dá para responder com segurança.",
  body:`Para não inventar número, primeiro precisa ${d.missing.join(" e ")}. Com isso lançado, eu respondo usando a sobra, as contas, a reserva e a caixa reais deste mês.`,
  rows:assistantRows(d),next:"Lance a renda pelo atalho Renda e cadastre as contas em Casa. Depois pergunte de novo."};
}
function evaluateAssistantTest(price){
 const d=assistantData(), after=d.t.safe-price;
 const rows=assistantRows(d,[["Teste que você quer comprar","− "+money(price)],["Sobra depois da compra",money(after)],["Teto de testes restante",money(d.capLeft)]]);
 if(d.missing.length)return missingAnswer(d);
 if(after<0)return{level:"red",label:"Vermelho · não compra",title:"Não. Esse teste deixa a sobra negativa.",
  body:`A sobra segura já desconta contas fixas e valores guardados. Comprando por <strong>${money(price)}</strong>, ela cai para <strong>${money(after)}</strong>. Teste nenhum vale furar o mês.`,
  rows,next:`Espera entrar renda nova ou escolha um teste de até ${money(Math.max(0,d.t.safe))} sem deixar a sobra negativa.`};
 if(price>d.giro||price>d.capLeft){
  const reasons=[];
  if(price>d.giro)reasons.push(`faltam ${money(price-d.giro)} na caixa de testes`);
  if(price>d.capLeft)reasons.push(`passa ${money(price-d.capLeft)} do teto restante do mês`);
  return{level:"amber",label:"Âmbar · espera",title:"Espera. A sobra aguenta, mas a regra não fecha.",
   body:`Depois da compra sobrariam <strong>${money(after)}</strong>, porém ${reasons.join(" e ")}. Pagar a diferença do bolso do mês é o que a caixa e o teto existem para evitar.`,
   rows,next:price>d.giro?`Junta mais ${money(price-d.giro)} na caixa antes de comprar.`:"Espera o próximo mês ou revisa o teto conscientemente em Ajustar plano."};
 }
 if(d.reserve<=0)return{level:"amber",label:"Âmbar · espera",title:"Espera. A reserva está zerada.",
  body:`O teste cabe na sobra e na caixa, mas não há reserva separada. Comprar agora aumenta a pressão sobre a próxima conta.`,
  rows,next:"Separa uma reserva primeiro, mesmo que pequena, e pergunta de novo."};
 return{level:"green",label:"Verde · pode comprar",title:"Pode comprar. Cabe no mês, na caixa e no teto.",
  body:`Depois da compra a sobra fica em <strong>${money(after)}</strong>, a caixa cobre o teste e a reserva de <strong>${money(d.reserve)}</strong> não é tocada. Comprar cabe; o resultado do teste ninguém promete.`,
  rows,next:"Compra pela caixa, registra o custo e segue o plano. Se reprovar, é custo de aquisição planejado."};
}
function assistantAnswer(kind,price){
 const d=assistantData();
 if(kind==="teste")return evaluateAssistantTest(price);
 if(d.missing.length)return missingAnswer(d);
 if(kind==="semana"){
  if(d.t.safe<=0)return{level:"red",label:"Vermelho · segura o gasto",title:"Essa semana, o teto é zero.",
   body:`A sobra segura está em <strong>${money(d.t.safe)}</strong> para <strong>${d.t.daysLeft} dias</strong> restantes. Qualquer gasto novo aprofunda o buraco.`,
   rows:assistantRows(d,[["Dias restantes",String(d.t.daysLeft)],["Ritmo por dia",money(d.t.perDay)+"/dia"]]),
   next:"Corta o gasto não essencial e lança qualquer renda que entrar antes de liberar novo teto."};
  const days=Math.min(7,d.t.daysLeft), teto=d.t.perDay*days;
  return{level:"green",label:"Verde · dentro do ritmo",title:`Até ${money(teto)} nos próximos ${days} dias.`,
   body:`A conta é sobra segura <strong>${money(d.t.safe)}</strong> dividida por <strong>${d.t.daysLeft} dias</strong>, vezes ${days} dias. Ritmo de <strong>${money(d.t.perDay)}/dia</strong>, sem apertar o fim do mês.`,
   rows:assistantRows(d,[["Dias restantes",String(d.t.daysLeft)],["Ritmo por dia",money(d.t.perDay)+"/dia"],["Teto do período",money(teto)]]),
   next:"Dia que gastar menos, guarda a diferença. Dia que passar, compensa no seguinte."};
 }
 if(kind==="reserva"){
  const falta=Math.max(0,d.reserveGoal-d.reserve);
  const meses=d.t.billsTotal?(d.reserve/d.t.billsTotal):0;
  const level=d.reserve>=d.reserveGoal?"green":d.reserve>0?"amber":"red";
  return{level,label:level==="green"?"Verde · meta batida":level==="amber"?"Âmbar · quase lá":"Vermelho · sem reserva",
   title:level==="green"?"Reserva segura: meta de 3 meses batida.":level==="amber"?"Segura para emergência, mas ainda não bate 3 meses.":"Reserva zerada. Isso pede ação antes de teste novo.",
   body:`Você tem <strong>${money(d.reserve)}</strong>, cobrindo <strong>${meses.toFixed(1).replace(".",",")} meses</strong> das contas fixas de <strong>${money(d.t.billsTotal)}</strong>. A meta de 3 meses é <strong>${money(d.reserveGoal)}</strong>${falta?` e faltam <strong>${money(falta)}</strong>`:""}.`,
   rows:assistantRows(d,[["Tempo que a reserva cobre",meses.toFixed(1).replace(".",",")+" meses"],["Falta para a meta",money(falta)]]),
   next:falta?`Mantém o aporte até fechar ${money(falta)}. Reserva é emergência; teste se paga com a caixa.`:"Mantém a reserva intocada e direciona o excedente para caixa ou gasto planejado."};
 }
 if(kind==="caixa"){
  if(!d.testAvg)return{level:"amber",label:"Âmbar · falta dado",title:"Falta o valor médio de um teste.",
   body:"Sem esse valor em Ajustar plano, não dá para calcular a caixa de 5 testes sem inventar número.",
   rows:assistantRows(d),next:"Informe o valor médio de um teste em Revisão → Ajustar plano."};
  const falta=Math.max(0,d.caixaGoal-d.giro), cobre=Math.floor(d.giro/d.testAvg);
  const level=falta===0?"green":d.giro>0?"amber":"red";
  return{level,label:level==="green"?"Verde · caixa fechada":level==="amber"?"Âmbar · falta completar":"Vermelho · caixa zerada",
   title:falta?`Faltam ${money(falta)} para a caixa de 5 testes.`:"Caixa de 5 testes completa.",
   body:`A caixa tem <strong>${money(d.giro)}</strong> de <strong>${money(d.caixaGoal)}</strong>, cobrindo <strong>${Math.min(5,cobre)} de 5</strong> testes de <strong>${money(d.testAvg)}</strong>. Com a caixa fechada, reprovar vira reposição planejada, não aperto.`,
   rows:assistantRows(d,[["Valor médio de um teste",money(d.testAvg)],["Testes cobertos",`${Math.min(5,cobre)} de 5`],["Falta para fechar",money(falta)]]),
   next:falta?`Separa os próximos ${money(falta)} que entrarem para a caixa.`:"Mantém a reposição a cada compra para a caixa continuar cobrindo 5."};
 }
 if(kind==="saque"){
  const faltaCaixa=Math.max(0,d.caixaGoal-d.giro), faltaReserva=Math.max(0,d.reserveGoal-d.reserve);
  const complete=faltaCaixa===0&&faltaReserva===0;
  return{level:complete?"green":"amber",label:complete?"Verde · pode gastar o excedente":"Âmbar · sacar pode, gastar tudo não",
   title:complete?"Caixa e reserva completas. O excedente pode virar gasto.":"Sacar pode. Gastar tudo, não — saque não é salário.",
   body:complete?"A ordem já foi cumprida: caixa de testes e reserva estão na meta. O que passar disso pode ser gasto sem culpa, sem tocar nas contas do mês.":`Saque de mesa é retorno do giro, não renda do mês. Ainda faltam <strong>${money(faltaCaixa)}</strong> para a caixa e <strong>${money(faltaReserva)}</strong> para a reserva. Gastar tudo agora volta a depender do próximo saque para comprar o próximo teste.`,
   rows:assistantRows(d,[["Falta para a caixa",money(faltaCaixa)],["Falta para a reserva",money(faltaReserva)],["Ordem do saque","caixa → reserva → gasto"]]),
   next:complete?"Registra o saque e usa só o excedente como gasto.":"Quando sacar: primeiro completa a caixa, depois reforça a reserva. Só o que sobrar vira gasto."};
 }
 return missingAnswer(d);
}
function askAssistant(kind,price){
 const labels={teste:`Posso comprar esse teste de ${money(price)}?`,semana:"Quanto posso gastar essa semana?",reserva:"Minha reserva tá segura?",caixa:"Quanto falta pra caixa de 5 testes?",saque:"Posso sacar e gastar?"};
 assistantMessages.push({question:labels[kind],answer:assistantAnswer(kind,price)});
 renderAssistente(true);
}
function renderAssistente(scrollLast=false){
 const d=assistantData();
 if(!assistantTestValue)assistantTestValue=formatMoneyInput(d.testAvg||0);
 const reservePct=d.reserveGoal?Math.min(100,d.reserve/d.reserveGoal*100):0;
 const caixaPct=d.caixaGoal?Math.min(100,d.giro/d.caixaGoal*100):0;
 $("#view-assistente").innerHTML=`
 <div class="assistant-layout">
  <section class="card assistant-numbers" aria-label="Teus números agora">
   <span class="pill amber">Sem IA · regra local</span>
   <h2>Teus números agora</h2>
   <p class="muted small">${state.demo?"Demonstração ativa: estes são valores de exemplo.":"Calculado dos lançamentos reais deste navegador, no mês selecionado."}</p>
   <div class="row"><span>Sobra segura</span><strong class="amount">${money(d.t.safe)}</strong></div>
   <div class="row"><span>Contas em aberto</span><strong class="amount">${money(d.unpaidTotal)}</strong></div>
   <div class="row"><span>Reserva</span><strong class="amount">${money(d.reserve)}${d.reserveGoal?" de "+money(d.reserveGoal):""}</strong></div>
   <div class="progress" role="progressbar" aria-label="Reserva" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(reservePct)}"><i style="width:${reservePct}%"></i></div>
   <div class="row"><span>Caixa de testes</span><strong class="amount">${money(d.giro)}${d.caixaGoal?" de "+money(d.caixaGoal):""}</strong></div>
   <div class="progress" role="progressbar" aria-label="Caixa de testes" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(caixaPct)}"><i style="width:${caixaPct}%"></i></div>
   ${d.missing.length?`<p class="assistant-missing"><strong>Falta dado:</strong> ${esc(d.missing.join(" e "))}. Sem isso eu não invento resposta.</p>`:""}
  </section>
  <section class="assistant-chat" aria-label="Conversa com o assistente">
   <div class="assistant-questions" role="group" aria-label="Perguntas prontas">
    <button type="button" class="chip" data-assistant-q="teste">Posso comprar esse teste?</button>
    <button type="button" class="chip" data-assistant-q="semana">Quanto posso gastar essa semana?</button>
    <button type="button" class="chip" data-assistant-q="reserva">Minha reserva tá segura?</button>
    <button type="button" class="chip" data-assistant-q="caixa">Quanto falta pra caixa de 5 testes?</button>
    <button type="button" class="chip" data-assistant-q="saque">Posso sacar e gastar?</button>
   </div>
   <form class="card assistant-buy" id="assistantBuyForm" novalidate>
    <div class="field"><label for="assistantTestPrice">Valor do teste que você quer comprar</label>
    <input id="assistantTestPrice" class="money-field" inputmode="decimal" autocomplete="off" value="${esc(assistantTestValue)}"></div>
    <button class="primary" id="assistantBuyBtn" type="submit">Posso comprar?</button>
   </form>
   <div class="assistant-messages" aria-live="polite">
    ${assistantMessages.length?assistantMessages.map(m=>`
     <div class="assistant-user">${esc(m.question)}</div>
     <article class="assistant-answer ${m.answer.level}">
      <p class="assistant-light"><i aria-hidden="true"></i>${esc(m.answer.label)}</p>
      <h3>${esc(m.answer.title)}</h3><p>${m.answer.body}</p>
      <div class="assistant-table">${m.answer.rows.map(([k,v])=>`<div class="row"><span>${k}</span><strong class="amount">${v}</strong></div>`).join("")}</div>
      <div class="assistant-next"><strong>Próxima ação</strong><span>${esc(m.answer.next)}</span></div>
     </article>`).join(""):`<section class="card empty"><div class="big">◉</div><h2>Pergunta antes de gastar</h2><p class="muted">Toque numa pergunta pronta. Eu respondo com farol, motivo, números usados e próxima ação — sem IA externa e sem promessa de lucro.</p></section>`}
   </div>
  </section>
 </div>`;
 bindMoneyInputs($("#view-assistente"));
 const priceInput=$("#assistantTestPrice");
 priceInput.addEventListener("input",()=>assistantTestValue=priceInput.value);
 const validate=wireValidation([{input:priceInput,check:()=>moneyCheck(priceInput,{label:"Valor do teste"})}],$("#assistantBuyBtn"));
 $("#assistantBuyForm").onsubmit=e=>{e.preventDefault();if(!validate(true))return;assistantTestValue=priceInput.value;askAssistant("teste",parseMoney(priceInput.value))};
 document.querySelectorAll("[data-assistant-q]").forEach(b=>b.onclick=()=>{
  const q=b.dataset.assistantQ;
  if(q==="teste"){if(!validate(true)){priceInput.focus();return}assistantTestValue=priceInput.value;askAssistant("teste",parseMoney(priceInput.value))}
  else askAssistant(q);
 });
 if(scrollLast){
  const last=document.querySelector(".assistant-messages .assistant-answer:last-child");
  last?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"});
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
  <div class="actions"><button class="secondary" data-box-out="${id}" ${state.boxes[id]>0?"":'disabled title="Sem saldo para retirar"'}>Retirar</button><button class="primary" data-box-in="${id}">Guardar</button></div></section>`).join("")}</div>
  <section class="card" style="margin-top:14px"><h3>Divisão da sobra em cascata</h3>
  <p class="muted">Primeiro reserva, depois giro de testes dentro do teto, depois você, e a folga vira reserva no fechamento.</p>
  <button class="primary" id="splitBtn" type="button">Dividir um valor</button></section>`;
 document.querySelectorAll("[data-box-in]").forEach(b=>b.onclick=()=>boxForm(b.dataset.boxIn,1));
 document.querySelectorAll("[data-box-out]").forEach(b=>b.onclick=()=>boxForm(b.dataset.boxOut,-1));
 $("#splitBtn").onclick=splitForm;
}
function renderExtrato(){
 const es=[...monthEntries()].sort((a,b)=>b.date.localeCompare(a.date));
 const exportBtns=`<div class="actions"><button class="secondary" id="exportCsv">Exportar CSV</button><button class="secondary" id="exportJson">Backup JSON</button></div>`;
 if(!es.length){$("#view-extrato").innerHTML=`<section class="card empty"><div class="big">≡</div><h2>Nada lançado neste mês</h2><p class="muted">Toque no + e lance em poucos segundos.</p><button class="primary" onclick="document.querySelector('#fab').click()">Lançar agora</button></section>${exportBtns}`;}
 else{
  let html="",last="";
  for(const e of es){
   if(e.date!==last){last=e.date;html+=`<h3 class="day-title">${capFirst(new Date(e.date+"T12:00").toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"}))}</h3>`}
   html+=`<button type="button" class="entry-row" data-edit="${e.id}" aria-label="Editar ${esc(e.description||e.category)}">
    <span class="entry-main"><strong>${esc(e.description||e.category)}</strong><br><small class="muted">${esc(e.category)} · ${esc(areaLabel(e.area))} · tocar para editar</small></span>
    <span class="entry-side"><strong class="amount ${e.kind==="income"?"pos":e.kind==="save"?"":"neg"}">${e.kind==="income"?"+":e.kind==="save"?"":"−"} ${money(e.amount)}</strong><span class="entry-chevron" aria-hidden="true">›</span></span></button>`;
  }
  $("#view-extrato").innerHTML=html+exportBtns;
  document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editEntry(b.dataset.edit));
 }
 $("#exportCsv").onclick=exportCsv; $("#exportJson").onclick=exportJson;
}
function boxDeltasOf(e){
 if(e.boxDeltas)return e.boxDeltas;
 if(e.kind!=="save")return null;
 const map={"Guardado em Reserva":"reserva","Guardado em Giro de Testes":"giro","Guardado em Vakaaly":"vakaaly"};
 if(map[e.category])return{[map[e.category]]:e.amount};
 if(e.category==="Divisão da sobra")return{reserva:e.amount*2/3,giro:e.amount/3};
 return null; // distribuição antiga sem divisão registrada
}
function applyBoxDeltas(deltas,sign){
 if(!deltas)return;
 for(const[k,v]of Object.entries(deltas))state.boxes[k]=Math.max(0,(state.boxes[k]||0)+sign*v);
}
function editEntry(id){
 const e=state.entries.find(x=>x.id===id);if(!e)return;
 if(e.kind==="save"){
  const deltas=boxDeltasOf(e);
  openSheet("Editar lançamento",`
   <div class="row"><span><strong>${esc(e.description||e.category)}</strong><br><small class="muted">${esc(e.category)} · ${esc(areaLabel(e.area))}</small></span><strong class="amount">${money(e.amount)}</strong></div>
   <form id="editSaveForm" novalidate>
    <div class="field"><label for="editAmount">Valor</label><input id="editAmount" class="money-field" inputmode="decimal" value="${formatMoneyInput(e.amount)}" ${deltas?"":"disabled"}>
    ${deltas?"":'<p class="muted small">Valor ligado à divisão entre caixinhas sem registro da proporção. Para corrigir, apague e lance de novo.</p>'}</div>
    <div class="field"><label for="editDesc">Descrição (opcional)</label><input id="editDesc" value="${esc(e.description||"")}"></div>
    <div class="field"><label for="editDate">Data</label><input id="editDate" type="date" value="${e.date}"></div>
    <div class="actions"><button type="button" class="secondary" id="cancelEdit">Cancelar</button><button class="primary" id="saveEdit">Salvar alterações</button></div>
   </form>
   <div class="danger-zone"><button type="button" class="secondary danger-ghost" id="delEntry">Apagar lançamento</button></div>`);
  const amountI=$("#editAmount"),dateI=$("#editDate");
  const checks=[{input:dateI,check:()=>dateI.value?{ok:true}:{ok:false,msg:"Informe a data."}}];
  if(deltas)checks.unshift({input:amountI,check:()=>moneyCheck(amountI,{label:"Valor"})});
  const validate=wireValidation(checks,$("#saveEdit"));
  $("#cancelEdit").onclick=closeSheet;
  $("#editSaveForm").onsubmit=ev=>{ev.preventDefault();if(!validate(true))return;pushUndo();
   if(deltas){const novo=parseMoney(amountI.value),fator=e.amount?novo/e.amount:0;
    const novos={};for(const[k,v]of Object.entries(deltas))novos[k]=v*fator;
    applyBoxDeltas(deltas,-1);applyBoxDeltas(novos,1);e.boxDeltas=novos;e.amount=novo;}
   e.description=$("#editDesc").value;e.date=dateI.value;
   save();closeSheet();render();toast("Lançamento atualizado",true)};
  wireDeleteEntry(e,deltas);
  return;
 }
 entryForm({kind:e.kind,area:e.area,category:e.category,entryId:e.id});
}
function wireDeleteEntry(e,deltas){
 const btn=$("#delEntry");if(!btn)return;
 btn.onclick=()=>{
  if(btn.dataset.armed!=="1"){btn.dataset.armed="1";btn.textContent="Confirmar apagar";btn.classList.add("danger");btn.classList.remove("secondary","danger-ghost");
   btn.insertAdjacentHTML("afterend",'<p class="muted small" id="delWarn">Apagar tira o lançamento do extrato e dos cálculos. Dá para desfazer logo depois.</p>');return}
  pushUndo();applyBoxDeltas(deltas,-1);
  state.entries=state.entries.filter(x=>x.id!==e.id);
  save();closeSheet();render();toast("Lançamento apagado",true);
 };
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
   <p class="muted small" id="lastBackup">${lastBackupLabel()}</p>
   <div class="actions"><button class="secondary" id="exportCsvBtn" type="button">Exportar CSV</button><button class="primary" id="exportJsonBtn" type="button">Backup JSON</button></div>
   <div class="actions"><button class="secondary" id="demoBtn" type="button">Ver demonstração</button><button class="secondary" id="importBtn" type="button">Importar backup</button></div>
   <div class="actions"><button class="secondary" id="resetBtn" type="button">Apagar tudo e começar do zero</button></div>
   <input type="file" id="importFile" accept="application/json" hidden>
  </section>
  <section class="card"><h2>Como usar bem</h2><p class="muted">Lance a renda quando cair, marque contas pagas, guarde antes de gastar e só compre teste com o semáforo verde. O HUD mostra uma decisão por vez; o detalhe abre no toque.</p></section>
 </div>`;
 $("#settingsBtn").onclick=settingsForm;
 $("#exportCsvBtn").onclick=exportCsv;
 $("#exportJsonBtn").onclick=()=>{exportJson();render()};
 $("#demoBtn").onclick=confirmDemo;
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
 ({hoje:renderHoje,assistente:renderAssistente,caixinhas:renderCaixinhas,extrato:renderExtrato,revisao:renderRevisao}[view])();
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
function openSheet(title,html){$("#sheetTitle").textContent=title;$("#sheetBody").innerHTML=html;$("#sheetBackdrop").hidden=false;bindMoneyInputs($("#sheetBody"))}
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
 const editing=pref.entryId?state.entries.find(e=>e.id===pref.entryId):null;
 if(pref.entryId&&!editing)return;
 const cats=pref.area==="mesas"?["Compra de teste","Saque de Funded","Taxa de mesa"]:pref.area==="vakaaly"?["Custo do Vakaaly","Receita do Vakaaly"]:pref.kind==="income"?["Salário","Renda extra","Sobra anterior"]:["Moradia","Alimentação","Transporte","Saúde","Lazer","Assinaturas","Gasto"];
 let category=editing?editing.category:(pref.category||cats[0]);
 if(!cats.includes(category))cats.unshift(category);
 const kindFor=c=>c==="Receita do Vakaaly"||c==="Saque de Funded"?"income":c==="Custo do Vakaaly"||c==="Compra de teste"?"expense":pref.kind;
 const placeholderFor=c=>kindFor(c)==="income"?"Ex.: salário, renda extra":"Ex.: mercado, aluguel, teste 5k";
 openSheet(editing?"Editar lançamento":(kindFor(category)==="income"?"Lançar renda":"Lançar gasto"),`
  <form id="entryForm" novalidate>
   <div class="field"><label for="entryAmount">Valor</label><input class="money-input money-field" id="entryAmount" name="amount" inputmode="decimal" placeholder="0,00" value="${editing?formatMoneyInput(editing.amount):""}"></div>
   <div class="field"><label>Categoria</label><div class="chips">${cats.map(c=>`<button type="button" class="chip ${c===category?"active":""}" data-cat="${c}">${c}</button>`).join("")}</div></div>
   <div class="field"><label for="entryDesc">Descrição (opcional)</label><input id="entryDesc" name="description" placeholder="${placeholderFor(category)}" value="${esc(editing?.description||"")}"></div>
   <div class="field"><label for="entryDate">Data</label><input id="entryDate" type="date" name="date" value="${editing?editing.date:todayISO()}"></div>
   <p class="muted" id="preview"></p>
   <div class="actions"><button type="button" class="secondary" id="cancelForm">Cancelar</button><button class="primary" id="saveEntry">${editing?"Salvar alterações":"Salvar"}</button></div>
  </form>
  ${editing?'<div class="danger-zone"><button type="button" class="secondary danger-ghost" id="delEntry">Apagar lançamento</button></div>':""}`);
 const amountInput=$("#entryAmount"),dateInput=$("#entryDate"),descInput=$("#entryDesc");
 const updPreview=()=>{const v=parseMoney(amountInput.value);const t=totals();
  const base=editing?(kindFor(editing.category)==="income"?t.safe-editing.amount:t.safe+editing.amount):t.safe;
  const next=kindFor(category)==="income"?base+v:base-v;
  $("#preview").textContent=Number.isFinite(v)&&v>0?`Sobra segura vira ${money(next)}.`:"";
  if(!editing)$("#sheetTitle").textContent=kindFor(category)==="income"?"Lançar renda":"Lançar gasto";
  descInput.placeholder=placeholderFor(category);};
 document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{category=b.dataset.cat;document.querySelectorAll("[data-cat]").forEach(x=>x.classList.toggle("active",x===b));updPreview()});
 amountInput.addEventListener("input",updPreview);updPreview();
 const validate=wireValidation([
  {input:amountInput,check:()=>moneyCheck(amountInput,{label:"Valor"})},
  {input:dateInput,check:()=>dateInput.value?{ok:true}:{ok:false,msg:"Informe a data."}}
 ],$("#saveEntry"));
 $("#cancelForm").onclick=closeSheet;
 $("#entryForm").onsubmit=e=>{e.preventDefault();if(!validate(true))return;
  const amount=parseMoney(amountInput.value);pushUndo();state.demo=false;
  if(editing)Object.assign(editing,{kind:kindFor(category),category,description:descInput.value,date:dateInput.value,amount});
  else state.entries.push({id:uid(),kind:kindFor(category),area:pref.area||"casa",category,description:descInput.value,date:dateInput.value,amount});
  save();closeSheet();render();toast(editing?"Lançamento atualizado":"Lançado",true)};
 if(editing)wireDeleteEntry(editing,null);
}
function parseMoney(v){
 if(typeof v==="number")return Number.isFinite(v)?v:NaN;
 let t=String(v??"").trim().replace(/R\$/gi,"").replace(/\s/g,"");
 if(!t)return NaN;
 const neg=t.startsWith("-"); t=t.replace(/^[+-]/,"");
 if(!/^[\d.,]+$/.test(t))return NaN;
 if(t.includes(",")){
   const parts=t.split(",");
   if(parts.length!==2)return NaN;
   t=parts[0].replace(/\./g,"")+"."+parts[1];
 }else if(/^\d{1,3}(\.\d{3})+$/.test(t)){
   t=t.replace(/\./g,"");
 }
 const n=Number(t);
 return Number.isFinite(n)?(neg?-n:n):NaN;
}
function formatMoneyInput(v){
 const n=Number(v);
 if(!Number.isFinite(n))return "";
 return n.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
}
function maskMoneyValue(raw){
 let t=String(raw??"").replace(/R\$/gi,"").replace(/[^\d,.-]/g,"");
 const neg=t.trimStart().startsWith("-");
 t=t.replace(/-/g,"");
 if(t.includes("." )&&!t.includes(",")){
   const parts=t.split(".");
   if(parts.length===2&&parts[1].length!==3)t=parts[0]+","+parts[1];
   else t=t.replace(/\./g,"");
 }
 const [intRaw,decRaw]=t.split(",");
 const intDigits=(intRaw||"").replace(/\D/g,"").replace(/^0+(?=\d)/,"");
 const intFmt=intDigits?Number(intDigits).toLocaleString("pt-BR"):"";
 let out=intFmt;
 if(decRaw!==undefined)out=(intFmt||"0")+","+decRaw.replace(/\D/g,"").slice(0,2);
 return (neg?"-":"")+out;
}
function fieldError(input,msg){
 if(!input)return;
 let err=input.closest(".field")?.querySelector(".field-error");
 if(!err){err=document.createElement("p");err.className="field-error";err.setAttribute("role","alert");
  (input.closest(".money-wrap")||input).insertAdjacentElement("afterend",err)}
 err.textContent=msg||""; err.hidden=!msg;
 input.setAttribute("aria-invalid",msg?"true":"false");
}
function moneyCheck(input,{label="Valor",allowZero=false,max=null,maxMsg=null}={}){
 const v=parseMoney(input.value);
 if(input.value.trim()==="")return{ok:false,value:NaN,msg:`Informe ${label.toLowerCase()}.`};
 if(!Number.isFinite(v))return{ok:false,value:NaN,msg:`${label} inválido. Use formato 1.000,00.`};
 if(allowZero?v<0:v<=0)return{ok:false,value:v,msg:`${label} precisa ser maior que zero.`};
 if(max!==null&&v>max)return{ok:false,value:v,msg:maxMsg||`${label} acima do disponível (${money(max)}).`};
 return{ok:true,value:v,msg:""};
}
function bindMoneyInputs(root=document){
 root.querySelectorAll("input.money-field").forEach(input=>{
  if(input.dataset.moneyBound)return; input.dataset.moneyBound="1";
  if(!input.closest(".money-wrap")){
   const wrap=document.createElement("div");wrap.className="money-wrap";
   const prefix=document.createElement("span");prefix.className="money-prefix";prefix.textContent="R$";prefix.setAttribute("aria-hidden","true");
   input.parentNode.insertBefore(wrap,input);wrap.append(prefix,input);
  }
  input.addEventListener("input",()=>{
   const masked=maskMoneyValue(input.value);
   if(masked!==input.value)input.value=masked;
  });
  input.addEventListener("blur",()=>{
   const v=parseMoney(input.value);
   if(Number.isFinite(v)&&input.value.trim()!=="")input.value=formatMoneyInput(v);
  });
 });
}
function wireValidation(checks,button){
 const run=(showErrors=false)=>{
  let allOk=true;
  for(const c of checks){
   const r=c.check();
   if(!r.ok){allOk=false;if(showErrors||c.input.dataset.touched)fieldError(c.input,r.msg)}
   else fieldError(c.input,"");
  }
  if(button)button.disabled=!allOk;
  return allOk;
 };
 checks.forEach(c=>{
  c.input.addEventListener("input",()=>{c.input.dataset.touched="1";run()});
  c.input.addEventListener("blur",()=>{c.input.dataset.touched="1";run()});
  c.input.addEventListener("change",()=>run());
 });
 run(false);
 return run;
}
function billForm(existing=null){
 openSheet(existing?"Editar conta fixa":"Nova conta fixa",`<form id="billForm" novalidate>
  <div class="field"><label for="billName">Nome</label><input id="billName" name="name" placeholder="Aluguel, energia, internet" value="${esc(existing?.name||"")}"></div>
  <div class="field"><label for="billAmount">Valor mensal</label><input id="billAmount" class="money-field" name="amount" inputmode="decimal" placeholder="0,00" value="${existing?formatMoneyInput(existing.amount):""}"></div>
  <div class="field"><label for="billDue">Dia de vencimento</label><input id="billDue" name="dueDay" type="number" min="1" max="31" step="1" value="${existing?.dueDay||10}"></div>
  <div class="actions"><button type="button" class="secondary" id="cancelBill">Cancelar</button><button class="primary" id="saveBill">${existing?"Salvar alterações":"Salvar conta"}</button></div></form>`);
 $("#cancelBill").onclick=()=>existing?lineDetail("casa"):closeSheet();
 const nameI=$("#billName"),amountI=$("#billAmount"),dueI=$("#billDue");
 const validate=wireValidation([
  {input:nameI,check:()=>nameI.value.trim()?{ok:true}:{ok:false,msg:"Informe o nome da conta."}},
  {input:amountI,check:()=>moneyCheck(amountI,{label:"Valor mensal"})},
  {input:dueI,check:()=>{const d=Number(dueI.value);return Number.isInteger(d)&&d>=1&&d<=31?{ok:true}:{ok:false,msg:"Dia precisa ser de 1 a 31."}}}
 ],$("#saveBill"));
 $("#billForm").onsubmit=e=>{e.preventDefault();if(!validate(true))return;pushUndo();
  const data={name:nameI.value.trim(),amount:parseMoney(amountI.value),dueDay:Number(dueI.value)};
  state.demo=false;
  if(existing)Object.assign(existing,data);
  else state.bills.push({id:uid(),...data,active:true});
  save();render();lineDetail("casa");toast(existing?"Conta fixa atualizada":"Conta fixa cadastrada",true)};
}
function confirmDeleteBill(id){
 const bill=state.bills.find(b=>b.id===id);if(!bill)return;
 openSheet("Excluir conta fixa?",`
  <div class="confirm-box"><strong>${esc(bill.name)} · ${money(bill.amount)}</strong>
  <span>A conta sai do cálculo de todos os meses e o histórico de pagamentos dela é apagado. Dá para desfazer logo depois.</span></div>
  <div class="actions"><button type="button" class="secondary" id="cancelDelBill">Cancelar</button><button type="button" class="danger" id="doDelBill">Excluir conta</button></div>`);
 $("#cancelDelBill").onclick=()=>lineDetail("casa");
 $("#doDelBill").onclick=()=>{pushUndo();state.bills=state.bills.filter(b=>b.id!==id);
  Object.keys(state.paid).forEach(k=>{if(k.endsWith(":"+id))delete state.paid[k]});
  save();render();lineDetail("casa");toast("Conta fixa excluída",true)};
}
function canTest(){
 openSheet("Posso comprar um teste?",`
  <div class="field"><label for="testPrice">Valor do teste</label><input id="testPrice" class="money-field" inputmode="decimal" placeholder="0,00" value="${formatMoneyInput(state.settings.testAvg||0)}"></div>
  <div class="field"><label for="testName">Mesa / descrição</label><input id="testName" placeholder="Ex.: teste 5k CFD"></div>
  <div id="testChecks"></div>
  <div id="testVerdict"></div>
  <div class="actions"><button type="button" class="secondary" id="waitTest">Esperar</button><button type="button" class="primary" id="buyTest">Registrar compra</button></div>`);
 let armed=false;
 const priceInput=$("#testPrice");
 const evaluate=()=>{
  const t=totals(), chk=moneyCheck(priceInput,{label:"Valor do teste"}), price=chk.ok?chk.value:NaN;
  const unpaid=t.billsDue.filter(b=>!state.paid[curMonth()+":"+b.id]);
  const checks=[
   [t.income>0,"Grana em mãos",t.income>0?"Renda lançada neste mês":"Nenhuma renda lançada neste mês",false],
   [!t.billsDue.length?false:unpaid.length===0,
    !t.billsDue.length?"Sem contas cadastradas":unpaid.length?"Contas em aberto":"Contas pagas",
    !t.billsDue.length?"Cadastre as contas fixas para o semáforo conferir":unpaid.length?`${unpaid.length} conta${unpaid.length>1?"s":""} ainda sem marcar paga`:"Todas as contas fixas marcadas",false],
   [state.boxes.reserva>0,"Reserva separada",state.boxes.reserva>0?`${money(state.boxes.reserva)} na caixinha de reserva`:"Reserva zerada: separe antes de comprar teste",false],
   [chk.ok&&t.testSpend+price<=state.settings.testCap,"Dentro do teto",chk.ok?`${money(t.testSpend)} + ${money(price)} de ${money(state.settings.testCap)}`:"Informe um valor válido para conferir o teto",true],
   [chk.ok&&t.safe-price>=0,"Sobra continua positiva",chk.ok?`Depois da compra: ${money(t.safe-price)}`:"Informe um valor válido para conferir a sobra",true]];
  const hardFail=checks.some(c=>!c[0]&&c[3]);
  const anyFail=checks.some(c=>!c[0]);
  const level=!chk.ok?"amber":!anyFail?"green":hardFail?"red":"amber";
  $("#testChecks").innerHTML=checks.map(([ok,title,sub])=>`<div class="check ${ok?"":"no"}"><b>${ok?"✓":"!"}</b><span><strong>${title}</strong><br><span class="muted">${sub}</span></span></div>`).join("");
  $("#testVerdict").innerHTML=`<div class="semaphore ${level}"><strong>${!chk.ok?"Informe o valor do teste.":level==="green"?"Semáforo verde.":level==="amber"?"Semáforo amarelo.":"Semáforo vermelho."}</strong>
   <span class="muted">${!chk.ok?"Valor precisa ser maior que zero.":level==="green"?`Teste de ${money(price)} cabe na regra.`:"Esperar também é gestão. Nada aqui bloqueia você, só mostra o custo da decisão."}</span>
   ${level==="red"&&armed&&chk.ok?`<br><strong>Confirmar mesmo assim?</strong> <span class="muted">Toque de novo em “Registrar mesmo assim” para gravar.</span>`:""}</div>`;
  $("#buyTest").textContent=level==="red"&&chk.ok?(armed?"Registrar mesmo assim":"Registrar compra"):"Registrar compra";
  return{price,level,valid:chk.ok};
 };
 const validate=wireValidation([{input:priceInput,check:()=>moneyCheck(priceInput,{label:"Valor do teste"})}],$("#buyTest"));
 priceInput.addEventListener("input",()=>{armed=false;evaluate()});
 evaluate();validate(false);
 $("#waitTest").onclick=closeSheet;
 $("#buyTest").onclick=()=>{const{price,level,valid}=evaluate();if(!valid){validate(true);return}
  if(level==="red"&&!armed){armed=true;evaluate();return}
  pushUndo();state.demo=false;
  state.entries.push({id:uid(),kind:"expense",area:"mesas",category:"Compra de teste",description:$("#testName").value,date:todayISO(),amount:price});
  state.boxes.giro=Math.max(0,state.boxes.giro-price);save();closeSheet();render();toast("Teste registrado",true)};
}
function fundedForm(){
 openSheet("Saque de Funded",`
  <p class="muted">Saque não é salário. Ele nasce destinado: primeiro reserva, depois reposição da caixa de testes.</p>
  <div class="field"><label for="fundedAmount">Valor líquido recebido</label><input class="money-input money-field" id="fundedAmount" inputmode="decimal" placeholder="0,00"></div>
  <div class="field"><label for="fundedDesc">Descrição (opcional)</label><input id="fundedDesc" placeholder="Ex.: saque Lucid, conta 50k"></div>
  <div class="field"><label for="reservePct">Para reserva: <span id="reservePctLabel">50%</span></label><input type="range" id="reservePct" min="0" max="100" value="50"></div>
  <p id="fundedPreview" class="muted"></p>
  <div class="actions"><button type="button" class="secondary" id="cancelFunded">Cancelar</button><button type="button" class="primary" id="saveFunded">Registrar saque</button></div>`);
 const amountI=$("#fundedAmount");
 const upd=()=>{const v=parseMoney(amountI.value),p=Number($("#reservePct").value);
  $("#reservePctLabel").textContent=p+"%";
  $("#fundedPreview").textContent=Number.isFinite(v)&&v>0?`Prévia: ${money(v*p/100)} para Reserva · ${money(v*(100-p)/100)} para Giro de Testes`:"Digite o valor para ver a prévia em R$ da distribuição."};
 amountI.addEventListener("input",upd); $("#reservePct").oninput=upd; upd(); $("#cancelFunded").onclick=closeSheet;
 const validate=wireValidation([{input:amountI,check:()=>moneyCheck(amountI,{label:"Valor do saque"})}],$("#saveFunded"));
 $("#saveFunded").onclick=()=>{if(!validate(true))return;const v=parseMoney(amountI.value),p=Number($("#reservePct").value);pushUndo();state.demo=false;
  state.entries.push({id:uid(),kind:"income",area:"mesas",category:"Saque de Funded",description:$("#fundedDesc").value||"Saque de conta financiada",date:todayISO(),amount:v});
  state.entries.push({id:uid(),kind:"save",area:"mesas",category:"Distribuição de saque",description:"Reserva + reposição",date:todayISO(),amount:v,boxDeltas:{reserva:v*p/100,giro:v*(100-p)/100}});
  state.boxes.reserva+=v*p/100; state.boxes.giro+=v*(100-p)/100;
  save();closeSheet();render();toast("Saque distribuído",true)};
}
function boxForm(box,dir){
 const names={reserva:"Reserva",giro:"Giro de Testes",vakaaly:"Vakaaly"};
 const saldo=state.boxes[box]||0;
 openSheet((dir>0?"Guardar em ":"Retirar de ")+names[box],`
  <p class="muted">Saldo atual: <strong>${money(saldo)}</strong></p>
  <div class="field"><label for="boxAmount">Valor</label><input class="money-input money-field" id="boxAmount" inputmode="decimal" placeholder="0,00"></div>
  <div class="actions"><button type="button" class="secondary" id="cancelBox">Cancelar</button><button type="button" class="primary" id="saveBox">Confirmar</button></div>`);
 $("#cancelBox").onclick=closeSheet;
 const amountI=$("#boxAmount");
 const validate=wireValidation([{input:amountI,check:()=>moneyCheck(amountI,{label:"Valor",max:dir<0?saldo:null,maxMsg:`Saldo insuficiente: a caixinha tem ${money(saldo)}.`})}],$("#saveBox"));
 $("#saveBox").onclick=()=>{if(!validate(true))return;const v=parseMoney(amountI.value);pushUndo();
  state.demo=false;state.boxes[box]=Math.max(0,state.boxes[box]+dir*v);
  if(dir>0)state.entries.push({id:uid(),kind:"save",area:box==="giro"?"mesas":box,category:"Guardado em "+names[box],description:"",date:todayISO(),amount:v,boxDeltas:{[box]:v}});
  save();closeSheet();render();toast(dir>0?"Guardado":"Retirado",true)};
}
function splitForm(){
 openSheet("Dividir a sobra",`
  <div class="field"><label for="splitAmount">Valor para dividir</label><input class="money-input money-field" id="splitAmount" inputmode="decimal" placeholder="0,00"></div>
  <p class="muted" id="splitPreview">Referência: 50% reserva · 25% giro de testes · 15% você · 10% folga. Você e Folga não viram caixinha: ficam na sobra segura para gastar sem culpa e absorver imprevisto.</p>
  <div class="actions"><button type="button" class="secondary" id="cancelSplit">Cancelar</button><button type="button" class="primary" id="saveSplit">Aplicar divisão</button></div>`);
 const amountI=$("#splitAmount");
 amountI.addEventListener("input",()=>{const v=parseMoney(amountI.value);
  $("#splitPreview").textContent=Number.isFinite(v)&&v>0?`Reserva ${money(v*.5)} · Giro ${money(v*.25)} · Você ${money(v*.15)} e Folga ${money(v*.1)} ficam na sobra segura (não viram caixinha).`:"Referência: 50% reserva · 25% giro de testes · 15% você · 10% folga. Você e Folga ficam na sobra segura."});
 $("#cancelSplit").onclick=closeSheet;
 const validate=wireValidation([{input:amountI,check:()=>moneyCheck(amountI,{label:"Valor para dividir"})}],$("#saveSplit"));
 $("#saveSplit").onclick=()=>{if(!validate(true))return;const v=parseMoney(amountI.value);pushUndo();
  state.demo=false;state.boxes.reserva+=v*.5;state.boxes.giro+=v*.25;
  state.entries.push({id:uid(),kind:"save",area:"casa",category:"Divisão da sobra",description:"Reserva + giro",date:todayISO(),amount:v*.75,boxDeltas:{reserva:v*.5,giro:v*.25}});
  save();closeSheet();render();toast("Sobra dividida",true)};
}
function settingsForm(){
 const s=state.settings;
 openSheet("Ajustar plano",`<form id="settingsForm" novalidate>
  <div class="field"><label for="setTestCap">Teto mensal de testes</label><input id="setTestCap" class="money-field" name="testCap" inputmode="decimal" value="${formatMoneyInput(s.testCap)}"></div>
  <div class="field"><label for="setTestAvg">Valor médio de um teste</label><input id="setTestAvg" class="money-field" name="testAvg" inputmode="decimal" value="${formatMoneyInput(s.testAvg)}"></div>
  <div class="field"><label for="setPremium">Preço do Premium Vakaaly</label><input id="setPremium" class="money-field" name="premiumPrice" inputmode="decimal" value="${formatMoneyInput(s.premiumPrice)}"></div>
  <div class="field"><label for="setSubs">Assinantes atuais</label><input id="setSubs" name="subscribers" type="number" min="0" step="1" value="${s.subscribers}"></div>
  <div class="field"><label for="setGoal">Meta de assinantes</label><input id="setGoal" name="subscriberGoal" type="number" min="1" step="1" value="${s.subscriberGoal}"></div>
  <p class="muted" id="settingsPreview"></p>
  <div class="actions"><button type="button" class="secondary" id="cancelSettings">Cancelar</button><button class="primary" id="saveSettings">Salvar plano</button></div></form>`);
 $("#cancelSettings").onclick=closeSheet;
 const capI=$("#setTestCap"),avgI=$("#setTestAvg"),priceI=$("#setPremium"),subsI=$("#setSubs"),goalI=$("#setGoal");
 const intCheck=(input,label,min)=>()=>{const n=Number(input.value);
  return input.value.trim()!==""&&Number.isInteger(n)&&n>=min?{ok:true}:{ok:false,msg:`${label} precisa ser inteiro de ${min} para cima.`}};
 const updPreview=()=>{const price=parseMoney(priceI.value),subs=Number(subsI.value);
  $("#settingsPreview").textContent=Number.isFinite(price)&&price>0&&Number.isInteger(subs)&&subs>=0
   ?`Receita bruta simples: ${subs} × ${money(price)} = ${money(subs*price)}/mês.`:""};
 [priceI,subsI].forEach(i=>i.addEventListener("input",updPreview));updPreview();
 const validate=wireValidation([
  {input:capI,check:()=>moneyCheck(capI,{label:"Teto mensal de testes"})},
  {input:avgI,check:()=>moneyCheck(avgI,{label:"Valor médio de um teste"})},
  {input:priceI,check:()=>moneyCheck(priceI,{label:"Preço do Premium"})},
  {input:subsI,check:intCheck(subsI,"Assinantes atuais",0)},
  {input:goalI,check:intCheck(goalI,"Meta de assinantes",1)}
 ],$("#saveSettings"));
 $("#settingsForm").onsubmit=e=>{e.preventDefault();if(!validate(true))return;
  state.settings={testCap:parseMoney(capI.value),testAvg:parseMoney(avgI.value),premiumPrice:parseMoney(priceI.value),
   subscribers:Number(subsI.value),subscriberGoal:Number(goalI.value)};
  save();closeSheet();render();toast("Plano ajustado")};
}
function download(name,content,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();URL.revokeObjectURL(a.href)}
function exportCsv(){
 const rows=[["data","tipo","area","categoria","descricao","valor"],...state.entries.map(e=>[e.date,e.kind,e.area,e.category,e.description||"",String(e.amount).replace(".",",")])];
 download("gestor-financeiro-extrato.csv",rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(";")).join("\n"),"text/csv;charset=utf-8");
}
function lastBackupLabel(){
 try{const v=localStorage.getItem("gestor-ultimo-backup");
  if(!v)return "Nenhum backup JSON baixado neste navegador ainda.";
  return "Último backup JSON neste navegador: "+new Date(v).toLocaleString("pt-BR")+".";
 }catch{return ""}
}
function exportJson(){
 download("gestor-financeiro-backup.json",JSON.stringify(state,null,2),"application/json");
 try{localStorage.setItem("gestor-ultimo-backup",new Date().toISOString())}catch(e){}
}
function importJson(e){
 const file=e.target.files[0];if(!file)return;
 file.text().then(txt=>{try{const data=JSON.parse(txt);pushUndo();state={...blank(),...data,demo:false};save();render();toast("Backup importado",true)}catch{toast("Arquivo inválido")}});
}
function confirmDemo(){
 const hasData=state.entries.length||state.bills.length||Object.values(state.boxes).some(v=>v>0);
 openSheet("Ver demonstração?",`
  <div class="confirm-box"><strong>Isso substitui seus dados atuais</strong>
  <span>pelos valores de exemplo da demonstração${hasData?", apagando lançamentos, contas fixas e caixinhas que estão neste navegador":""}. Exporte um backup JSON antes se quiser voltar.</span></div>
  <button type="button" class="secondary" id="backupBeforeDemo">Baixar backup JSON antes</button>
  <div class="actions"><button type="button" class="secondary" id="cancelDemo">Cancelar</button><button type="button" class="danger" id="doDemo">Substituir pela demonstração</button></div>`);
 $("#backupBeforeDemo").onclick=exportJson;
 $("#cancelDemo").onclick=closeSheet;
 $("#doDemo").onclick=()=>{closeSheet();loadDemo()};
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
 openSheet("Lançar",`<div class="grid fab-menu">
  <button class="line-card fab-option" type="button" data-fab="income"><span class="line-icon income">↓</span><span class="fab-option-text"><h3>Renda</h3><p>Salário ou entrada</p></span><span class="entry-chevron" aria-hidden="true">›</span></button>
  <button class="line-card fab-option" type="button" data-fab="expense"><span class="line-icon expense">↑</span><span class="fab-option-text"><h3>Gasto</h3><p>Casa ou projeto</p></span><span class="entry-chevron" aria-hidden="true">›</span></button>
  <button class="line-card fab-option" type="button" data-fab="test"><span class="line-icon mesas">◎</span><span class="fab-option-text"><h3>Comprar teste</h3><p>Com semáforo da regra</p></span><span class="entry-chevron" aria-hidden="true">›</span></button>
  <button class="line-card fab-option" type="button" data-fab="funded"><span class="line-icon income">◆</span><span class="fab-option-text"><h3>Saque de Funded</h3><p>Reserva + reposição</p></span><span class="entry-chevron" aria-hidden="true">›</span></button>
 </div>`);
 document.querySelectorAll("[data-fab]").forEach(b=>b.onclick=()=>quick(b.dataset.fab));
};
$("#prevMonth").onclick=()=>{cursor.setMonth(cursor.getMonth()-1);assistantMessages=[];render()};
$("#nextMonth").onclick=()=>{cursor.setMonth(cursor.getMonth()+1);assistantMessages=[];render()};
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
let fabScrollTimer=null;
addEventListener("scroll",()=>{
 document.body.classList.add("scrolling");
 clearTimeout(fabScrollTimer);
 fabScrollTimer=setTimeout(()=>document.body.classList.remove("scrolling"),700);
},{passive:true});
render();
requestAnimationFrame(()=>setTimeout(()=>{
  const sp=document.querySelector("#splash");
  if(sp){sp.classList.add("done");setTimeout(()=>sp.remove(),480)}
},matchMedia("(prefers-reduced-motion: reduce)").matches?0:520));
