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
 settings:{testCap:400,testAvg:190,premiumPrice:29.9,subscribers:0,subscriberGoal:200,salaryDay:0,variableCap:0},balanceCheckedAt:null,testLosses:[]});
let state=load();
function load(){try{const b=blank(),d=JSON.parse(localStorage.getItem(KEY)||"{}");
 return {...b,...d,boxes:{...b.boxes,...(d.boxes||{})},settings:{...b.settings,...(d.settings||{})},
 entries:Array.isArray(d.entries)?d.entries:[],bills:Array.isArray(d.bills)?d.bills:[],paid:d.paid||{},balanceCheckedAt:d.balanceCheckedAt||null,testLosses:Array.isArray(d.testLosses)?d.testLosses:[]}}catch{return blank()}}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function money(v){return state.hidden?"R$ ••••":BRL.format(v||0)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

/* Ícones Lucide (ISC) embutidos como SVG, sem CDN e sem emoji. */
const LUCIDE={"house":[["path",{"d":"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"}],["path",{"d":"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"}]],"bot-message-square":[["path",{"d":"M12 6V2H8"}],["path",{"d":"m8 18-4 4V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2Z"}],["path",{"d":"M2 12h2"}],["path",{"d":"M9 11v2"}],["path",{"d":"M15 11v2"}],["path",{"d":"M20 12h2"}]],"boxes":[["path",{"d":"M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z"}],["path",{"d":"m7 16.5-4.74-2.85"}],["path",{"d":"m7 16.5 5-3"}],["path",{"d":"M7 16.5v5.17"}],["path",{"d":"M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z"}],["path",{"d":"m17 16.5-5-3"}],["path",{"d":"m17 16.5 4.74-2.85"}],["path",{"d":"M17 16.5v5.17"}],["path",{"d":"M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z"}],["path",{"d":"M12 8 7.26 5.15"}],["path",{"d":"m12 8 4.74-2.85"}],["path",{"d":"M12 13.5V8"}]],"receipt-text":[["path",{"d":"M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"}],["path",{"d":"M14 8H8"}],["path",{"d":"M16 12H8"}],["path",{"d":"M13 16H8"}]],"clipboard-check":[["rect",{"width":"8","height":"4","x":"8","y":"2","rx":"1","ry":"1"}],["path",{"d":"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"}],["path",{"d":"m9 14 2 2 4-4"}]],"sun":[["circle",{"cx":"12","cy":"12","r":"4"}],["path",{"d":"M12 2v2"}],["path",{"d":"M12 20v2"}],["path",{"d":"m4.93 4.93 1.41 1.41"}],["path",{"d":"m17.66 17.66 1.41 1.41"}],["path",{"d":"M2 12h2"}],["path",{"d":"M20 12h2"}],["path",{"d":"m6.34 17.66-1.41 1.41"}],["path",{"d":"m19.07 4.93-1.41 1.41"}]],"moon":[["path",{"d":"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"}]],"menu":[["line",{"x1":"4","x2":"20","y1":"12","y2":"12"}],["line",{"x1":"4","x2":"20","y1":"6","y2":"6"}],["line",{"x1":"4","x2":"20","y1":"18","y2":"18"}]],"x":[["path",{"d":"M18 6 6 18"}],["path",{"d":"m6 6 12 12"}]],"plus":[["path",{"d":"M5 12h14"}],["path",{"d":"M12 5v14"}]],"chevron-left":[["path",{"d":"m15 18-6-6 6-6"}]],"chevron-right":[["path",{"d":"m9 18 6-6-6-6"}]],"eye":[["path",{"d":"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}],["circle",{"cx":"12","cy":"12","r":"3"}]],"eye-off":[["path",{"d":"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"}],["path",{"d":"M14.084 14.158a3 3 0 0 1-4.242-4.242"}],["path",{"d":"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"}],["path",{"d":"m2 2 20 20"}]],"circle-arrow-down":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M12 8v8"}],["path",{"d":"m8 12 4 4 4-4"}]],"circle-arrow-up":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"m16 12-4-4-4 4"}],["path",{"d":"M12 16V8"}]],"target":[["circle",{"cx":"12","cy":"12","r":"10"}],["circle",{"cx":"12","cy":"12","r":"6"}],["circle",{"cx":"12","cy":"12","r":"2"}]],"hand-coins":[["path",{"d":"M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"}],["path",{"d":"m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"}],["path",{"d":"m2 16 6 6"}],["circle",{"cx":"16","cy":"9","r":"2.9"}],["circle",{"cx":"6","cy":"5","r":"3"}]],"landmark":[["line",{"x1":"3","x2":"21","y1":"22","y2":"22"}],["line",{"x1":"6","x2":"6","y1":"18","y2":"11"}],["line",{"x1":"10","x2":"10","y1":"18","y2":"11"}],["line",{"x1":"14","x2":"14","y1":"18","y2":"11"}],["line",{"x1":"18","x2":"18","y1":"18","y2":"11"}],["polygon",{"points":"12 2 20 7 4 7"}]],"flask-conical":[["path",{"d":"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"}],["path",{"d":"M6.453 15h11.094"}],["path",{"d":"M8.5 2h7"}]],"gem":[["path",{"d":"M6 3h12l4 6-10 13L2 9Z"}],["path",{"d":"M11 3 8 9l4 13 4-13-3-6"}],["path",{"d":"M2 9h20"}]],"piggy-bank":[["path",{"d":"M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"}],["path",{"d":"M2 9v1c0 1.1.9 2 2 2h1"}],["path",{"d":"M16 11h.01"}]],"wallet":[["path",{"d":"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"}],["path",{"d":"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"}]],"chart-column":[["path",{"d":"M3 3v16a2 2 0 0 0 2 2h16"}],["path",{"d":"M18 17V9"}],["path",{"d":"M13 17V5"}],["path",{"d":"M8 17v-3"}]],"pencil":[["path",{"d":"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{"d":"m15 5 4 4"}]],"trash-2":[["path",{"d":"M3 6h18"}],["path",{"d":"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"}],["path",{"d":"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"}],["line",{"x1":"10","x2":"10","y1":"11","y2":"17"}],["line",{"x1":"14","x2":"14","y1":"11","y2":"17"}]],"pause":[["rect",{"x":"14","y":"4","width":"4","height":"16","rx":"1"}],["rect",{"x":"6","y":"4","width":"4","height":"16","rx":"1"}]],"play":[["polygon",{"points":"6 3 20 12 6 21 6 3"}]],"check":[["path",{"d":"M20 6 9 17l-5-5"}]],"triangle-alert":[["path",{"d":"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{"d":"M12 9v4"}],["path",{"d":"M12 17h.01"}]],"download":[["path",{"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["polyline",{"points":"7 10 12 15 17 10"}],["line",{"x1":"12","x2":"12","y1":"15","y2":"3"}]],"upload":[["path",{"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["polyline",{"points":"17 8 12 3 7 8"}],["line",{"x1":"12","x2":"12","y1":"3","y2":"15"}]],"file-down":[["path",{"d":"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"}],["path",{"d":"M14 2v4a2 2 0 0 0 2 2h4"}],["path",{"d":"M12 18v-6"}],["path",{"d":"m9 15 3 3 3-3"}]],"database-backup":[["ellipse",{"cx":"12","cy":"5","rx":"9","ry":"3"}],["path",{"d":"M3 12a9 3 0 0 0 5 2.69"}],["path",{"d":"M21 9.3V5"}],["path",{"d":"M3 5v14a9 3 0 0 0 6.47 2.88"}],["path",{"d":"M12 12v4h4"}],["path",{"d":"M13 20a5 5 0 0 0 9-3 4.5 4.5 0 0 0-4.5-4.5c-1.33 0-2.54.54-3.41 1.41L12 16"}]],"sparkles":[["path",{"d":"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"}],["path",{"d":"M20 3v4"}],["path",{"d":"M22 5h-4"}],["path",{"d":"M4 17v2"}],["path",{"d":"M5 18H3"}]],"scale":[["path",{"d":"m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"}],["path",{"d":"m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"}],["path",{"d":"M7 21h10"}],["path",{"d":"M12 3v18"}],["path",{"d":"M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"}]],"gauge":[["path",{"d":"m12 14 4-4"}],["path",{"d":"M3.34 19a10 10 0 1 1 17.32 0"}]],"list-checks":[["path",{"d":"m3 17 2 2 4-4"}],["path",{"d":"m3 7 2 2 4-4"}],["path",{"d":"M13 6h8"}],["path",{"d":"M13 12h8"}],["path",{"d":"M13 18h8"}]],"calendar-clock":[["path",{"d":"M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"}],["path",{"d":"M16 2v4"}],["path",{"d":"M8 2v4"}],["path",{"d":"M3 10h5"}],["path",{"d":"M17.5 17.5 16 16.3V14"}],["circle",{"cx":"16","cy":"16","r":"6"}]],"shield-check":[["path",{"d":"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}],["path",{"d":"m9 12 2 2 4-4"}]],"history":[["path",{"d":"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{"d":"M3 3v5h5"}],["path",{"d":"M12 7v5l4 2"}]],"circle-help":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"}],["path",{"d":"M12 17h.01"}]],"info":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"M12 16v-4"}],["path",{"d":"M12 8h.01"}]],"rotate-ccw":[["path",{"d":"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{"d":"M3 3v5h5"}]],"sliders-horizontal":[["line",{"x1":"21","x2":"14","y1":"4","y2":"4"}],["line",{"x1":"10","x2":"3","y1":"4","y2":"4"}],["line",{"x1":"21","x2":"12","y1":"12","y2":"12"}],["line",{"x1":"8","x2":"3","y1":"12","y2":"12"}],["line",{"x1":"21","x2":"16","y1":"20","y2":"20"}],["line",{"x1":"12","x2":"3","y1":"20","y2":"20"}],["line",{"x1":"14","x2":"14","y1":"2","y2":"6"}],["line",{"x1":"8","x2":"8","y1":"10","y2":"14"}],["line",{"x1":"16","x2":"16","y1":"18","y2":"22"}]],"calculator":[["rect",{"width":"16","height":"20","x":"4","y":"2","rx":"2"}],["line",{"x1":"8","x2":"16","y1":"6","y2":"6"}],["line",{"x1":"16","x2":"16","y1":"14","y2":"18"}],["path",{"d":"M16 10h.01"}],["path",{"d":"M12 10h.01"}],["path",{"d":"M8 10h.01"}],["path",{"d":"M12 14h.01"}],["path",{"d":"M8 14h.01"}],["path",{"d":"M12 18h.01"}],["path",{"d":"M8 18h.01"}]],"badge-check":[["path",{"d":"M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"}],["path",{"d":"m9 12 2 2 4-4"}]],"octagon-x":[["path",{"d":"m15 9-6 6"}],["path",{"d":"M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z"}],["path",{"d":"m9 9 6 6"}]],"arrow-right":[["path",{"d":"M5 12h14"}],["path",{"d":"m12 5 7 7-7 7"}]],"trending-up":[["polyline",{"points":"22 7 13.5 15.5 8.5 10.5 2 17"}],["polyline",{"points":"16 7 22 7 22 13"}]],"trending-down":[["polyline",{"points":"22 17 13.5 8.5 8.5 13.5 2 7"}],["polyline",{"points":"16 17 22 17 22 11"}]],"circle-check":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"m9 12 2 2 4-4"}]],"circle-x":[["circle",{"cx":"12","cy":"12","r":"10"}],["path",{"d":"m15 9-6 6"}],["path",{"d":"m9 9 6 6"}]],"clock":[["circle",{"cx":"12","cy":"12","r":"10"}],["polyline",{"points":"12 6 12 12 16 14"}]],"refresh-ccw":[["path",{"d":"M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{"d":"M3 3v5h5"}],["path",{"d":"M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"}],["path",{"d":"M16 16h5v5"}]],"save":[["path",{"d":"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"}],["path",{"d":"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"}],["path",{"d":"M7 3v4a1 1 0 0 0 1 1h7"}]],"file-json":[["path",{"d":"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"}],["path",{"d":"M14 2v4a2 2 0 0 0 2 2h4"}],["path",{"d":"M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1"}],["path",{"d":"M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1"}]],"file-spreadsheet":[["path",{"d":"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"}],["path",{"d":"M14 2v4a2 2 0 0 0 2 2h4"}],["path",{"d":"M8 13h2"}],["path",{"d":"M14 13h2"}],["path",{"d":"M8 17h2"}],["path",{"d":"M14 17h2"}]]};
function icon(name,cls=""){const parts=LUCIDE[name]||LUCIDE.info;
 return `<svg class="lucide ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${parts.map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([k,v])=>`${k}="${v}"`).join(" ")}/>`).join("")}</svg>`}
/* Ícone oficial Prumo do Vakaaly, desenho incorporado sem arquivo externo. */
function prumoIcon(cls=""){return `<svg class="prumo-icon ${cls}" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M6 6 L20 34 L34 6 L27 6 L20 21 L13 6 Z" fill="#2E3440"/><rect x="18.6" y="4" width="2.8" height="9" rx="1.4" fill="#2A55E8"/><circle cx="20" cy="17" r="3" fill="#2A55E8"/></svg>`}
/* Logo de trade aprovada: candles normais verde/vermelho sem seta, SVG inline. */
function tradeLogoIcon(cls=""){const c=(x,y,h,fill)=>`<line x1="${x+3}" y1="${y-5}" x2="${x+3}" y2="${y+h+5}" stroke="#D8B36A" stroke-width="1.6" stroke-linecap="round"/><rect x="${x}" y="${y}" width="6" height="${h}" rx=".8" fill="${fill}" stroke="#D8B36A" stroke-width="1.1"/><rect x="${x+1.4}" y="${y+1.2}" width="1.5" height="${h-2.4}" rx=".7" fill="rgba(255,255,255,.38)"/>`;
 return `<svg class="trade-logo-icon ${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${c(3,25,14,"#C1272D")}${c(12,20,14,"#1E9E5A")}${c(21,16,13,"#C1272D")}${c(30,11,15,"#1E9E5A")}${c(39,6,15,"#22B573")}</svg>`}
function curMonth(){return `${cursor.getFullYear()}-${pad2(cursor.getMonth()+1)}`}
function monthEntries(){return state.entries.filter(e=>monthKey(e.date)===curMonth())}
function sum(list){return list.reduce((a,e)=>a+Number(e.amount||0),0)}
function totals(){
  const allMonth=monthEntries(), now0=new Date(), isCurrentMonth=curMonth()===localISO(now0).slice(0,7);
  const es=isCurrentMonth?allMonth.filter(e=>e.date<=todayISO()):allMonth;
  const futureIgnored=isCurrentMonth?allMonth.filter(e=>e.date>todayISO()):[];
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
  return{es,futureIgnored,income,expense,incomeCasa,expenseCasa,expenseMesas,expenseOther,billsDue,billsTotal,billsPaid,saved,safe,daysLeft,perDay:safe/daysLeft,testSpend,funded,vakaalyIn,vakaalyOut};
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
const navItems=[["hoje","house","Hoje"],["assistente","bot-message-square","Assistente"],["caixinhas","boxes","Caixinhas"],["extrato","receipt-text","Extrato"],["revisao","clipboard-check","Revisão"]];
function scrollTopNow(){const h=document.documentElement,prev=h.style.scrollBehavior;h.style.scrollBehavior="auto";window.scrollTo(0,0);h.scrollTop=0;document.body.scrollTop=0;h.style.scrollBehavior=prev}
function renderNav(){
  const html=navItems.map(([id,iconName,label])=>`<button type="button" data-view="${id}" class="${view===id?"active":""}"><span class="nav-icon">${icon(iconName)}</span>${label}</button>`).join("");
  $("#sideNav").innerHTML=html;
  document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{view=b.dataset.view;closeDrawer();render();scrollTopNow()});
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
function line(area,iconName,title,sub,value,detail){
 return `<button class="line-card" type="button" data-line="${area}">
  <span class="line-icon ${area}">${area==="vakaaly"?prumoIcon():area==="mesas"?tradeLogoIcon():icon(iconName)}</span>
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
    <div class="hero-bar-label"><span>Sobra sobre o que entrou</span><span>${t.income?Math.max(0,Math.min(100,Math.round(t.safe/t.income*100))):0}%</span></div>
    <div class="rhythm" role="progressbar" aria-label="Sobra sobre o que entrou" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${t.income?Math.max(0,Math.min(100,Math.round(t.safe/t.income*100))):0}"><i style="width:${t.income?Math.max(0,Math.min(100,t.safe/t.income*100)):0}%"></i></div>
    <div class="hero-meta"><span>Entrou ${money(t.income)}</span><span>Contas ${money(t.billsTotal)}</span></div>
    <div class="hero-meta hero-meta-month"><span>Mês ${Math.round(monthProgress())}% percorrido</span><span>${t.daysLeft} dia${t.daysLeft>1?"s":""} restantes</span></div>
    <button class="link-btn" type="button" id="howSafe">Como cheguei aqui ${icon("chevron-right")}</button>
   </section>
   <div class="exception ${ex.ok?"ok":""}"><span class="exception-icon">${icon(ex.ok?"shield-check":"triangle-alert")}</span><p><strong>${ex.title}</strong><br><small>${ex.sub}</small></p></div>
   <div class="quick">
     <button type="button" data-quick="income"><span>${icon("circle-arrow-down")}</span>Renda</button>
     <button type="button" data-quick="expense"><span>${icon("circle-arrow-up")}</span>Gasto</button>
     <button type="button" data-quick="test"><span>${icon("target")}</span>Teste</button>
     <button type="button" data-quick="funded"><span>${icon("hand-coins")}</span>Saque</button>
   </div>
  </div>
  <div class="lines">
    ${line("casa","landmark","Casa","Renda, contas e gastos da casa",money(t.incomeCasa-t.expenseCasa-t.billsTotal),`${money(t.billsPaid)} de contas pagas`)}
    ${line("mesas","flask-conical","Mesas","Testes, Funded e giro",money(state.boxes.giro),`caixa: ${caixaTestes} de 5 testes · teto ${Math.round(capPct)}%`)}
    ${line("vakaaly","gem","Vakaaly","Projeto e assinantes",money(t.vakaalyIn-t.vakaalyOut),`${state.settings.subscribers} de ${state.settings.subscriberGoal} Premium`)}
    <section class="card">
      <h3>${icon("scale")}Cabe comprar um teste?</h3>
      <p class="muted">Mesma conta do assistente: saldo conferido, contas, reserva, teto e trava emocional.</p>
      <button class="primary" type="button" id="canTest">${icon("scale")}Conferir agora</button>
      <button class="secondary assistant-open" type="button" id="openAssistant">${icon("bot-message-square")}Perguntar ao assistente</button>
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
 $("#openAssistant").onclick=()=>{view="assistente";render();scrollTopNow()};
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
       ${paused?"":`<button class="mini-btn ${paid?"paid":""}" data-pay="${b.id}" aria-pressed="${paid}">${paid?icon("rotate-ccw")+"Paga · desfazer":icon("check")+"Marcar paga"}</button>`}
       <button class="mini-btn" data-bill-edit="${b.id}">${icon("pencil")}Editar</button>
       <button class="mini-btn" data-bill-pause="${b.id}">${icon(paused?"play":"pause")}${paused?"Retomar":"Pausar"}</button>
       <button class="mini-btn danger-ghost" data-bill-del="${b.id}">${icon("trash-2")}Excluir</button>
      </div></div>`}).join(""):`<p class="muted">Nenhuma conta fixa cadastrada.</p>`}
    <div class="actions"><button class="secondary" id="addBill">${icon("plus")}Nova conta fixa</button><button class="primary" id="goExtrato">${icon("receipt-text")}Ver extrato</button></div>`);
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
    <div class="loss-box" id="lossBox"></div>
    <div class="actions"><button class="secondary" id="sheetTest">${icon("target")}Comprar teste</button><button class="primary" id="sheetFunded">${icon("hand-coins")}Registrar saque</button></div>`,"mesas");
   renderLossBox($("#lossBox"),()=>lineDetail("mesas"));
   $("#sheetTest").onclick=()=>quick("test"); $("#sheetFunded").onclick=()=>quick("funded");
 }
 if(area==="vakaaly"){
   const gross=state.settings.subscribers*state.settings.premiumPrice;
   openSheet("Vakaaly",`
    <div class="row"><span>Resultado do projeto no mês</span><strong class="amount">${money(t.vakaalyIn-t.vakaalyOut)}</strong></div>
    <div class="row"><span>Assinantes Premium</span><strong>${state.settings.subscribers} de ${state.settings.subscriberGoal}</strong></div>
    <div class="progress"><i style="width:${Math.min(100,state.settings.subscribers/state.settings.subscriberGoal*100)}%"></i></div>
    <p class="muted">Receita bruta atual pela conta simples: ${money(gross)}/mês, antes de taxas e impostos. Meta de ${state.settings.subscriberGoal} assinantes é referência, não promessa.</p>
    <div class="actions"><button class="secondary" id="vakCost">${icon("circle-arrow-up")}Custo do Vakaaly</button><button class="primary" id="vakIncome">${icon("circle-arrow-down")}Receita do Vakaaly</button></div>`,"vakaaly");
   $("#vakCost").onclick=()=>entryForm({kind:"expense",area:"vakaaly",category:"Custo do Vakaaly"});
   $("#vakIncome").onclick=()=>entryForm({kind:"income",area:"vakaaly",category:"Receita do Vakaaly"});
 }
}
/* Assistente sem IA: cartão de decisão por regra local sobre lançamentos reais. */
let assistantMessages=[];
let assistantValues={teste:"",gasto:"",saque:""};
function fmtDateTime(v){const d=new Date(v);return Number.isNaN(d.getTime())?"":d.toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})}
function lastBackupInfo(){
 try{const v=localStorage.getItem("gestor-ultimo-backup");if(!v)return{at:null,label:"Nenhum backup JSON baixado neste navegador ainda.",ageDays:null};
  const age=Math.floor((Date.now()-new Date(v).getTime())/86400000);
  return{at:v,ageDays:age,label:`Último backup JSON: ${fmtDateTime(v)}${age>0?` (há ${age} dia${age>1?"s":""})`:" (hoje)"}.`};
 }catch{return{at:null,label:"",ageDays:null}}
}
function balanceFreshness(){
 const relevant=state.entries.filter(e=>e.date<=todayISO()).map(e=>e.date).sort();
 const lastEntryDate=relevant.length?relevant[relevant.length-1]:null;
 const checkedAt=state.balanceCheckedAt||null;
 const ref=checkedAt?new Date(checkedAt):(lastEntryDate?new Date(lastEntryDate+"T12:00:00"):null);
 const ageDays=ref?Math.max(0,Math.floor((Date.now()-ref.getTime())/86400000)):null;
 const stale=!ref||ageDays>3;
 const label=!ref?"Saldo nunca conferido e sem lançamento relevante.":
  checkedAt?`Saldo conferido ${ageDays===0?"hoje":`há ${ageDays} dia${ageDays>1?"s":""}`} (${fmtDateTime(checkedAt)}).`:
  `Sem conferência registrada; último lançamento relevante ${ageDays===0?"hoje":`há ${ageDays} dia${ageDays>1?"s":""}`} (${lastEntryDate.split("-").reverse().join("/")}).`;
 return{checkedAt,lastEntryDate,ageDays,stale,label};
}
function emotionalLock(){
 const losses=[...(state.testLosses||[])].sort((a,b)=>String(a.at).localeCompare(String(b.at)));
 const last=losses.length?losses[losses.length-1]:null;
 if(!last)return{active:false,last:null,until:null};
 const until=new Date(new Date(last.at).getTime()+24*3600000);
 return{active:Date.now()<until.getTime(),last,until};
}
function markTestLoss(){
 pushUndo();state.demo=false;
 state.testLosses=[...(state.testLosses||[]),{id:uid(),at:new Date().toISOString()}];
 save();render();toast("Teste perdido registrado · espera de 24h ativa",true);
}
function renderLossBox(el,rerender){
 if(!el)return;const lock=emotionalLock();
 el.innerHTML=`<div class="loss-card ${lock.active?"active":""}">
  <span class="loss-icon">${icon(lock.active?"clock":"shield-check")}</span>
  <div><strong>${lock.active?"Trava emocional ativa":"Trava emocional"}</strong>
  <p class="muted small">${lock.active?`Teste perdido registrado em ${fmtDateTime(lock.last.at)}. Rever compra só depois de ${fmtDateTime(lock.until)}.`:"Se um teste reprovar, marque aqui. O assistente e o semáforo respondem Espera por 24h."}</p></div>
  <button type="button" class="mini-btn" id="markLoss">${icon("octagon-x")}Marcar teste perdido</button></div>`;
 el.querySelector("#markLoss").onclick=()=>{markTestLoss();if(rerender)rerender()};
}
function assistantData(){
 const t=totals(), now=new Date(), isCurrent=curMonth()===localISO(now).slice(0,7);
 const unpaid=t.billsDue.filter(b=>!state.paid[curMonth()+":"+b.id]);
 const unpaidTotal=sum(unpaid.map(b=>({amount:b.amount})));
 const overdue=isCurrent?unpaid.filter(b=>b.dueDay<now.getDate()):[];
 const reserve=state.boxes.reserva||0, giro=state.boxes.giro||0;
 const reserveGoal=t.billsTotal*3, testAvg=state.settings.testAvg||0, caixaGoal=testAvg*5;
 const cap=state.settings.testCap||0, capLeft=Math.max(0,cap-t.testSpend);
 const freshness=balanceFreshness(), lock=emotionalLock(), backup=lastBackupInfo();
 const missing=[];
 if(!isCurrent)missing.push("voltar para o mês atual");
 if(t.income<=0)missing.push("lançar a renda já recebida do mês");
 if(!t.billsDue.length)missing.push("cadastrar as contas fixas");
 const incomplete=[];
 if(freshness.stale)incomplete.push("conferir o saldo");
 if(overdue.length)incomplete.push(`baixar ou confirmar ${overdue.length} conta${overdue.length>1?"s vencidas":" vencida"}`);
 const cashAvailable=t.income-t.expense-t.saved-t.billsPaid;
 return{t,isCurrent,unpaid,unpaidTotal,overdue,reserve,giro,reserveGoal,testAvg,caixaGoal,cap,capLeft,missing,incomplete,freshness,lock,backup,cashAvailable,
  salaryDay:Number(state.settings.salaryDay||0),variableCap:Number(state.settings.variableCap||0)};
}
function assistantRows(d,extra=[]){
 return [
  ["Sobra segura (só o que já entrou)",money(d.t.safe)],
  ["Contas fixas do mês",money(d.t.billsTotal)],
  ["Contas ainda em aberto",d.unpaid.length?`${money(d.unpaidTotal)} (${d.unpaid.map(b=>esc(b.name)).join(", ")})`:money(0)],
  ["Reserva",d.reserveGoal?`${money(d.reserve)} de ${money(d.reserveGoal)}`:money(d.reserve)],
  ["Caixa de testes (meta de giro)",d.caixaGoal?`${money(d.giro)} de ${money(d.caixaGoal)}`:money(d.giro)],
  ["Saldo conferido",esc(d.freshness.label)],
  ["Último backup",esc(d.backup.label)],
  ...extra
 ];
}
function missingAnswer(d){
 return{level:"amber",label:"Âmbar · falta dado",title:"Espera. Falta dado para decidir.",
  body:`Para não inventar número, primeiro precisa ${d.missing.join(" e ")}. Renda prevista, saque pedido e assinante futuro não entram na conta.`,
  rows:assistantRows(d),next:"Lance só o que já caiu, cadastre as contas fixas e confira o saldo. Depois pergunte de novo."};
}
function staleGate(d,answer){
 if(answer.level!=="green"||(!d.freshness.stale&&!d.overdue.length))return answer;
 const reasons=[];
 if(d.freshness.stale)reasons.push(d.freshness.label);
 if(d.overdue.length)reasons.push(`${d.overdue.length} conta${d.overdue.length>1?"s vencidas":" vencida"} sem baixa (${d.overdue.map(b=>esc(b.name)).join(", ")}).`);
 return{...answer,level:"amber",label:"Âmbar · espera conferir",
  title:"Espera. Cabe nos números lançados, mas o dado pode estar velho.",
  body:`${answer.body}<br><strong>Antes de decidir:</strong> ${reasons.join(" ")}`,
  next:"Confira o saldo na conta, lance o que faltar, baixe as contas vencidas e toque em “Conferi meu saldo agora”."};
}
/* Motor único: semáforo e assistente usam exatamente esta decisão. */
function evaluateTestPurchase(price,d=assistantData()){
 const after=d.t.safe-price, checks=[], red=[], amber=[];
 const add=(ok,title,sub,severity)=>{checks.push({ok,title,sub,severity});if(!ok)(severity==="red"?red:amber).push(sub)};
 add(d.missing.length===0,"Dados mínimos",d.missing.length?`Falta ${d.missing.join(" e ")}`:"Renda recebida e contas fixas lançadas","amber");
 add(!d.freshness.stale,"Saldo conferido",d.freshness.label,"amber");
 add(d.overdue.length===0,"Contas vencidas baixadas",d.overdue.length?`${d.overdue.map(b=>b.name).join(", ")} sem baixa`:"Nenhuma conta vencida sem baixa","amber");
 add(!d.lock.active,"Trava emocional de 24h",d.lock.active?`Teste perdido em ${fmtDateTime(d.lock.last.at)}; rever depois de ${fmtDateTime(d.lock.until)}`:"Nenhum teste perdido nas últimas 24h","amber");
 add(after>=0,"Sobra depois da compra",after>=0?`Sobra fica em ${money(after)}`:`Sobra ficaria negativa em ${money(after)}`,"red");
 add(price<=d.capLeft,"Teto mensal de testes",price<=d.capLeft?`${money(d.t.testSpend)} + ${money(price)} de ${money(d.cap)}`:`Passa ${money(price-d.capLeft)} do teto restante de ${money(d.capLeft)}`,"red");
 add(d.reserve>0,"Reserva separada",d.reserve>0?`${money(d.reserve)} intocados na reserva`:"Reserva zerada: separe antes de comprar teste","amber");
 checks.push({ok:price<=d.giro,title:"Caixa de testes (meta, não condição)",severity:"info",
  sub:price<=d.giro?`Caixa cobre os ${money(price)}`:`Caixa tem ${money(d.giro)}; faltam ${money(price-d.giro)} para pagar só pela caixa. A meta de 5 testes não bloqueia o primeiro.`});
 const level=red.length?"red":amber.length?"amber":"green";
 const rows=assistantRows(d,[["Teste avaliado","− "+money(price)],["Sobra depois da compra",money(after)],["Teto de testes restante",money(d.capLeft)],
  ["Trava emocional",d.lock.active?`Ativa até ${fmtDateTime(d.lock.until)}`:"Livre"]]);
 let answer;
 if(level==="red")answer={level,label:"Vermelho · não cabe",title:"Não cabe no orçamento agora.",
  body:`Comprando por <strong>${money(price)}</strong>, a sobra segura iria para <strong>${money(after)}</strong>. ${red.join(". ")}.`,
  rows,next:after<0?`Espera entrar renda nova ou avalia um teste de até ${money(Math.max(0,d.t.safe))} sem deixar a sobra negativa.`:"Espera o próximo mês ou revisa o teto conscientemente em Ajustar plano."};
 else if(level==="amber")answer={level,label:"Âmbar · espera",title:"Espera. Ainda não fecha com segurança.",
  body:`A sobra depois seria <strong>${money(after)}</strong>, mas ${amber.join("; ")}.`,
  rows,next:d.lock.active?`Rever depois de ${fmtDateTime(d.lock.until)}. Esperar também é gestão.`:"Resolve o item em espera, confere o saldo e pergunta de novo."};
 else answer={level,label:"Verde · cabe no orçamento",title:"Cabe no orçamento.",
  body:`Depois da compra a sobra fica em <strong>${money(after)}</strong>, dentro do teto e sem tocar na reserva de <strong>${money(d.reserve)}</strong>. ${price>d.giro?`A caixa tem ${money(d.giro)} e não cobre sozinha, mas a meta de 5 testes é giro, não condição para o primeiro. `:""}Isso é só caber no orçamento; o resultado do teste ninguém promete.`,
  rows,next:"Se decidir comprar, registra o custo e segue o plano. Se reprovar, marca o teste perdido e respeita a espera de 24h."};
 return{...answer,checks,after,price,valid:Number.isFinite(price)&&price>0};
}
function nextSalaryDate(day){
 const now=new Date();let d=new Date(now.getFullYear(),now.getMonth(),Math.min(day,new Date(now.getFullYear(),now.getMonth()+1,0).getDate()));
 if(d<new Date(now.getFullYear(),now.getMonth(),now.getDate()))d=new Date(now.getFullYear(),now.getMonth()+1,Math.min(day,new Date(now.getFullYear(),now.getMonth()+2,0).getDate()));
 return d;
}
function assistantAnswer(kind,value){
 const d=assistantData();
 if(kind==="teste")return evaluateTestPurchase(value,d);
 if(kind==="falta"){
  const items=[...d.missing];
  if(d.freshness.stale)items.push("conferir o saldo e tocar em “Conferi meu saldo agora”");
  if(d.overdue.length)items.push(`baixar contas vencidas: ${d.overdue.map(b=>b.name).join(", ")}`);
  if(!d.salaryDay)items.push("informar o dia do próximo salário em Ajustar plano");
  if(!d.variableCap)items.push("definir o teto de gasto variável em Ajustar plano");
  if(!d.testAvg)items.push("informar o valor médio de um teste");
  if(!d.backup.at||d.backup.ageDays>7)items.push("baixar um backup JSON");
  if(d.t.futureIgnored.length)items.push(`${d.t.futureIgnored.length} lançamento(s) futuro(s) estão fora da sobra até a data chegar`);
  const ok=items.length===0;
  return{level:ok?"green":"amber",label:ok?"Verde · em dia":"Âmbar · falta lançar/conferir",
   title:ok?"Nada pendente que eu consiga ver.":`${items.length} ponto${items.length>1?"s":""} para deixar a decisão confiável.`,
   body:ok?"Renda, contas, saldo conferido e backup estão em dia pelos registros deste navegador.":`Falta: <strong>${items.map(esc).join("; ")}</strong>.`,
   rows:assistantRows(d),next:ok?"Mantém a conferência do saldo em dia.":"Resolve um item por vez, começando pelo saldo conferido."};
 }
 if(kind==="historico"){
  const es=state.entries.filter(e=>e.date<=todayISO());
  const buys=es.filter(e=>e.category==="Compra de teste"), outs=es.filter(e=>e.category==="Saque de Funded");
  const cost=sum(buys),back=sum(outs),net=back-cost;
  const first=es.length?es.map(e=>e.date).sort()[0]:null;
  return{level:net>=0?"green":"amber",label:net>=0?"Verde · voltou mais do que custou":"Âmbar · ainda não voltou",
   title:`Testes custaram ${money(cost)} e voltaram ${money(back)}.`,
   body:`Resultado líquido registrado: <strong>${money(net)}</strong>, em ${buys.length} compra(s) de teste e ${outs.length} saque(s). ${first?`Histórico lançado desde ${first.split("-").reverse().join("/")}; se houve teste ou saque antes disso sem lançamento, ele não está nesta conta.`:"Nenhum histórico lançado ainda."}`,
   rows:assistantRows(d,[["Compras de teste",`${buys.length} · ${money(cost)}`],["Saques recebidos",`${outs.length} · ${money(back)}`],["Líquido registrado",money(net)]]),
   next:"Usa o líquido registrado para decidir reposição, sem contar saque pedido ou futuro."};
 }
 if(d.missing.length)return missingAnswer(d);
 if(kind==="semana"){
  const days=Math.min(7,d.t.daysLeft),teto=Math.max(0,d.t.perDay*days);
  if(d.t.safe<=0)return{level:"red",label:"Vermelho · segura o gasto",title:"Essa semana, o teto é zero.",
   body:`A sobra segura está em <strong>${money(d.t.safe)}</strong> para <strong>${d.t.daysLeft} dias</strong> restantes.`,
   rows:assistantRows(d,[["Dias restantes",String(d.t.daysLeft)],["Ritmo por dia",money(d.t.perDay)+"/dia"]]),
   next:"Corta o gasto não essencial e lança qualquer renda que entrar antes de liberar novo teto."};
  return staleGate(d,{level:"green",label:"Verde · dentro do ritmo",title:`Até ${money(teto)} nos próximos ${days} dias.`,
   body:`Sobra segura <strong>${money(d.t.safe)}</strong> dividida por <strong>${d.t.daysLeft} dias</strong>, vezes ${days} dias. Ritmo de <strong>${money(d.t.perDay)}/dia</strong>.`,
   rows:assistantRows(d,[["Dias restantes",String(d.t.daysLeft)],["Ritmo por dia",money(d.t.perDay)+"/dia"],["Teto do período",money(teto)]]),
   next:"Dia que gastar menos, guarda a diferença. Dia que passar, compensa no seguinte."});
 }
 if(kind==="contas"){
  if(!d.salaryDay)return{level:"amber",label:"Âmbar · falta dado",title:"Falta o dia do próximo salário.",
   body:"Sem essa data eu não sei até onde projetar as contas sem inventar calendário.",
   rows:assistantRows(d),next:"Informe o dia do salário em Revisão → Ajustar plano e pergunte de novo."};
  const salary=nextSalaryDate(d.salaryDay),now=new Date();
  const current=d.unpaid.filter(b=>salary.getMonth()!==now.getMonth()||b.dueDay<=d.salaryDay);
  let upcoming=[...current];
  if(salary.getMonth()!==now.getMonth()){
   const nextKey=localISO(salary).slice(0,7);
   upcoming=upcoming.concat(state.bills.filter(b=>b.active!==false&&b.dueDay<=d.salaryDay&&!state.paid[nextKey+":"+b.id]));
  }
  const dueTotal=sum(upcoming.map(b=>({amount:b.amount}))),after=d.cashAvailable-dueTotal;
  const answer={level:after>=0?"green":"red",label:after>=0?"Verde · contas cobertas":"Vermelho · falta caixa",
   title:after>=0?`Contas até ${salary.toLocaleDateString("pt-BR")} estão cobertas.`:`Faltam ${money(Math.abs(after))} até o próximo salário.`,
   body:`Dinheiro já lançado e livre de gastos, guardados e contas pagas: <strong>${money(d.cashAvailable)}</strong>. Contas em aberto até o salário: <strong>${money(dueTotal)}</strong>${upcoming.length?` (${upcoming.map(b=>esc(b.name)).join(", ")})`:""}. Depois delas: <strong>${money(after)}</strong>.`,
   rows:assistantRows(d,[["Próximo salário",salary.toLocaleDateString("pt-BR")],["Livre lançado hoje",money(d.cashAvailable)],["Contas até lá",money(dueTotal)],["Depois das contas",money(after)]]),
   next:after>=0?"Mantém esse valor separado até as contas vencerem.":"Segura gasto novo e prioriza as contas que vencem antes do salário."};
  return staleGate(d,answer);
 }
 if(kind==="gasto"){
  const after=d.t.safe-value,week=Math.max(0,d.t.perDay*Math.min(7,d.t.daysLeft));
  const answer=value>d.t.safe?{level:"red",label:"Vermelho · não cabe",title:"Não cabe na sobra segura.",
    body:`Gastar <strong>${money(value)}</strong> deixaria a sobra em <strong>${money(after)}</strong>, furando contas ou reserva já descontadas.`,
    rows:assistantRows(d,[["Gasto avaliado","− "+money(value)],["Sobra depois",money(after)],["Teto da semana",money(week)]]),
    next:`Reduz para até ${money(Math.max(0,d.t.safe))} ou espera entrar renda nova.`}
   :value>week?{level:"amber",label:"Âmbar · espera/ajusta",title:"Cabe no mês, mas estoura o ritmo da semana.",
    body:`Depois sobrariam <strong>${money(after)}</strong>, porém o teto de ritmo da semana é <strong>${money(week)}</strong>.`,
    rows:assistantRows(d,[["Gasto avaliado","− "+money(value)],["Sobra depois",money(after)],["Teto da semana",money(week)]]),
    next:"Divide a compra, espera a próxima semana ou compensa cortando outro gasto."}
   :{level:"green",label:"Verde · cabe no orçamento",title:"Cabe no orçamento e no ritmo da semana.",
    body:`Depois do gasto de <strong>${money(value)}</strong>, a sobra fica em <strong>${money(after)}</strong>.`,
    rows:assistantRows(d,[["Gasto avaliado","− "+money(value)],["Sobra depois",money(after)],["Teto da semana",money(week)]]),
    next:"Se decidir gastar, lança na hora para o saldo continuar conferido."};
  return staleGate(d,answer);
 }
 if(kind==="dividir"){
  if(!d.testAvg)return{level:"amber",label:"Âmbar · falta dado",title:"Falta o valor médio de um teste.",
   body:"Sem ele não dá para saber quanto falta para a caixa de 5 testes.",
   rows:assistantRows(d),next:"Informe o valor médio em Revisão → Ajustar plano."};
  const faltaCaixa=Math.max(0,d.caixaGoal-d.giro),faltaReserva=Math.max(0,d.reserveGoal-d.reserve);
  const toCaixa=Math.min(value,faltaCaixa),rest1=value-toCaixa,toReserva=Math.min(rest1,faltaReserva),toCasa=rest1-toReserva;
  const answer={level:toCasa===value?"green":"amber",label:toCasa===value?"Verde · excedente livre":"Âmbar · dividir antes de gastar",
   title:`Divisão de ${money(value)}: caixa, reserva e casa.`,
   body:`Saque não é salário. Primeiro <strong>${money(toCaixa)}</strong> para a caixa de testes, depois <strong>${money(toReserva)}</strong> para a reserva. Só <strong>${money(toCasa)}</strong> ficam livres para a casa/gasto.`,
   rows:assistantRows(d,[["Saque líquido recebido",money(value)],["Para caixa de testes",money(toCaixa)],["Para reserva",money(toReserva)],["Livre para casa",money(toCasa)]]),
   next:"Registra o saque já dividido. Não conta saque pedido, só o líquido recebido."};
  return staleGate(d,answer);
 }
 if(kind==="ritmo"){
  if(!d.variableCap)return{level:"amber",label:"Âmbar · falta dado",title:"Falta o teto de gasto variável.",
   body:"Sem teto definido eu só consigo mostrar quanto saiu, não dizer se está no ritmo sem inventar limite.",
   rows:assistantRows(d,[["Gasto variável da Casa",money(d.t.expenseCasa)]]),
   next:"Defina o teto variável mensal em Revisão → Ajustar plano."};
  const now=new Date(),dim=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
  const expected=d.variableCap*now.getDate()/dim,actual=d.t.expenseCasa;
  const level=actual>d.variableCap?"red":actual>expected?"amber":"green";
  return{level,label:level==="green"?"Verde · no ritmo":level==="amber"?"Âmbar · acima do proporcional":"Vermelho · teto estourado",
   title:level==="green"?"Gasto variável dentro do ritmo.":level==="amber"?"Acima do proporcional do mês.":"Teto variável estourado.",
   body:`Saiu <strong>${money(actual)}</strong> de gasto variável da Casa. O proporcional até hoje é <strong>${money(expected)}</strong> de um teto de <strong>${money(d.variableCap)}</strong>, sem contar contas fixas.`,
   rows:assistantRows(d,[["Gasto variável",money(actual)],["Proporcional até hoje",money(expected)],["Teto variável",money(d.variableCap)],["Resta do teto",money(Math.max(0,d.variableCap-actual))]]),
   next:level==="green"?"Mantém o ritmo e confere o saldo.":"Segura gasto variável até o proporcional alcançar o que já saiu."};
 }
 if(kind==="reserva"){
  const falta=Math.max(0,d.reserveGoal-d.reserve),meses=d.t.billsTotal?(d.reserve/d.t.billsTotal):0;
  const level=d.reserve>=d.reserveGoal?"green":d.reserve>0?"amber":"red";
  return{level,label:level==="green"?"Verde · meta batida":level==="amber"?"Âmbar · quase lá":"Vermelho · sem reserva",
   title:level==="green"?"Reserva segura: meta de 3 meses batida.":level==="amber"?"Segura para emergência, mas ainda não bate 3 meses.":"Reserva zerada. Isso pede ação antes de teste novo.",
   body:`Você tem <strong>${money(d.reserve)}</strong>, cobrindo <strong>${meses.toFixed(1).replace(".",",")} meses</strong> das contas fixas de <strong>${money(d.t.billsTotal)}</strong>. Meta: <strong>${money(d.reserveGoal)}</strong>${falta?`; faltam <strong>${money(falta)}</strong>`:""}.`,
   rows:assistantRows(d,[["Tempo que a reserva cobre",meses.toFixed(1).replace(".",",")+" meses"],["Falta para a meta",money(falta)]]),
   next:falta?`Mantém o aporte até fechar ${money(falta)}. Reserva é emergência; teste se paga com a caixa.`:"Mantém a reserva intocada e direciona o excedente para caixa ou gasto planejado."};
 }
 if(kind==="caixa"){
  if(!d.testAvg)return{level:"amber",label:"Âmbar · falta dado",title:"Falta o valor médio de um teste.",
   body:"Sem esse valor em Ajustar plano, não dá para calcular a caixa de 5 testes sem inventar número.",
   rows:assistantRows(d),next:"Informe o valor médio de um teste em Revisão → Ajustar plano."};
  const falta=Math.max(0,d.caixaGoal-d.giro),cobre=Math.floor(d.giro/d.testAvg);
  const level=falta===0?"green":d.giro>0?"amber":"red";
  return{level,label:level==="green"?"Verde · caixa fechada":level==="amber"?"Âmbar · falta completar":"Vermelho · caixa zerada",
   title:falta?`Faltam ${money(falta)} para a caixa de 5 testes.`:"Caixa de 5 testes completa.",
   body:`A caixa tem <strong>${money(d.giro)}</strong> de <strong>${money(d.caixaGoal)}</strong>, cobrindo <strong>${Math.min(5,cobre)} de 5</strong> testes de <strong>${money(d.testAvg)}</strong>. É meta de giro para repor sem aperto, não condição para comprar o primeiro teste se couber no orçamento.`,
   rows:assistantRows(d,[["Valor médio de um teste",money(d.testAvg)],["Testes cobertos",`${Math.min(5,cobre)} de 5`],["Falta para fechar",money(falta)]]),
   next:falta?`Separa os próximos ${money(falta)} que entrarem para a caixa.`:"Mantém a reposição a cada compra para a caixa continuar cobrindo 5."};
 }
 if(kind==="saque"){
  const faltaCaixa=Math.max(0,d.caixaGoal-d.giro),faltaReserva=Math.max(0,d.reserveGoal-d.reserve);
  const complete=faltaCaixa===0&&faltaReserva===0;
  const answer={level:complete?"green":"amber",label:complete?"Verde · excedente livre":"Âmbar · dividir antes de gastar",
   title:complete?"Caixa e reserva completas. O excedente pode virar gasto.":"Saque não é salário: divide antes de gastar.",
   body:complete?"A ordem já foi cumprida: caixa de testes e reserva estão na meta. O que passar disso pode ser gasto sem tocar nas contas.":`Ainda faltam <strong>${money(faltaCaixa)}</strong> para a caixa e <strong>${money(faltaReserva)}</strong> para a reserva. Gastar tudo agora volta a depender do próximo saque.`,
   rows:assistantRows(d,[["Falta para a caixa",money(faltaCaixa)],["Falta para a reserva",money(faltaReserva)],["Ordem do saque","caixa → reserva → gasto"]]),
   next:complete?"Registra o saque recebido e usa só o excedente como gasto.":"Usa a pergunta “Como divido esse saque?” com o valor líquido recebido."};
  return staleGate(d,answer);
 }
 return missingAnswer(d);
}
const assistantQuestions=[
 ["teste","target","Cabe comprar esse teste?"],["semana","calendar-clock","Quanto posso gastar essa semana?"],
 ["contas","landmark","Contas até o próximo salário estão cobertas?"],["gasto","wallet","Cabe gastar esse valor nisso?"],
 ["dividir","scale","Como divido esse saque?"],["reserva","shield-check","Minha reserva tá segura?"],
 ["caixa","boxes","Quanto falta pra caixa de 5 testes?"],["ritmo","gauge","Estou no ritmo do mês?"],
 ["historico","history","Quanto os testes custaram e quanto voltou?"],["falta","list-checks","O que falta lançar?"],
 ["saque","hand-coins","Posso sacar e gastar?"]];
function askAssistant(kind,value){
 const q=assistantQuestions.find(x=>x[0]===kind);
 const labels={teste:`Cabe comprar esse teste de ${money(value)}?`,gasto:`Cabe gastar ${money(value)} nisso?`,dividir:`Como divido esse saque de ${money(value)}?`};
 assistantMessages.push({question:labels[kind]||q[2],answer:assistantAnswer(kind,value)});
 renderAssistente(true);
}
function renderAssistente(scrollLast=false){
 const d=assistantData();
 if(!assistantValues.teste)assistantValues.teste=formatMoneyInput(d.testAvg||0);
 const reservePct=d.reserveGoal?Math.min(100,d.reserve/d.reserveGoal*100):0;
 const caixaPct=d.caixaGoal?Math.min(100,d.giro/d.caixaGoal*100):0;
 $("#view-assistente").innerHTML=`
 <div class="assistant-layout">
  <section class="card assistant-numbers" aria-label="Teus números agora">
   <span class="pill amber">${icon("calculator")}Sem IA · cartão de decisão</span>
   <h2>Teus números agora</h2>
   <p class="muted small">${state.demo?"Demonstração ativa: estes são valores de exemplo.":"Só dinheiro já lançado/recebido. Renda prevista, saque pedido e assinante futuro ficam fora."}</p>
   <div class="row"><span>Sobra segura</span><strong class="amount">${money(d.t.safe)}</strong></div>
   <div class="row"><span>Contas em aberto</span><strong class="amount">${money(d.unpaidTotal)}</strong></div>
   <div class="row"><span>Reserva</span><strong class="amount">${money(d.reserve)}${d.reserveGoal?" de "+money(d.reserveGoal):""}</strong></div>
   <div class="progress" role="progressbar" aria-label="Reserva" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(reservePct)}"><i style="width:${reservePct}%"></i></div>
   <div class="row"><span>Caixa de testes · meta de giro</span><strong class="amount">${money(d.giro)}${d.caixaGoal?" de "+money(d.caixaGoal):""}</strong></div>
   <div class="progress" role="progressbar" aria-label="Caixa de testes" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(caixaPct)}"><i style="width:${caixaPct}%"></i></div>
   <p class="assistant-freshness ${d.freshness.stale?"stale":""}">${icon(d.freshness.stale?"triangle-alert":"badge-check")}<span>${esc(d.freshness.label)}</span></p>
   <button type="button" class="secondary assistant-confirm" id="confirmBalance">${icon("check")}Conferi meu saldo agora</button>
   <p class="muted small assistant-backup">${icon("database-backup")}<span>${esc(d.backup.label)}</span></p>
   <div id="assistantLossBox"></div>
   ${d.missing.length?`<p class="assistant-missing"><strong>Falta dado:</strong> ${esc(d.missing.join(" e "))}. Sem isso eu não invento resposta.</p>`:""}
  </section>
  <section class="assistant-decisions" aria-label="Perguntas de decisão">
   <div class="assistant-questions" role="group" aria-label="Perguntas prontas">
    ${assistantQuestions.map(([kind,ic,label])=>`<button type="button" class="chip" data-assistant-q="${kind}">${icon(ic)}${label}</button>`).join("")}
   </div>
   <div class="assistant-forms">
    <form class="card assistant-buy" data-assistant-form="teste" novalidate>
     <div class="field"><label for="assistantTestPrice">Valor do teste</label>
     <input id="assistantTestPrice" class="money-field" inputmode="decimal" autocomplete="off" value="${esc(assistantValues.teste)}"></div>
     <button class="primary" type="submit">${icon("scale")}Cabe no orçamento?</button>
    </form>
    <form class="card assistant-buy" data-assistant-form="gasto" novalidate>
     <div class="field"><label for="assistantSpendValue">Valor do gasto</label>
     <input id="assistantSpendValue" class="money-field" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(assistantValues.gasto)}"></div>
     <button class="primary" type="submit">${icon("wallet")}Cabe gastar?</button>
    </form>
    <form class="card assistant-buy" data-assistant-form="dividir" novalidate>
     <div class="field"><label for="assistantWithdrawValue">Saque líquido recebido</label>
     <input id="assistantWithdrawValue" class="money-field" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(assistantValues.saque)}"></div>
     <button class="primary" type="submit">${icon("scale")}Dividir saque</button>
    </form>
   </div>
   <div class="assistant-messages" aria-live="polite">
    ${assistantMessages.length?assistantMessages.map(m=>`
     <article class="assistant-answer ${m.answer.level}">
      <p class="assistant-question">${icon("circle-help")}${esc(m.question)}</p>
      <p class="assistant-light">${icon(m.answer.level==="green"?"circle-check":m.answer.level==="red"?"circle-x":"triangle-alert")}${esc(m.answer.label)}</p>
      <h3>${esc(m.answer.title)}</h3><p>${m.answer.body}</p>
      <div class="assistant-table">${m.answer.rows.map(([k,v])=>`<div class="row"><span>${k}</span><strong class="amount">${v}</strong></div>`).join("")}</div>
      <div class="assistant-next"><strong>Próxima ação</strong><span>${esc(m.answer.next)}</span></div>
     </article>`).join(""):`<section class="card empty"><div class="big">${icon("bot-message-square")}</div><h2>Decisão antes de gastar</h2><p class="muted">Toque numa pergunta pronta. A resposta é um cartão com farol, motivo, números usados e próxima ação — sem chat livre, sem IA externa e sem promessa de lucro.</p></section>`}
   </div>
  </section>
 </div>`;
 renderLossBox($("#assistantLossBox"),()=>renderAssistente(false));
 $("#confirmBalance").onclick=()=>{pushUndo();state.balanceCheckedAt=new Date().toISOString();save();renderAssistente(false);toast("Saldo marcado como conferido agora",true)};
 bindMoneyInputs($("#view-assistente"));
 const forms={teste:$("#assistantTestPrice"),gasto:$("#assistantSpendValue"),dividir:$("#assistantWithdrawValue")};
 const validators={};
 for(const[kind,input]of Object.entries(forms)){
  input.addEventListener("input",()=>assistantValues[kind]=input.value);
  const btn=input.closest("form").querySelector("button[type=submit]");
  validators[kind]=wireValidation([{input,check:()=>moneyCheck(input,{label:kind==="teste"?"Valor do teste":kind==="gasto"?"Valor do gasto":"Valor do saque"})}],btn);
  input.closest("form").onsubmit=e=>{e.preventDefault();if(!validators[kind](true))return;assistantValues[kind]=input.value;askAssistant(kind,parseMoney(input.value))};
 }
 document.querySelectorAll("[data-assistant-q]").forEach(b=>b.onclick=()=>{
  const q=b.dataset.assistantQ;
  if(forms[q]){if(!validators[q](true)){forms[q].focus();return}assistantValues[q]=forms[q].value;askAssistant(q,parseMoney(forms[q].value))}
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
  ["reserva","piggy-bank","Reserva","Sua estabilidade antes de qualquer risco",`${months.toFixed(1).replace(".",",")} meses de contas fixas`],
  ["giro","target","Giro de Testes","Caixa separada para desafios de mesa",`${state.settings.testAvg?Math.floor(state.boxes.giro/state.settings.testAvg):0} de 5 testes cobertos`],
  ["vakaaly","gem","Vakaaly","Domínio, e-mail e custos do projeto","Projeto não mistura com casa"]];
 $("#view-caixinhas").innerHTML=`<div class="grid three">${boxes.map(([id,ic,name,sub,detail])=>`
  <section class="card ${id==="vakaaly"?"vakaaly-card":id==="giro"?"mesas-card":""}" data-box-card="${id}"><span class="pill">${id==="vakaaly"?prumoIcon():id==="giro"?tradeLogoIcon():icon(ic)}${name}</span><h2 style="font-size:34px;margin:14px 0 4px">${money(state.boxes[id])}</h2>
  <p class="muted">${sub}</p><p><strong>${detail}</strong></p>
  <div class="actions"><button class="secondary" data-box-out="${id}" ${state.boxes[id]>0?"":'disabled title="Sem saldo para retirar"'}>${icon("circle-arrow-up")}Retirar</button><button class="primary" data-box-in="${id}">${icon("piggy-bank")}Guardar</button></div></section>`).join("")}</div>
  <section class="card" style="margin-top:14px"><h3>Divisão da sobra em cascata</h3>
  <p class="muted">Primeiro reserva, depois giro de testes dentro do teto, depois você, e a folga vira reserva no fechamento.</p>
  <button class="primary" id="splitBtn" type="button">${icon("scale")}Dividir um valor</button></section>`;
 document.querySelectorAll("[data-box-in]").forEach(b=>b.onclick=()=>boxForm(b.dataset.boxIn,1));
 document.querySelectorAll("[data-box-out]").forEach(b=>b.onclick=()=>boxForm(b.dataset.boxOut,-1));
 $("#splitBtn").onclick=splitForm;
}
function renderExtrato(){
 const es=[...monthEntries()].sort((a,b)=>b.date.localeCompare(a.date));
 const exportBtns=`<div class="actions"><button class="secondary" id="exportCsv">${icon("file-spreadsheet")}Exportar CSV</button><button class="secondary" id="exportJson">${icon("database-backup")}Backup JSON</button></div>`;
 if(!es.length){$("#view-extrato").innerHTML=`<section class="card empty"><div class="big">${icon("receipt-text")}</div><h2>Nada lançado neste mês</h2><p class="muted">Toque no botão de lançar e lance em poucos segundos.</p><button class="primary" onclick="document.querySelector('#fab').click()">Lançar agora</button></section>${exportBtns}`;}
 else{
  let html="",last="";
  for(const e of es){
   if(e.date!==last){last=e.date;html+=`<h3 class="day-title">${capFirst(new Date(e.date+"T12:00").toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"}))}</h3>`}
   html+=`<button type="button" class="entry-row" data-edit="${e.id}" aria-label="Editar ${esc(e.description||e.category)}">
    <span class="entry-main"><strong>${esc(e.description||e.category)}</strong><br><small class="muted">${esc(e.category)} · ${esc(areaLabel(e.area))} · tocar para editar</small></span>
    <span class="entry-side"><strong class="amount ${e.kind==="income"?"pos":e.kind==="save"?"":"neg"}">${e.kind==="income"?"+":e.kind==="save"?"":"−"} ${money(e.amount)}</strong><span class="entry-chevron" aria-hidden="true">${icon("chevron-right")}</span></span></button>`;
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
    <div class="actions"><button type="button" class="secondary" id="cancelEdit">${icon("x")}Cancelar</button><button class="primary" id="saveEdit">${icon("save")}Salvar alterações</button></div>
   </form>
   <div class="danger-zone"><button type="button" class="secondary danger-ghost" id="delEntry">${icon("trash-2")}Apagar lançamento</button></div>`);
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
  if(btn.dataset.armed!=="1"){btn.dataset.armed="1";btn.innerHTML=icon("trash-2")+"Confirmar apagar";btn.classList.add("danger");btn.classList.remove("secondary","danger-ghost");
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
  <section class="card"><h2>${icon("clipboard-check")}Revisão de 2 minutos</h2>
   <div class="check"><b>${icon("wallet")}</b><span><strong>Sobra segura</strong><br><span class="muted">${money(t.safe)} · ≈ ${money(t.perDay)}/dia</span></span></div>
   <div class="check"><b>${icon("landmark")}</b><span><strong>Contas</strong><br><span class="muted">${money(t.billsPaid)} pagas de ${money(t.billsTotal)}</span></span></div>
   <div class="check"><b>${icon("target")}</b><span><strong>Testes</strong><br><span class="muted">${money(t.testSpend)} de ${money(state.settings.testCap)} do teto</span></span></div>
   <div class="check"><b>${icon("piggy-bank")}</b><span><strong>Reserva</strong><br><span class="muted">${money(state.boxes.reserva)} guardados</span></span></div>
  </section>
  <section class="card"><h2>${icon("target")}Metas e plano</h2>
   <div class="row"><span>Assinantes Premium</span><strong>${state.settings.subscribers} de ${state.settings.subscriberGoal}</strong></div>
   <div class="row"><span>Receita bruta simples</span><strong>${money(gross)}/mês</strong></div>
   <div class="row"><span>Norte pessoal</span><strong>US$ 5.000/mês consistente</strong></div>
   <p class="muted">Emprego e renda estável vêm primeiro. Meta não é promessa: é direção para decidir sem pressão.</p>
   <button class="primary" id="settingsBtn" type="button">${icon("sliders-horizontal")}Ajustar plano</button>
  </section>
  <section class="card"><h2>${icon("database-backup")}Dados</h2><p class="muted">Tudo fica no localStorage deste navegador. Trocar de aparelho ou limpar o navegador apaga os dados se não houver backup.</p>
   <p class="muted small" id="lastBackup">${lastBackupLabel()}</p>
   <div class="actions"><button class="secondary" id="exportCsvBtn" type="button">${icon("file-spreadsheet")}Exportar CSV</button><button class="primary" id="exportJsonBtn" type="button">${icon("database-backup")}Backup JSON</button></div>
   <div class="actions"><button class="secondary" id="demoBtn" type="button">${icon("sparkles")}Ver demonstração</button><button class="secondary" id="importBtn" type="button">${icon("upload")}Importar backup</button></div>
   <div class="actions"><button class="secondary" id="resetBtn" type="button">${icon("trash-2")}Apagar tudo e começar do zero</button></div>
   <input type="file" id="importFile" accept="application/json" hidden>
  </section>
  <section class="card"><h2>${icon("info")}Como usar bem</h2><p class="muted">Lance a renda quando cair, marque contas pagas, guarde antes de gastar e só compre teste quando couber no orçamento. O HUD mostra uma decisão por vez; o detalhe abre no toque.</p></section>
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
 $("#privacyBtn").innerHTML=icon(state.hidden?"eye":"eye-off")+(state.hidden?"Mostrar valores":"Ocultar valores");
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
function openSheet(title,html,theme=""){const sheet=document.querySelector(".sheet");sheet.classList.remove("sheet-vakaaly","sheet-mesas");if(theme)sheet.classList.add("sheet-"+theme);$("#sheetTitle").innerHTML=theme?`<span class="sheet-title-icon">${theme==="vakaaly"?prumoIcon():tradeLogoIcon()}</span><span>${esc(title)}</span>`:esc(title);$("#sheetBody").innerHTML=html;$("#sheetBackdrop").hidden=false;bindMoneyInputs($("#sheetBody"))}
function closeSheet(){$("#sheetBackdrop").hidden=true;document.querySelector(".sheet").classList.remove("sheet-vakaaly","sheet-mesas")}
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
   <div class="actions"><button type="button" class="secondary" id="cancelForm">${icon("x")}Cancelar</button><button class="primary" id="saveEntry">${icon("save")}${editing?"Salvar alterações":"Salvar"}</button></div>
  </form>
  ${editing?'<div class="danger-zone"><button type="button" class="secondary danger-ghost" id="delEntry">${icon("trash-2")}Apagar lançamento</button></div>':""}`);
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
  <div class="actions"><button type="button" class="secondary" id="cancelBill">${icon("x")}Cancelar</button><button class="primary" id="saveBill">${icon("save")}${existing?"Salvar alterações":"Salvar conta"}</button></div></form>`);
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
  <div class="actions"><button type="button" class="secondary" id="cancelDelBill">${icon("x")}Cancelar</button><button type="button" class="danger" id="doDelBill">${icon("trash-2")}Excluir conta</button></div>`);
 $("#cancelDelBill").onclick=()=>lineDetail("casa");
 $("#doDelBill").onclick=()=>{pushUndo();state.bills=state.bills.filter(b=>b.id!==id);
  Object.keys(state.paid).forEach(k=>{if(k.endsWith(":"+id))delete state.paid[k]});
  save();render();lineDetail("casa");toast("Conta fixa excluída",true)};
}
function canTest(){
 openSheet("Cabe comprar um teste?",`
  <div class="field"><label for="testPrice">Valor do teste</label><input id="testPrice" class="money-field" inputmode="decimal" placeholder="0,00" value="${formatMoneyInput(state.settings.testAvg||0)}"></div>
  <div class="field"><label for="testName">Mesa / descrição</label><input id="testName" placeholder="Ex.: teste 5k CFD"></div>
  <div id="testChecks"></div>
  <div id="testVerdict"></div>
  <div id="testLossBox"></div>
  <div class="actions"><button type="button" class="secondary" id="waitTest">${icon("clock")}Esperar</button><button type="button" class="primary" id="buyTest">${icon("target")}Registrar compra</button></div>`);
 let armed=false;
 const priceInput=$("#testPrice");
 const evaluate=()=>{
  const chk=moneyCheck(priceInput,{label:"Valor do teste"}),price=chk.ok?chk.value:NaN;
  const decision=chk.ok?evaluateTestPurchase(price):null;
  const level=decision?decision.level:"amber";
  $("#testChecks").innerHTML=decision?decision.checks.map(c=>`<div class="check ${c.ok?"":"no"}"><b>${icon(c.ok?"check":c.severity==="info"?"info":"triangle-alert")}</b><span><strong>${esc(c.title)}</strong><br><span class="muted">${esc(c.sub)}</span></span></div>`).join("")
   :`<div class="check no"><b>${icon("triangle-alert")}</b><span><strong>Valor do teste</strong><br><span class="muted">Informe um valor maior que zero.</span></span></div>`;
  $("#testVerdict").innerHTML=`<div class="semaphore ${level}"><strong>${decision?esc(decision.label)+". "+esc(decision.title):"Informe o valor do teste."}</strong>
   <span class="muted">${decision?decision.body:"Valor precisa ser maior que zero."}</span>
   ${decision?`<br><span class="muted"><strong>Próxima ação:</strong> ${esc(decision.next)}</span>`:""}
   ${level==="red"&&armed&&chk.ok?`<br><strong>Confirmar mesmo assim?</strong> <span class="muted">Toque de novo em “Registrar mesmo assim” para gravar.</span>`:""}</div>`;
  $("#buyTest").innerHTML=icon("target")+(level==="red"&&chk.ok?(armed?"Registrar mesmo assim":"Registrar compra"):"Registrar compra");
  return{price,level,valid:chk.ok,decision};
 };
 const validate=wireValidation([{input:priceInput,check:()=>moneyCheck(priceInput,{label:"Valor do teste"})}],$("#buyTest"));
 priceInput.addEventListener("input",()=>{armed=false;evaluate()});
 evaluate();validate(false);
 renderLossBox($("#testLossBox"),()=>canTest());
 $("#waitTest").onclick=closeSheet;
 $("#buyTest").onclick=()=>{const{price,level,valid}=evaluate();if(!valid){validate(true);return}
  if(level==="red"&&!armed){armed=true;evaluate();return}
  pushUndo();state.demo=false;
  state.entries.push({id:uid(),kind:"expense",area:"mesas",category:"Compra de teste",description:$("#testName").value,date:todayISO(),amount:price});
  state.boxes.giro=Math.max(0,state.boxes.giro-price);save();closeSheet();render();toast("Teste registrado",true)};
}
function fundedForm(){
 openSheet("Saque de Funded",`
  <p class="muted">Saque não é salário. Ordem: primeiro caixa de testes, depois reserva, só o excedente vira gasto.</p>
  <div class="field"><label for="fundedAmount">Valor líquido recebido</label><input class="money-input money-field" id="fundedAmount" inputmode="decimal" placeholder="0,00"></div>
  <div class="field"><label for="fundedDesc">Descrição (opcional)</label><input id="fundedDesc" placeholder="Ex.: saque Lucid, conta 50k"></div>
  <div class="field"><label for="reservePct">Para caixa de testes: <span id="reservePctLabel">50%</span></label><input type="range" id="reservePct" min="0" max="100" value="50"></div>
  <p id="fundedPreview" class="muted"></p>
  <div class="actions"><button type="button" class="secondary" id="cancelFunded">${icon("x")}Cancelar</button><button type="button" class="primary" id="saveFunded">${icon("hand-coins")}Registrar saque</button></div>`);
 const amountI=$("#fundedAmount");
 const upd=()=>{const v=parseMoney(amountI.value),p=Number($("#reservePct").value);
  $("#reservePctLabel").textContent=p+"%";
  $("#fundedPreview").textContent=Number.isFinite(v)&&v>0?`Prévia: ${money(v*p/100)} para Caixa de Testes · ${money(v*(100-p)/100)} para Reserva`:"Digite o valor para ver a prévia em R$ da distribuição."};
 amountI.addEventListener("input",upd); $("#reservePct").oninput=upd; upd(); $("#cancelFunded").onclick=closeSheet;
 const validate=wireValidation([{input:amountI,check:()=>moneyCheck(amountI,{label:"Valor do saque"})}],$("#saveFunded"));
 $("#saveFunded").onclick=()=>{if(!validate(true))return;const v=parseMoney(amountI.value),p=Number($("#reservePct").value);pushUndo();state.demo=false;
  state.entries.push({id:uid(),kind:"income",area:"mesas",category:"Saque de Funded",description:$("#fundedDesc").value||"Saque de conta financiada",date:todayISO(),amount:v});
  state.entries.push({id:uid(),kind:"save",area:"mesas",category:"Distribuição de saque",description:"Caixa + reserva",date:todayISO(),amount:v,boxDeltas:{giro:v*p/100,reserva:v*(100-p)/100}});
  state.boxes.giro+=v*p/100; state.boxes.reserva+=v*(100-p)/100;
  save();closeSheet();render();toast("Saque distribuído",true)};
}
function boxForm(box,dir){
 const names={reserva:"Reserva",giro:"Giro de Testes",vakaaly:"Vakaaly"};
 const saldo=state.boxes[box]||0;
 openSheet((dir>0?"Guardar em ":"Retirar de ")+names[box],`
  <p class="muted">Saldo atual: <strong>${money(saldo)}</strong></p>
  <div class="field"><label for="boxAmount">Valor</label><input class="money-input money-field" id="boxAmount" inputmode="decimal" placeholder="0,00"></div>
  <div class="actions"><button type="button" class="secondary" id="cancelBox">${icon("x")}Cancelar</button><button type="button" class="primary" id="saveBox">${icon("check")}Confirmar</button></div>`);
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
  <div class="actions"><button type="button" class="secondary" id="cancelSplit">${icon("x")}Cancelar</button><button type="button" class="primary" id="saveSplit">${icon("scale")}Aplicar divisão</button></div>`);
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
  <div class="field"><label for="setSalaryDay">Dia do próximo salário (0 = não informar)</label><input id="setSalaryDay" name="salaryDay" type="number" min="0" max="31" step="1" value="${s.salaryDay||0}"></div>
  <div class="field"><label for="setVariableCap">Teto de gasto variável da Casa (0 = não definir)</label><input id="setVariableCap" class="money-field" name="variableCap" inputmode="decimal" value="${formatMoneyInput(s.variableCap||0)}"></div>
  <p class="muted small">Meta de assinantes e norte de renda são referência visual e ficam fora de qualquer cálculo de decisão do assistente.</p>
  <p class="muted" id="settingsPreview"></p>
  <div class="actions"><button type="button" class="secondary" id="cancelSettings">${icon("x")}Cancelar</button><button class="primary" id="saveSettings">${icon("save")}Salvar plano</button></div></form>`);
 $("#cancelSettings").onclick=closeSheet;
 const capI=$("#setTestCap"),avgI=$("#setTestAvg"),priceI=$("#setPremium"),subsI=$("#setSubs"),goalI=$("#setGoal"),salaryI=$("#setSalaryDay"),variableI=$("#setVariableCap");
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
  {input:goalI,check:intCheck(goalI,"Meta de assinantes",1)},
  {input:salaryI,check:()=>{const n=Number(salaryI.value);return Number.isInteger(n)&&n>=0&&n<=31?{ok:true}:{ok:false,msg:"Dia do salário precisa ser 0 ou de 1 a 31."}}},
  {input:variableI,check:()=>moneyCheck(variableI,{label:"Teto variável",allowZero:true})}
 ],$("#saveSettings"));
 $("#settingsForm").onsubmit=e=>{e.preventDefault();if(!validate(true))return;
  state.settings={...state.settings,testCap:parseMoney(capI.value),testAvg:parseMoney(avgI.value),premiumPrice:parseMoney(priceI.value),
   subscribers:Number(subsI.value),subscriberGoal:Number(goalI.value),salaryDay:Number(salaryI.value),variableCap:parseMoney(variableI.value)||0};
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
 file.text().then(txt=>{try{const data=JSON.parse(txt);pushUndo();state={...blank(),...data,demo:false};state.settings={...blank().settings,...(data.settings||{})};state.boxes={...blank().boxes,...(data.boxes||{})};state.entries=Array.isArray(data.entries)?data.entries:[];state.bills=Array.isArray(data.bills)?data.bills:[];state.testLosses=Array.isArray(data.testLosses)?data.testLosses:[];save();render();toast("Backup importado",true)}catch{toast("Arquivo inválido")}});
}
function confirmDemo(){
 const hasData=state.entries.length||state.bills.length||Object.values(state.boxes).some(v=>v>0);
 openSheet("Ver demonstração?",`
  <div class="confirm-box"><strong>Isso substitui seus dados atuais</strong>
  <span>pelos valores de exemplo da demonstração${hasData?", apagando lançamentos, contas fixas e caixinhas que estão neste navegador":""}. Exporte um backup JSON antes se quiser voltar.</span></div>
  <button type="button" class="secondary" id="backupBeforeDemo">${icon("database-backup")}Baixar backup JSON antes</button>
  <div class="actions"><button type="button" class="secondary" id="cancelDemo">${icon("x")}Cancelar</button><button type="button" class="danger" id="doDemo">${icon("sparkles")}Substituir pela demonstração</button></div>`);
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
 save();view="hoje";render();scrollTopNow();toast("Demonstração carregada",true);
}
$("#fab").onclick=()=>{
 openSheet("Lançar",`<div class="grid fab-menu">
  <button class="line-card fab-option" type="button" data-fab="income"><span class="line-icon income">${icon("circle-arrow-down")}</span><span class="fab-option-text"><h3>Renda</h3><p>Salário ou entrada</p></span><span class="entry-chevron" aria-hidden="true">${icon("chevron-right")}</span></button>
  <button class="line-card fab-option" type="button" data-fab="expense"><span class="line-icon expense">${icon("circle-arrow-up")}</span><span class="fab-option-text"><h3>Gasto</h3><p>Casa ou projeto</p></span><span class="entry-chevron" aria-hidden="true">${icon("chevron-right")}</span></button>
  <button class="line-card fab-option" type="button" data-fab="test"><span class="line-icon mesas">${icon("target")}</span><span class="fab-option-text"><h3>Comprar teste</h3><p>Com semáforo da regra</p></span><span class="entry-chevron" aria-hidden="true">${icon("chevron-right")}</span></button>
  <button class="line-card fab-option" type="button" data-fab="funded"><span class="line-icon income">${icon("hand-coins")}</span><span class="fab-option-text"><h3>Saque de Funded</h3><p>Caixa, reserva e excedente</p></span><span class="entry-chevron" aria-hidden="true">${icon("chevron-right")}</span></button>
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
  <button type="button" class="secondary" id="backupBeforeReset">${icon("database-backup")}Baixar backup JSON</button>
  <div class="field"><label>Para confirmar, digite ZERAR</label><input id="resetWord" autocomplete="off" placeholder="ZERAR"></div>
  <div class="actions"><button type="button" class="secondary" id="cancelReset">${icon("x")}Cancelar</button><button type="button" class="danger" id="doReset" disabled>${icon("trash-2")}Apagar tudo</button></div>`);
 $("#backupBeforeReset").onclick=exportJson;
 $("#cancelReset").onclick=closeSheet;
 $("#resetWord").oninput=e=>{$("#doReset").disabled=e.target.value.trim()!=="ZERAR"};
 $("#doReset").onclick=()=>{pushUndo();state=blank();save();closeSheet();render();scrollTopNow();toast("Começando do zero",true)};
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
    if(b.classList.contains("theme-btn"))b.innerHTML=icon(dark?"sun":"moon");
    else b.innerHTML=icon(dark?"sun":"moon")+(dark?"Tema claro":"Tema escuro");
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
