'use strict';
/* ========== Pomocné ========== */
const DAY=864e5, NOW=Date.now();
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Math.round(n).toLocaleString('cs-CZ')+' Kč';
const fdate=t=>new Date(t).toLocaleDateString('cs-CZ',{day:'numeric',month:'numeric',year:'numeric'});
const fshort=t=>new Date(t).toLocaleDateString('cs-CZ',{day:'numeric',month:'numeric'});
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rngOf(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ICO={
 home:'M3 11l9-8 9 8M5 10v10h14V10',
 price:'M3 17l6-6 4 4 8-8M15 7h6v6',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
 chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',
 set:'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
 plus:'M12 5v14M5 12h14',
 bag:'M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0'
};
const ico=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICO[n]}"/></svg>`;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2400)}
async function copy(txt){
  try{await navigator.clipboard.writeText(txt);toast('Zkopírováno: '+txt);return}catch(e){}
  try{const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();toast(ok?'Zkopírováno: '+txt:'Kopírování se nezdařilo');}catch(e){toast('Kopírování se nezdařilo')}
}
function saveFile(name,content,mime){
  try{const b=content instanceof Blob?content:new Blob([content],{type:mime||'text/plain'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Stahuji: '+name);}catch(e){toast('Stažení není v tomto prostředí dostupné')}
}

/* ========== Konstanty ========== */
const STEPS=['Vytvořeno','Odesláno','K vyzvednutí','Doručeno'];
const CARRIERS=['Zásilkovna','PPL','Balíkovna','DHL','AlzaBox'];
const CATS=['Elektronika','Domácnost','Móda','Kosmetika','Hobby','Ostatní'];
const CATEMO={Elektronika:'🎧',Domácnost:'🏠',Móda:'👟',Kosmetika:'🧴',Hobby:'🎮',Ostatní:'📦'};
const THEMES={auto:['Podle systému','#030a07'],obsidian:['Obsidian Black','#050506'],navy:['Midnight Navy','#070b1a'],emerald:['Emerald Dark','#030a07'],light:['Clean Light','#f3f3f6']};
const ACCENTS={violet:['Fialová','#8b5cf6'],blue:['Modrá','#3b82f6'],emerald:['Smaragdová','#10b981'],amber:['Jantarová','#f59e0b'],pink:['Růžová','#ec4899']};
const SHOPS=['Alza','Mall.cz','Datart','CZC.cz','Okay'];
const TRACK={'DPD':'https://www.dpd.com/cz/cs/sledovani-zasilek/?parcelNumber=','GLS':'https://gls-group.com/CZ/cs/sledovani-zasilek?match=','UPS':'https://www.ups.com/track?tracknum=','Česká pošta':'https://www.postaonline.cz/trackandtrace/-/zasilka/cislo?parcelNumbers=','Zásilkovna':'https://tracking.packeta.com/cs/?id=','PPL':'https://www.ppl.cz/vyhledat-zasilku?shipmentId=','Balíkovna':'https://www.postaonline.cz/trackandtrace/-/zasilka/cislo?parcelNumbers=','DHL':'https://www.dhl.com/cz-cs/home/tracking.html?tracking-id=','AlzaBox':'https://www.alza.cz/alzabox'};
const mapUrl=q=>'https://mapy.cz/zakladni?q='+encodeURIComponent(q);
function shopSearch(shop,q){const e=encodeURIComponent(q);return({'Alza':'https://www.alza.cz/search.htm?exps='+e,'Mall.cz':'https://www.mall.cz/hledani/'+e,'Datart':'https://www.datart.cz/vyhledavani.html?q='+e,'CZC.cz':'https://www.czc.cz/'+e+'/hledat','Okay':'https://www.okay.cz/vyhledavani/?q='+e})[shop]||'https://www.google.com/search?q='+e+'+'+encodeURIComponent(shop)}
function tile(emoji,hue){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},55%,38%)"/><stop offset="1" stop-color="hsl(${(hue+40)%360},60%,22%)"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><text x="48" y="64" font-size="46" text-anchor="middle">${emoji}</text></svg>`;
  return 'data:image/svg+xml;utf8,'+encodeURIComponent(svg);
}
const hueOf=s=>hash(s)%360;
function imgTag(o,cls){
  const emo=CATEMO[o.category]||'📦',hue=hueOf(o.name||o.shop||'x'),fb=tile(emo,hue);
  const src=o.img||fb;
  return `<img class="${cls||'thumb'}" alt="" loading="lazy" referrerpolicy="no-referrer" src="${esc(src)}" data-fb="${esc(fb)}" onerror="imgFail(this)">`;
}
function imgFail(el){el.onerror=null;el.src=el.dataset.fb}
window.imgFail=imgFail;
/* --- Fotky z internetu (serverová funkce /api/image na Vercelu) --- */
const canImg=u=>new Promise(r=>{const i=new Image();i.referrerPolicy='no-referrer';i.onload=()=>r(i.naturalWidth>60);i.onerror=()=>r(false);i.src=u;setTimeout(()=>r(false),7000)});
const imgQuery=n=>String(n||'').replace(/\(.*?\)/g,' ').replace(/\s+/g,' ').trim();
async function findImg(name){
  const q=imgQuery(name);if(q.length<4||!/^https?:/.test(location.protocol))return '';
  try{const r=await fetch('/api/image?q='+encodeURIComponent(q));if(!r.ok)return '';const j=await r.json();
    for(const u of (j.urls||[]))if(await canImg(u))return u}catch(e){}
  return '';
}
let imgBusy=false;
async function autoImages(){
  if(imgBusy)return;imgBusy=true;let ch=false;
  try{
    const todo=[...S.orders.filter(o=>!o.img&&!/cena doplnit|^\S+ – objednávka \d+$/.test(o.name||'')).map(o=>({o,k:'order'})),...S.watches.filter(w=>!w.img).map(w=>({o:w,k:'watch'}))]
      .filter(x=>!x.o.imgTry||Date.now()-x.o.imgTry>7*DAY);
    for(const x of todo.slice(0,12)){x.o.imgTry=Date.now();const u=await findImg(x.o.name);if(u){x.o.img=u;ch=true}}
    if(todo.length)ch=true;
  }finally{imgBusy=false}
  if(ch){save();render()}
}

/* ========== Stav + seed ========== */
const KEY='myshop.v1';
const DEFAULT_DB='https://myshop-jan-default-rtdb.europe-west1.firebasedatabase.app';
let mem=null;
function seed(){
  return {v:2,settings:{theme:'emerald',accent:'emerald',fb:{url:DEFAULT_DB,path:'',auto:true}},orders:[],watches:[],wishlist:[],demo:false,updated:0};
}
let S=load();
function load(){
  try{const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);if(o&&o.orders&&o.watches)return fix(o)}}catch(e){}
  return seed();
}
function fix(o){if((o.v||1)<2){o.settings=Object.assign({},o.settings||{},{theme:'emerald',accent:'emerald'});o.v=2}o.settings=Object.assign({theme:'obsidian',accent:'violet'},o.settings||{});o.settings.fb=Object.assign({url:DEFAULT_DB,path:'',auto:true},o.settings.fb||{});if(!o.settings.fb.url)o.settings.fb.url=DEFAULT_DB;if(o.settings.fb.path==='myshop')o.settings.fb.path='';o.wishlist=o.wishlist||[];if(o.demo===undefined)o.demo=false;return o}
function save(skipSync,keepTs){
  if(!keepTs)S.updated=Date.now();
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){mem=S}
  if(!skipSync&&!S.demo&&S.settings.fb.auto&&S.settings.fb.url){clearTimeout(save.t);save.t=setTimeout(()=>fbPush(true),1200)}
}

/* ========== Doménová logika ========== */
const warEnd=o=>{const d=new Date(o.dt);d.setMonth(d.getMonth()+24);return d.getTime()};
const retEnd=o=>o.dt+14*DAY;
const left=end=>Math.ceil((end-Date.now())/DAY);
const carried=w=>{const cur=w.shops.map(()=>0);return w.hist.map(h=>({t:h.t,p:w.shops.map((_,k)=>{if(h.p[k]>0)cur[k]=h.p[k];else if(h.p[k]<0)cur[k]=0;return cur[k]})}))};
const minPos=p=>{const v=p.filter(x=>x>0);return v.length?Math.min(...v):0};
function bestOf(w){
  const c=carried(w);if(!c.length)return null;const l=c[c.length-1].p;let bi=-1;
  l.forEach((p,i)=>{if(p>0&&(bi<0||p<l[bi]))bi=i});
  return bi<0?null:{price:l[bi],shop:w.shops[bi].name,idx:bi};
}
function dropInfo(w){
  const c=carried(w).map(x=>({t:x.t,v:minPos(x.p)})).filter(x=>x.v>0),no={abs:0,pct:0,ref:0,alert:false};
  if(c.length<2)return no;
  const cur=c[c.length-1].v,prev=c.slice(0,-1).filter(x=>x.t>=Date.now()-31*DAY).map(x=>x.v);
  if(!prev.length)return no;
  const rule=w.rule||'auto',avg=prev.reduce((a,x)=>a+x,0)/prev.length;
  const ref=rule==='avg'?avg:Math.max(...prev),abs=Math.max(0,ref-cur),pct=ref?abs/ref*100:0;
  const al=rule==='any'?abs>=1:rule==='avg'?pct>=5:/^p\d+$/.test(rule)?pct>=+rule.slice(1):(pct>=10||(abs>=1200&&pct>=6));
  return{abs,pct,ref,alert:al};
}
function orderMatches(o,f){
  switch(f){
    case 'pin':return o.status===2||(o.pin&&o.status<3);
    case 'way':return o.status===1;
    case 'unsent':return o.status===0;
    case 'ret':return o.status===3&&left(retEnd(o))>0;
    case 'war':return o.status===3&&left(warEnd(o))>0;
    case 'done':return o.status===3;
    default:return true;
  }
}
const FILTERS=[['all','Vše'],['pin','Čeká na vyzvednutí / PIN'],['way','Na cestě'],['unsent','Neodeslané'],['done','Vyzvednuto']];
const ui={wp:90,filter:'all',q:'',period:'365',tab:'text',pendingDoc:null,shop:'all',wf:'all',gran:'month',aShop:'all',aCat:'all',aSt:'all'};
function setStatus(o,s){o.status=Math.max(0,Math.min(3,s));if(o.status===3){if(!o.dt)o.dt=Date.now()}else o.dt=null}
function dupOf(ord,ignoreId){
  const no=(ord.orderNo||'').trim().toLowerCase(),tr=(ord.tracking||'').trim().toLowerCase();
  return S.orders.find(o=>o.id!==ignoreId&&((no&&(o.orderNo||'').toLowerCase()===no)||(tr&&(o.tracking||'').toLowerCase()===tr)));
}

/* ========== Render ========== */
const ROUTES=[['prehled','Přehled'],['zasilky','Zásilky'],['seznam','Seznam'],['ceny','Hlídač cen'],['zaruky','Záruky'],['analytika','Analytika']];
function route(){const h=(location.hash||'').slice(1);return(ROUTES.some(r=>r[0]===h)||h==='nastaveni')?h:'prehled'}
function applyTheme(){
  document.documentElement.dataset.theme=S.settings.theme==='auto'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'emerald'):S.settings.theme;document.documentElement.dataset.accent=S.settings.accent;
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=THEMES[S.settings.theme][1];
}
function renderNav(){
  const r=route(),al=S.watches.filter(w=>dropInfo(w).alert).length;
  $('#hdr').innerHTML=`<div class="brand"><span class="logo">${ico('bag')}</span><div><div class="row" style="gap:8px"><b>MyShop</b><span class="clk">${new Date().toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'})}</span></div></div></div>
   <nav class="tabs" aria-label="Hlavní navigace">${ROUTES.map(x=>`<a href="#${x[0]}" class="${r===x[0]?'on':''}" ${r===x[0]?'aria-current="page"':''}>${x[1]}${x[0]==='ceny'&&al?`<span class="nb">${al}</span>`:''}</a>`).join('')}</nav>
   <div class="hact"><button class="btn pri" data-act="openImport" title="Nová objednávka (N)">${ico('plus')}<span class="lbl">Nová objednávka</span></button><button class="btn ic ${r==='nastaveni'?'on':''}" data-act="nav" data-v="nastaveni" aria-label="Synchronizace a instalace" title="Synchronizace a instalace">☁<i class="dot" id="netdot"></i></button><button class="btn ic" data-act="cycle-theme" aria-label="Změnit vzhled" title="Změnit vzhled">🎨</button></div>`;
}
function render(){
  applyTheme();renderNav();
  const r=route(),fn={prehled:vDash,zasilky:vShip,zaruky:vWar,ceny:vPrices,seznam:vList,analytika:vStats,nastaveni:vSettings}[r];
  $('#main').innerHTML=fn();
}
function head(t,sub,extra){return `<div class="top"><div><h1>${t}</h1><div class="sub">${sub||''}</div></div><div class="row">${extra||''}</div></div>`}

/* --- Dashboard --- */
function orderCard(o){
  const done=o.status===3,nxt=STEPS[o.status+1];
  const track=o.tracking?`<span>${esc(o.carrier||'Doprava')} · <a href="${esc((TRACK[o.carrier]||'https://www.google.com/search?q=')+encodeURIComponent(o.tracking))}" target="_blank" rel="noopener">${esc(o.tracking)}</a></span>`:`<span>${o.status===0?'Zatím neodesláno':esc(o.carrier||'')}</span>`;
  const badge=['<span class="badge">Neodesláno</span>','<span class="badge ac">Na cestě</span>','<span class="badge warn">Čeká na vyzvednutí</span>','<span class="badge ok">Doručeno</span>'][o.status];
  let dl='';
  if(done){
    const rl=left(retEnd(o)),wl=left(warEnd(o));
    dl=`<div class="row">${rl>0?`<span class="badge ${rl<=3?'warn':'ac'}">↩ Vrácení do ${fdate(retEnd(o))} · ${rl} ${rl===1?'den':rl<5?'dny':'dní'}</span>`:'<span class="badge">↩ Lhůta pro vrácení vypršela</span>'}${wl>0?`<span class="badge ok">🛡 Záruka do ${fdate(warEnd(o))} · ${wl} dní</span>`:'<span class="badge bad">Záruka skončila</span>'}</div>`;
  }
  const pin=(o.pin&&!done)?`<div class="pin"><div><div class="lbl">PIN k vyzvednutí${o.carrier==='AlzaBox'?' · AlzaBox':o.carrier==='Zásilkovna'?' · Z-BOX':''}</div><div class="code">${esc(o.pin)}</div></div><div class="spacer"></div><button class="btn sm pri" data-act="copy" data-v="${esc(o.pin)}">Kopírovat</button>${o.mapQ?`<a class="btn sm" target="_blank" rel="noopener" href="${esc(mapUrl(o.mapQ))}">📍 Mapa</a>`:''}</div>`:'';
  return `<article class="card order">
   <div class="oh">${imgTag(o)}<div class="t"><div class="row"><div class="n">${esc(o.name)}</div></div>
    <div class="meta"><span>${esc(o.shop)}</span>${track}<span>${fshort(o.date)}</span></div>
    <div class="row" style="margin-top:7px">${badge}<span class="price">${money(o.price)}</span></div></div></div>
   <div class="prog">${STEPS.map((s,i)=>`<div class="${i<=o.status?'d':''}"><i></i>${s}</div>`).join('')}</div>
   ${pin}${dl}
   <div class="row">
    ${o.status>0?`<button class="btn sm" data-act="back" data-id="${o.id}" title="Zpět">◂</button>`:''}
    ${!done?`<button class="btn sm pri" data-act="adv" data-id="${o.id}">${nxt} ▸</button>`:''}
    <div class="spacer"></div>
    <button class="btn sm" data-act="inv" data-id="${o.id}">⬇ Faktura PDF</button>
    <button class="btn sm" data-act="detail" data-id="${o.id}">Detail</button>
   </div></article>`;
}
const STB=['<span class="badge">Neodesláno</span>','<span class="badge ac">Na cestě</span>','<span class="badge warn">Čeká na vyzvednutí</span>','<span class="badge ok">Vyzvednuto</span>'];
function rowOrder(o){
  return `<div class="rw2">${imgTag(o)}<div class="t"><div class="row" style="gap:6px"><b class="sh">${esc(o.shop)}</b>${o.orderNo?`<span class="sub">#${esc(o.orderNo)}</span>`:''}${STB[o.status]}</div><div class="nm">${esc(o.name)}</div><div class="sub">${esc([o.carrier,o.mapQ,o.price?money(o.price):''].filter(Boolean).join(' • '))}</div></div>
   <div class="row" style="flex:none">${o.status>=1&&o.status<3?`<button class="btn sm pri" data-act="done" data-id="${o.id}">Vyzvednuto</button>`:''}<button class="btn sm" data-act="detail" data-id="${o.id}">Detail</button></div></div>`;
}
function vDash(){
  const wait=S.orders.filter(o=>o.status===2).length,war=S.orders.filter(o=>o.status===3&&left(warEnd(o))>0).length,tot=S.orders.reduce((a,o)=>a+o.price,0);
  const act=S.orders.filter(o=>o.status<3).sort((a,b)=>b.status-a.status||b.date-a.date);
  const best=S.watches.map(w=>({w,st:wStats(w)})).filter(x=>x.st.best);
  const banner=S.demo?`<div class="card sec" style="border-color:var(--ac)"><b>Zobrazuješ ukázková data.</b> <button class="btn sm pri" data-act="clear-demo">Začít s prázdnými daty</button></div>`:'';
  return banner+`<div class="grid kpis">
    <div class="card kpi"><div class="l">Čeká na vyzvednutí</div><div class="v">${wait}</div></div>
    <div class="card kpi"><div class="l">Vyzvednuto / v záruce</div><div class="v">${war}</div></div>
    <div class="card kpi"><div class="l">Sledováno v hlídači</div><div class="v" style="color:#38bdf8">${S.watches.length}</div></div>
    <div class="card kpi"><div class="l">Celkové výdaje</div><div class="v">${money(tot)}</div></div></div>
   <form class="searchbar" data-form="goSearch"><input id="q" type="search" placeholder="Hledat podle názvu zboží, obchodu, PINu nebo čísla objednávky…" value="${esc(ui.q)}"><button class="btn" type="submit">Vyhledat v zásilkách</button></form>
   <div class="cols"><div><div class="sech"><h2>Aktivní zásilky a čekající na vyzvednutí</h2><a href="#zasilky">Všechny zásilky →</a></div>
    ${act.length?act.slice(0,6).map(rowOrder).join(''):'<div class="card empty">Žádné aktivní zásilky.</div>'}</div>
   <div><div class="sech"><h2>Nejlepší ceny v hlídači</h2><a href="#ceny">Otevřít hlídač →</a></div>
    ${best.length?best.slice(0,5).map(({w,st})=>`<div class="card bp" data-act="watch" data-id="${w.id}"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>${esc(w.name)}</b><b class="gr">${money(st.best.p)}</b></div><div class="sub">${esc(st.best.s.name)}${st.sec?` • o ${money(st.sec.p-st.best.p)} levnější než další`:''}</div></div>`).join(''):'<div class="card empty">Zatím nic nehlídáš – přidej produkt v Hlídači cen.</div>'}</div></div>`;
}
function vShip(){
  const q=ui.q.trim().toLowerCase(),shops=[...new Set(S.orders.map(o=>o.shop).filter(Boolean))].sort();
  let list=S.orders.filter(o=>orderMatches(o,ui.filter)&&(ui.shop==='all'||o.shop===ui.shop));
  if(q)list=list.filter(o=>(o.name+o.shop+o.tracking+o.orderNo+o.pin).toLowerCase().includes(q));
  list.sort((a,b)=>(a.status===3)-(b.status===3)||b.date-a.date);
  return `<div class="top"><div><h1>Přehled zásilek a objednávek</h1><div class="sub">Sledujte stavy, PIN kódy do boxů, faktury a označte vyzvednuté zásilky.</div></div><button class="btn pri" data-act="openImport">${ico('plus')}Přidat objednávku</button></div>
   <div class="chips">${FILTERS.map(f=>`<button class="chip ${ui.filter===f[0]?'on':''}" data-act="filter" data-v="${f[0]}">${f[1]}</button>`).join('')}<div class="spacer"></div>
   <select id="s-shop" class="sel"><option value="all">Všechny obchody</option>${shops.map(x=>`<option ${ui.shop===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
   <div class="field"><input id="q" type="search" placeholder="Filtrovat podle názvu, obchodu, PINu nebo čísla objednávky…" value="${esc(ui.q)}"></div>`+
  (list.length?`<div class="grid orders">${list.map(orderCard).join('')}</div>`:S.orders.length?`<div class="card empty">Žádné zásilky neodpovídají zvolenému filtru.</div>`:`<div class="card empty"><div style="font-size:34px">📦</div><b style="color:var(--tx)">Zatím žádné zásilky</b><div class="sub" style="margin:6px 0 12px">Vlož potvrzovací e-mail nebo SMS od dopravce a údaje se vytáhnou automaticky.</div><button class="btn pri" data-act="openImport">Přidat objednávku</button></div>`);
}
const WFIL=[['all','Vše'],['ret','14 dnů na vrácení'],['war','Aktivní záruka'],['wait','Čeká na vyzvednutí']];
function icsFor(o){
  const d=t=>{const x=new Date(t);return x.getFullYear()+String(x.getMonth()+1).padStart(2,'0')+String(x.getDate()).padStart(2,'0')},esc2=t=>String(t).replace(/[\\,;]/g,'\\$&').replace(/\n/g,'\\n');
  const ev=(k,t,title,desc)=>`BEGIN:VEVENT\r\nUID:${o.id}-${k}@myshop\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').slice(0,15)}Z\r\nDTSTART;VALUE=DATE:${d(t)}\r\nDTEND;VALUE=DATE:${d(t+DAY)}\r\nSUMMARY:${esc2(title)}\r\nDESCRIPTION:${esc2(desc)}\r\nBEGIN:VALARM\r\nTRIGGER:-P2D\r\nACTION:DISPLAY\r\nDESCRIPTION:${esc2(title)}\r\nEND:VALARM\r\nEND:VEVENT\r\n`;
  if(!o.dt){toast('Připomínka půjde vytvořit po vyzvednutí zásilky');return}
  const s='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//MyShop//CS\r\nCALSCALE:GREGORIAN\r\n'+ev('ret',retEnd(o),'Konec lhůty pro vrácení: '+o.name,o.shop+' #'+(o.orderNo||''))+ev('war',warEnd(o),'Konec záruky: '+o.name,o.shop+' #'+(o.orderNo||''))+'END:VCALENDAR\r\n';
  saveFile('pripominka-'+(o.orderNo||o.id)+'.ics',s,'text/calendar');
}
function vWar(){
  const f=ui.wf;
  let list=S.orders.filter(o=>f==='all'?true:f==='ret'?o.status===3&&left(retEnd(o))>0:f==='war'?o.status===3&&left(warEnd(o))>0:o.status<3);
  list.sort((a,b)=>(b.dt||0)-(a.dt||0)||b.date-a.date);
  const rows=list.map(o=>{
    const dn=o.status===3,rl=dn?left(retEnd(o)):0,wl=dn?left(warEnd(o)):0;
    return `<div class="card war"><div><div class="sub"><b class="sh">${esc(o.shop)}</b> • ${dn?`Vyzvednuto (${new Date(o.dt).toISOString().slice(0,10)})`:`<span style="color:var(--warn)">${o.status===2?'Čeká na vyzvednutí':o.status===1?'Na cestě':'Ještě není na cestě'}</span>`}</div><div class="nm">${esc(o.name)}</div>
     <div class="sub">${dn?`Vrácení bez udání důvodu: ${rl>0?`<b class="gr">zbývá ${rl} ${rl===1?'den':rl<5?'dny':'dní'}</b>`:'lhůta vypršela'} • Záruka: ${wl>0?`<b>${Math.max(1,Math.round(wl/30))} měs.</b>`:'skončila'}`:'Odpočet běží po vyzvednutí zásilky'}</div></div>
     <div style="display:grid;gap:6px"><button class="btn sm" data-act="ics" data-id="${o.id}">Připomínka (.ics)</button>${dn?`<button class="btn sm" data-act="claim" data-id="${o.id}">Reklamace / vrácení</button>`:''}</div></div>`}).join('');
  return `<div class="top"><div><h1>Záruky &amp; 14denní lhůta pro vrácení</h1><div class="sub">Automaticky sledované položky z vašich objednávek včetně exportu připomínek do kalendáře (.ics).</div></div></div>
   <div class="chips">${WFIL.map(x=>`<button class="chip ${f===x[0]?'on':''}" data-act="wf" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`+(rows||'<div class="card empty">Žádné položky v tomto filtru.</div>');
}

/* --- Hlídač cen --- */
function sparkSvg(w){
  const b=carried(w).map(x=>minPos(x.p)).filter(v=>v>0);if(b.length<2)return '';
  const mn=Math.min(...b),mx=Math.max(...b),rg=(mx-mn)||1;
  const pts=b.map((v,i)=>`${(i/(b.length-1)*200).toFixed(1)},${(44-(v-mn)/rg*40).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 200 48" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="var(--ac)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
const metaOf=(w,s)=>(w.meta&&w.meta[s.name])||null;
const fastOk=m=>m&&m.stock==='IN_STOCK'&&(m.days==null||m.days<=3);
const curOffers=w=>{const c=carried(w),l=c.length?c[c.length-1].p:[];return w.shops.map((s,i)=>({s,i,p:l[i]||0,m:metaOf(w,s)})).filter(x=>x.p>0).filter(x=>!(w.fFree&&x.m&&x.m.ship!==0)&&!(w.fFast&&x.m&&!fastOk(x.m))).sort((a,b)=>a.p-b.p)};
const chips=m=>m?`${m.eur?`<span class="badge">€ ${String(m.eur).replace('.',',')}</span>`:''}${m.ship===0?'<span class="badge ok">doprava zdarma</span>':m.ship!=null?`<span class="badge">doprava ${m.ship} Kč</span>`:''}${m.stock==='IN_STOCK'?`<span class="badge ok">skladem${m.days?' · '+m.days+' d':''}</span>`:m.days>0?`<span class="badge warn">dodání ${m.days>=31?'30+':m.days} d</span>`:''}`:'';
const recs=w=>{const r=[];w.hist.forEach((h,hi)=>w.shops.forEach((s,k)=>{if(h.p[k]>0)r.push({hi,k,t:h.t,shop:s.name,p:h.p[k]})}));return r.sort((a,b)=>b.t-a.t||a.k-b.k)};
function wStats(w){
  const of=curOffers(w),r=recs(w),best=of[0]||null,sec=of[1]||null,all=r.map(x=>x.p);
  const avg=all.length?all.reduce((a,x)=>a+x,0)/all.length:0,max=all.length?Math.max(...all):0,min=all.length?Math.min(...all):0;
  return{of,r,best,sec,avg,max,min,spread:of.length>1?of[of.length-1].p-of[0].p:0,orig:(()=>{const m=Math.max(0,...carried(w).map(x=>minPos(x.p)));return best&&m>best.p*1.02?m:0})()};
}
const sgn=n=>(n>0?'+':n<0?'−':'')+money(Math.abs(n));
const updTxt=r=>{if(!r.length)return '—';return new Date(r[0].t).toDateString()===new Date().toDateString()?'dnes':fdate(r[0].t)};
function vPrices(){
  const sts=S.watches.map(w=>({w,st:wStats(w)})),nOff=sts.reduce((a,x)=>a+x.st.of.length,0),sumBest=sts.reduce((a,x)=>a+(x.st.best?x.st.best.p:0),0),sumSpread=sts.reduce((a,x)=>a+x.st.spread,0);
  const cards=sts.map(({w,st})=>{const b=st.best,d=dropInfo(w);
    return `<article class="card watch">${d.alert?'<div class="bang">!</div>':''}
     <div class="wtop">${imgTag({name:w.name,category:w.category,img:w.img})}<div class="t"><div class="sub gr">${b?esc(b.s.name)+' • Aktualizováno '+updTxt(st.r):'Zatím bez zapsané ceny'}</div><div class="nm">${esc(w.name)}</div></div>
      <div class="pr">${b?`<b>${money(b.p)}</b>${st.orig?`<div class="sub"><s>${money(st.orig)}</s> <span class="gr">(−${Math.round((1-b.p/st.orig)*100)} %)</span></div>`:''}<div class="sub">${money(b.p/1.21)} bez DPH</div>`:'—'}</div></div>
     <div class="stats3"><div><span>Oproti 2. ceně</span><b class="gr">${st.sec?sgn(st.sec.p-b.p):'—'}</b></div><div><span>Pod průměrem</span><b class="gr">${b&&st.avg?sgn(b.p-st.avg):'—'}</b></div><div><span>Nejlevnější nabídka</span><b>${b?money(b.p):'—'}</b></div></div>
     <div class="chartbox">${chartSvg(w)}</div>
     <div class="offs">${st.of.slice(0,4).map((x,i)=>`<div><span>${esc(x.s.name)}${i===0?' <em class="gr">(nejlevnější)</em>':''}${x.m&&x.m.ship===0?' <em class="gr">· doprava zdarma</em>':''}</span><span>${money(x.p)}${i>0?` <em class="mu">(${sgn(x.p-b.p)})</em>`:''}</span></div>`).join('')}</div>
     <div class="row" style="margin-top:12px"><button class="btn sm pri" data-act="watch" data-id="${w.id}">Detail, graf a obchody</button><div class="spacer"></div><button class="btn sm" data-act="w-edit" data-id="${w.id}">Upravit cenu</button></div></article>`}).join('');
  return `<div class="top"><div><h1>Hlídač cen</h1><div class="sub">Napiš název produktu – ceny ve všech obchodech najdu sám a ohlídám pokles. Historie se ukládá.</div></div></div>
   <div class="grid kpis" style="grid-template-columns:repeat(3,1fr)"><div class="card kpi"><div class="l">Sledovaných produktů</div><div class="v" style="color:#38bdf8">${S.watches.length}</div><div class="s">${nOff} porovnávaných nabídek</div></div>
    <div class="card kpi"><div class="l">Při nákupu nejlevnější varianty</div><div class="v gr">${money(sumBest)}</div></div><div class="card kpi"><div class="l">Součet rozdílů min. a max. cen</div><div class="v">${money(sumSpread)}</div></div></div>
   <form class="card sec" data-form="addWatch"><div class="row" style="flex-wrap:nowrap"><input name="q" required placeholder="Název produktu (např. JBL Tour One M2) nebo odkaz na konkrétní nabídku"><button class="btn pri" type="submit">Hlídat</button></div><div class="row sub" style="justify-content:space-between;margin-top:8px"><span>Stačí název – obchody a ceny najdu sám. Odkaz na e-shop = hlídá jen tuto nabídku.</span><span>${S.watches.length?`<button class="btn sm" type="button" data-act="w-refresh-all">↻ Obnovit ceny</button>`:''}</span></div></form>`+
  (S.watches.length?`<div class="grid watches">${cards}</div>`:`<div class="card empty">Zatím nic nehlídáš. Zadej název nebo odkaz na produkt.</div>`);
}
function chartSvg(w){
  const per=ui.wp==null?90:ui.wp,c=carried(w).filter(x=>x.p.some(v=>v>0)&&(!per||x.t>=Date.now()-per*DAY));
  if(c.length<2)return '<div class="sub">Graf se zobrazí po zapsání alespoň dvou cen v různých dnech.</div>';
  const W=640,H=220,pl=46,pr=10,pt=10,pb=24,n=c.length;
  const all=c.flatMap(h=>h.p.filter(v=>v>0)),mn=Math.min(...all),mx=Math.max(...all),pad=(mx-mn)*.08||10,lo=mn-pad,hi=mx+pad;
  const t0=c[0].t,t1=c[n-1].t,X=i=>pl+((c[i].t-t0)/((t1-t0)||1))*(W-pl-pr),Y=v=>pt+(1-(v-lo)/(hi-lo))*(H-pt-pb);
  const cols=['#60a5fa','#f472b6','#fbbf24','#a78bfa','#34d399'];
  let g='';for(let k=0;k<4;k++){const v=lo+(hi-lo)*k/3,y=Y(v);g+=`<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" stroke="var(--bd)"/><text x="${pl-6}" y="${y+4}" text-anchor="end" font-size="10" fill="var(--mu)">${Math.round(v).toLocaleString('cs-CZ')}</text>`}
  const lines=w.shops.map((s,k)=>{const pts=c.map((h,i)=>h.p[k]>0?X(i).toFixed(1)+','+Y(h.p[k]).toFixed(1):null).filter(Boolean);return pts.length>1?`<polyline fill="none" stroke="${cols[k%5]}" stroke-width="1.3" opacity=".55" points="${pts.join(' ')}"/>`:''}).join('');
  const best=c.map((h,i)=>X(i).toFixed(1)+','+Y(minPos(h.p)).toFixed(1)).join(' ');
  const area=`${X(0)},${H-pb} ${best} ${X(n-1)},${H-pb}`;
  const xl=[0,Math.floor(n/2),n-1].map(i=>`<text x="${X(i)}" y="${H-6}" text-anchor="${i===0?'start':i===n-1?'end':'middle'}" font-size="10" fill="var(--mu)">${fshort(c[i].t)}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${g}<polygon points="${area}" fill="var(--ac)" opacity=".12"/>${lines}<polyline fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linejoin="round" points="${best}"/>${xl}</svg>
  <div class="row sub" style="margin-top:4px"><span style="color:var(--ac)">━ nejlepší cena</span>${w.shops.map((s,k)=>`<span style="color:${cols[k%5]}">─ ${esc(s.name)}</span>`).join('')}</div>`;
}
function watchModal(id,focus){
  const w=S.watches.find(x=>x.id===id);if(!w)return;
  const st=wStats(w),b=st.best,d=dropInfo(w);
  openModal(`<div class="mh"><h2 style="margin:0">Vývoj ceny a porovnání obchodů</h2><button class="btn sm" data-act="closeModal">✕</button></div>
   <div class="wtop" style="margin-bottom:12px">${imgTag({name:w.name,category:w.category,img:w.img})}<div class="t"><div class="sub gr">${b?esc(b.s.name)+' • '+st.of.length+' nabídek':'Zatím bez ceny'}</div><div class="nm">${esc(w.name)}</div></div><div class="pr">${b?`<b>${money(b.p)}</b>${st.orig?`<div class="sub"><s>${money(st.orig)}</s> <span class="gr">(−${Math.round((1-b.p/st.orig)*100)} %)</span></div>`:''}<div class="sub">Bez DPH: ${money(b.p/1.21)}</div>`:''}</div></div>
   ${d.alert&&b?`<div class="card drop" style="margin-bottom:12px;cursor:default"><div class="bang">!</div><div><b>Cena klesla o ${d.pct.toFixed(1)} % (−${money(d.abs)})</b><div class="sub">Nejvýhodnější nákup právě teď: ${esc(b.s.name)} za ${money(b.p)}</div></div></div>`:''}
   <div class="stats4"><div><span>Náskok před 2. cenou</span><b class="gr">${st.sec?sgn(st.sec.p-b.p):'—'}</b><i>${st.sec?esc(st.sec.s.name):''}</i></div><div><span>Úspora vs. průměr</span><b class="gr">${b&&st.avg?money(Math.max(0,st.avg-b.p)):'—'}</b><i>Průměr ${st.avg?money(st.avg):'—'}</i></div><div><span>Rozdíl min – max</span><b>${st.r.length?money(st.max-st.min):'—'}</b><i>${st.of.length} sledovaných možností</i></div><div><span>Nejlevnější nabídka</span><b class="gr">${b?money(b.p):'—'}</b><i>${b?esc(b.s.name):''}</i></div></div>
   <div class="card" style="margin:12px 0"><div class="row" style="justify-content:space-between"><span class="sub">Vývoj ceny v čase</span><span class="seg">${[[30,'30 dní'],[90,'3 měs.'],[365,'Rok'],[0,'Vše']].map(x=>`<button class="${(ui.wp==null?90:ui.wp)===x[0]?'on':''}" data-act="wp" data-id="${w.id}" data-v="${x[0]}">${x[1]}</button>`).join('')}</span><span class="sub">Nejníže: <b class="gr">${st.r.length?money(st.min):'—'}</b> • Nejvýše: <b>${st.r.length?money(st.max):'—'}</b> • Záznamů: ${st.r.length}</span></div>${chartSvg(w)}</div>
   <div class="card" style="margin:12px 0 0"><label class="fl" for="wrule">Kdy mě upozornit na pokles</label><select id="wrule" class="sel" data-wrule="${w.id}">${[['auto','Výchozí (o 10 % nebo o 1 200 Kč a 6 %)'],['p5','Při poklesu o 5 % a více'],['p10','Při poklesu o 10 % a více'],['p20','Při poklesu o 20 % a více'],['avg','Když cena klesne pod 30denní průměr'],['any','Při jakémkoli poklesu']].map(x=>`<option value="${x[0]}" ${(w.rule||'auto')===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></div>
   ${(w.alts&&w.alts.length>1)?`<details class="card" style="margin:12px 0 0"><summary style="cursor:pointer;font-weight:600">Není to ten správný produkt / varianta?</summary><div style="margin-top:8px;display:grid;gap:6px">${w.alts.filter(a=>a.url!==w.hurl).map(a=>`<button class="btn sm" style="text-align:left" data-act="w-alt" data-id="${w.id}" data-v="${esc(a.url)}">${esc(a.name)}</button>`).join('')}</div></details>`:''}
   <div class="row" style="margin:12px 0 0"><label class="chip ${w.fFree?'on':''}"><input type="checkbox" data-act="w-flag" data-id="${w.id}" data-v="fFree" ${w.fFree?'checked':''} style="width:auto;margin-right:6px">Jen doprava zdarma</label><label class="chip ${w.fFast?'on':''}"><input type="checkbox" data-act="w-flag" data-id="${w.id}" data-v="fFast" ${w.fFast?'checked':''} style="width:auto;margin-right:6px">Jen rychlé dodání (skladem, do 3 dnů)</label></div>
   <h2 style="margin:14px 0 8px;font-size:15px">Přehled cen a variant podle obchodů</h2>
   ${st.of.length?st.of.map((x,i)=>`<div class="offer"><div style="flex:1;min-width:0"><b>${esc(x.s.name)}</b>${i===0?' <span class="badge ok">NEJLEPŠÍ CENA</span>':` <span class="badge warn">${sgn(x.p-b.p)} (+${Math.round((x.p/b.p-1)*100)} %) oproti nejlevnějšímu</span>`}<div class="bar"><i style="width:${Math.round(b.p/x.p*100)}%"></i></div><div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap">${chips(x.m)}</div></div><b>${money(x.p)}</b>${x.s.url?`<a class="btn sm pri" target="_blank" rel="noopener" href="${esc(x.s.url)}">Otevřít</a>`:''}</div>`).join(''):'<div class="card empty">Zatím žádná zapsaná cena.</div>'}
   <details class="card" style="margin:12px 0" ${focus?'open':''}><summary style="cursor:pointer;font-weight:600">Ruční zápis ceny (nepovinné)</summary><form data-form="addOffer" style="margin-top:10px"><input type="hidden" name="id" value="${w.id}"><div class="sub" style="margin-bottom:6px">Zapsat / aktualizovat cenu z e-shopu (můžeš přidat i variantu, např. „Alza.cz (rozbalený)“)</div>
    <div class="row" style="flex-wrap:nowrap"><input name="shop" list="shopl" required placeholder="E-shop / varianta" autocomplete="off"><datalist id="shopl">${w.shops.map(s=>`<option value="${esc(s.name)}">`).join('')}</datalist><input name="price" type="number" min="1" inputmode="numeric" required placeholder="Cena Kč" style="max-width:130px"><button class="btn pri" type="submit">Zapsat</button></div>
    <input name="url" placeholder="Odkaz na nabídku (nepovinné)" style="margin-top:8px"></form></details>
   <h2 style="margin:14px 0 8px;font-size:15px">Záznamy cenové historie</h2>
   <div class="card">${st.r.length?st.r.map(x=>`<div class="rec"><span>${fshort(x.t)}. • <b>${esc(x.shop)}</b></span><span>${money(x.p)} <button class="x" data-act="del-rec" data-id="${w.id}" data-hi="${x.hi}" data-k="${x.k}" aria-label="Smazat záznam">✕</button></span></div>`).join(''):'<div class="sub">Zatím nic.</div>'}</div>
   <div class="row" style="margin-top:14px"><button class="btn" data-act="w-refresh" data-id="${w.id}">↻ Obnovit ceny</button><button class="btn" data-act="w-wish" data-id="${w.id}">Přidat do seznamu</button><div class="spacer"></div><button class="btn bad" data-act="w-del" data-id="${w.id}">Smazat produkt</button></div>`);
  if(focus)setTimeout(()=>{const i=document.querySelector('form[data-form=addOffer] input[name=shop]');if(i){i.scrollIntoView({block:'center'});i.focus()}},60);
}

/* --- Seznam --- */
function vList(){
  const items=S.wishlist.slice().sort((a,b)=>a.done-b.done);
  const total=S.wishlist.filter(x=>!x.done).reduce((a,x)=>a+(+x.price||0),0);
  return head('Nákupní seznam','Co chci koupit · zbývá '+money(total))+
  `<form class="card sec" data-form="addWish"><div class="two" style="grid-template-columns:2fr 1fr auto;align-items:end"><div class="field" style="margin:0"><label>Položka</label><input name="name" required placeholder="Např. nové sluchátka"></div><div class="field" style="margin:0"><label>Odhad ceny (Kč)</label><input name="price" type="number" min="0" inputmode="numeric"></div><button class="btn pri" type="submit">Přidat</button></div></form>`+
  (items.length?items.map(x=>`<div class="card wl ${x.done?'done':''}"><button class="ck" data-act="wl-toggle" data-id="${x.id}" aria-label="Odškrtnout">${x.done?'✓':''}</button><div class="nm">${esc(x.name)}<div class="sub">${x.price?money(x.price):'bez ceny'}</div></div>
   <button class="btn sm" data-act="wl-watch" data-id="${x.id}" title="Hlídat cenu">📉 <span class="hide-m">Hlídat</span></button>
   <button class="btn sm pri" data-act="wl-buy" data-id="${x.id}" title="Koupeno → objednávka">🛍 <span class="hide-m">Koupeno</span></button>
   <button class="btn sm bad" data-act="wl-del" data-id="${x.id}" aria-label="Smazat">✕</button></div>`).join(''):'<div class="card empty">Seznam je prázdný.</div>');
}

/* --- Analytika --- */
function vStats(){
  const g=ui.gran,shops=[...new Set(S.orders.map(o=>o.shop).filter(Boolean))].sort(),cats=[...new Set(S.orders.map(o=>o.category).filter(Boolean))].sort();
  const os=S.orders.filter(o=>(ui.aShop==='all'||o.shop===ui.aShop)&&(ui.aCat==='all'||o.category===ui.aCat)&&(ui.aSt==='all'||o.status===+ui.aSt));
  const tot=os.reduce((a,o)=>a+o.price,0);
  const key=t=>{const d=new Date(t);if(g==='year')return d.getFullYear()*1e4;if(g==='week'){const x=new Date(d);x.setDate(x.getDate()-(x.getDay()+6)%7);x.setHours(0,0,0,0);return x.getTime()}return d.getFullYear()*100+d.getMonth()};
  const lab=(k)=>g==='year'?String(k/1e4):g==='week'?'týden od '+new Date(k).toLocaleDateString('cs-CZ',{day:'numeric',month:'numeric'})+'.':String(k%100+1).padStart(2,'0')+'/'+Math.floor(k/100);
  const bk={};os.forEach(o=>{const k=key(o.date);bk[k]=(bk[k]||0)+o.price});
  const ks=Object.keys(bk).map(Number).sort((a,b)=>a-b).slice(-12),mx=Math.max(1,...ks.map(k=>bk[k]));
  const grp=f=>{const m={};os.forEach(o=>{const k=f(o)||'—';m[k]=(m[k]||0)+o.price});return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  const lst=a=>a.length?a.map(([n,v])=>`<div class="lr"><span>${esc(n)}</span><b>${v>0?money(v):'bez ceny'}</b></div>`).join(''):'<div class="sub">Žádná data.</div>';
  const opt=(arr,cur)=>`<option value="all">${arr.lbl}</option>`+arr.v.map(x=>`<option value="${esc(x[0])}" ${String(cur)===String(x[0])?'selected':''}>${esc(x[1])}</option>`).join('');
  return `<div class="top"><div><h1>Analytika výdajů a nákupů</h1><div class="sub">Filtrace podle časového období, obchodu, kategorie i stavu zásilky.</div></div>
   <div class="row"><div class="seg">${[['week','Týdny'],['month','Měsíce'],['year','Roky']].map(x=>`<button class="${g===x[0]?'on':''}" data-act="gran" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
   <select id="a-shop" class="sel">${opt({lbl:'Všechny obchody',v:shops.map(x=>[x,x])},ui.aShop)}</select><select id="a-cat" class="sel">${opt({lbl:'Všechny kategorie',v:cats.map(x=>[x,x])},ui.aCat)}</select><select id="a-st" class="sel">${opt({lbl:'Všechny stavy',v:[[0,'Neodesláno'],[1,'Na cestě'],[2,'Čeká na vyzvednutí'],[3,'Vyzvednuto']]},ui.aSt)}</select><button class="btn sm bad" data-act="a-reset">Reset</button></div></div>
   <div class="grid kpis" style="grid-template-columns:repeat(3,1fr)"><div class="card kpi"><div class="l">Vybrané výdaje</div><div class="v">${money(tot)}</div></div><div class="card kpi"><div class="l">Počet položek</div><div class="v" style="color:#38bdf8">${os.length}</div></div><div class="card kpi"><div class="l">Průměrná objednávka</div><div class="v gr">${os.length?money(tot/os.length):'—'}</div></div></div>
   <div class="cols"><div class="card"><h2>Vývoj výdajů v čase</h2>${ks.length?ks.map(k=>`<div class="br"><div class="rw"><span class="sub">${lab(k)}</span><b>${money(bk[k])}</b></div><div class="bar"><i style="width:${bk[k]/mx*100}%"></i></div></div>`).join(''):'<div class="sub">Žádná data.</div>'}</div>
   <div class="card"><h2>Podle kategorií</h2>${lst(grp(o=>o.category))}<h2 style="margin-top:16px">Top obchody</h2>${lst(grp(o=>o.shop))}</div></div>`;
}

/* --- Nastavení --- */
function vSettings(){
  const fb=S.settings.fb;
  return head('Nastavení','Vzhled, synchronizace a data')+
  `<div class="card sec"><h2>Motiv</h2><div class="themes">${Object.entries(THEMES).map(([k,v])=>`<div class="tcard ${S.settings.theme===k?'on':''}" data-act="theme" data-v="${k}"><i style="background:${v[1]}"></i>${v[0]}</div>`).join('')}</div>
   <h2 style="margin-top:16px">Akcentní barva</h2><div class="sw">${Object.entries(ACCENTS).map(([k,v])=>`<button class="${S.settings.accent===k?'on':''}" title="${v[0]}" aria-label="${v[0]}" style="background:${v[1]}" data-act="accent" data-v="${k}"></button>`).join('')}</div></div>
   <form class="card sec" data-form="fbSave"><h2>Firebase Cloud Sync</h2><div class="sub" style="margin-bottom:10px">Realtime Database přes REST. Bez konfigurace aplikace běží lokálně.</div>
    <div class="two"><div class="field"><label>databaseURL</label><input name="url" placeholder="https://projekt-default-rtdb.europe-west1.firebasedatabase.app" value="${esc(fb.url)}"></div><div class="field"><label>Cesta (tajná – funguje jako heslo)</label><div class="row" style="flex-wrap:nowrap"><input name="path" value="${esc(fb.path)}"><button class="btn" type="button" data-act="fb-secret">Vygenerovat</button></div></div></div>
    <label class="row" style="margin-bottom:10px"><input type="checkbox" name="auto" style="width:auto" ${fb.auto?'checked':''}> Automaticky odesílat změny</label>
    <div class="row"><button class="btn pri" type="submit">Uložit</button><button class="btn" type="button" data-act="fb-test">Test připojení</button><button class="btn" type="button" data-act="fb-sync">↻ Synchronizovat</button><button class="btn" type="button" data-act="fb-push">⬆ Odeslat data</button><button class="btn" type="button" data-act="fb-pull">⬇ Stáhnout data</button></div>
    <details style="margin-top:10px"><summary class="sub" style="cursor:pointer">Jak nastavit Firebase (2 minuty)</summary><ol class="sub" style="padding-left:18px;margin-top:8px;display:grid;gap:4px"><li>console.firebase.google.com → Add project → Build → Realtime Database → Create database.</li><li>Záložka Rules → vlož pravidla níže → Publish.</li><li>URL databáze (https://…firebasedatabase.app) vlož do databaseURL, u cesty klikni Vygenerovat a Uložit.</li><li>Stejné URL a cestu zadej na druhém zařízení – data se sloučí automaticky.</li></ol><div class="row" style="margin-top:8px"><button class="btn sm" type="button" data-act="copy-rules">Kopírovat pravidla</button></div><div class="sub" style="margin-top:6px">Cesta funguje jako heslo: kdo ji nezná, data nenajde. Nikomu ji nesdílej.</div></details><div class="row" style="margin-top:8px"><button class="btn sm" type="button" data-act="copy-link">Kopírovat odkaz pro spárování dalšího zařízení</button></div><div class="status" id="fbStatus">${fb.url&&fb.path?'Synchronizace zapnutá · '+esc(fb.url):'Lokální režim – chybí tajná cesta (klikni Vygenerovat a Uložit)'}</div></form>
   <div class="card sec"><h2>Instalovatelná aplikace (PWA)</h2><div class="row"><button class="btn pri" data-act="pwa-install">Nainstalovat</button><button class="btn" data-act="pwa-sw">Registrovat Service Worker</button><button class="btn" data-act="pwa-manifest">⬇ manifest.json</button><button class="btn" data-act="pwa-swfile">⬇ sw.js</button></div><div class="status" id="pwaStatus">Service Worker: neregistrován</div></div>
   <div class="card sec"><h2>Záloha dat</h2><div class="row"><button class="btn" data-act="export">⬇ Export JSON</button><button class="btn" data-act="export-copy">Kopírovat JSON</button><button class="btn" data-act="import-db">⬆ Import JSON</button><button class="btn bad" data-act="reset">Obnovit ukázková data</button></div></div>`;
}

/* ========== Modal ========== */
function openModal(html){$('#modal').innerHTML=html;$('#mbg').classList.add('on')}
function closeModal(){$('#mbg').classList.remove('on');ui.pendingDoc=null;ui.buyId=null}
$('#mbg').addEventListener('mousedown',e=>{if(e.target.id==='mbg')closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});

function orderModal(id){
  const o=S.orders.find(x=>x.id===id);if(!o)return;
  const rows=[['Obchod',o.shop],['Číslo objednávky',o.orderNo||'—'],['Datum',fdate(o.date)],['Cena',money(o.price)],['Kategorie',o.category],['Dopravce',o.carrier||'—'],['Sledovací kód',o.tracking||'—'],['PIN',o.pin||'—'],['Stav',STEPS[o.status]]];
  if(o.status===3)rows.push(['Doručeno',fdate(o.dt)],['Vrácení do',fdate(retEnd(o))+' ('+Math.max(0,left(retEnd(o)))+' dní)'],['Záruka do',fdate(warEnd(o))+' ('+Math.max(0,left(warEnd(o)))+' dní)']);
  openModal(`<div class="mh"><h2 style="margin:0">Detail objednávky</h2><button class="btn sm" data-act="closeModal">✕</button></div>
   <div class="oh" style="margin-bottom:12px">${imgTag(o)}<div class="t"><div class="n">${esc(o.name)}</div><div class="sub">${esc(o.shop)}</div></div></div>
   <table class="tbl">${rows.map(r=>`<tr><td class="sub">${r[0]}</td><td style="text-align:right">${esc(r[1])}</td></tr>`).join('')}</table>
   ${o.doc?`<div class="dz" style="margin-top:12px">📎 ${esc(o.doc.name)}${o.doc.dataUrl&&o.doc.type.startsWith('image/')?`<br><img src="${o.doc.dataUrl}" alt="">`:''}${o.doc.dataUrl&&!o.doc.type.startsWith('image/')?`<br><a href="${o.doc.dataUrl}" target="_blank" rel="noopener">Otevřít</a>`:''}</div>`:''}
   <div class="row" style="margin-top:14px"><button class="btn pri" data-act="inv" data-id="${o.id}">⬇ Stáhnout fakturu (PDF)</button><div class="spacer"></div><button class="btn bad" data-act="del" data-id="${o.id}">Smazat</button></div>`);
}

/* ========== Faktura PDF (klientsky, bez knihoven) ========== */
function invoiceCanvas(o){
  const W=1190,H=1684,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,W,H);
  const F='"Segoe UI",Roboto,Helvetica,Arial,sans-serif',T=(s,x,y,sz,w,col,al)=>{g.font=(w||'400')+' '+sz+'px '+F;g.fillStyle=col||'#111';g.textAlign=al||'left';g.fillText(s,x,y)};
  g.fillStyle='#8b5cf6';g.fillRect(0,0,W,16);
  T('FAKTURA – daňový doklad',80,140,54,'700');
  const no='FV-'+(o.orderNo||o.id).replace(/[^A-Za-z0-9]/g,'').slice(-10).toUpperCase();
  T('Číslo dokladu: '+no,80,190,26,'400','#555');
  T('Datum vystavení: '+fdate(o.date),80,226,26,'400','#555');
  T('Datum zdan. plnění: '+fdate(o.dt||o.date),80,262,26,'400','#555');
  g.strokeStyle='#ddd';g.lineWidth=2;g.beginPath();g.moveTo(80,310);g.lineTo(W-80,310);g.stroke();
  T('DODAVATEL',80,370,22,'700','#888');T(o.shop,80,414,34,'700');T(o.orderNo?'Objednávka č. '+o.orderNo:'',80,456,24,'400','#555');
  T('ODBĚRATEL',640,370,22,'700','#888');T('MyShop – osobní evidence',640,414,34,'700');T('Doprava: '+(o.carrier||'—')+(o.tracking?' · '+o.tracking:''),640,456,24,'400','#555');
  g.fillStyle='#f3f0ff';g.fillRect(80,540,W-160,64);
  T('Položka',100,582,26,'700');T('Množství',700,582,26,'700');T('Cena s DPH',W-100,582,26,'700','#111','right');
  let nm=o.name;g.font='400 28px '+F;while(g.measureText(nm).width>560&&nm.length>4)nm=nm.slice(0,-2);if(nm!==o.name)nm+='…';
  T(nm,100,664,28);T('1 ks',700,664,28);T(money(o.price),W-100,664,28,'400','#111','right');
  g.strokeStyle='#eee';g.beginPath();g.moveTo(80,696);g.lineTo(W-80,696);g.stroke();
  const base=o.price/1.21,vat=o.price-base;
  T('Základ DPH 21 %',W-460,780,26,'400','#555');T(money(base),W-100,780,26,'400','#111','right');
  T('DPH 21 %',W-460,822,26,'400','#555');T(money(vat),W-100,822,26,'400','#111','right');
  g.fillStyle='#8b5cf6';g.fillRect(W-520,860,440,84);T('Celkem k úhradě',W-500,912,26,'600','#fff');T(money(o.price),W-100,914,34,'700','#fff','right');
  T('Stav: '+STEPS[o.status]+(o.status===3?' · doručeno '+fdate(o.dt):''),80,1060,24,'400','#555');
  if(o.status===3)T('Záruka 24 měsíců do '+fdate(warEnd(o))+' · vrácení do 14 dnů do '+fdate(retEnd(o)),80,1100,24,'400','#555');
  T('Doklad vygenerován aplikací MyShop v prohlížeči. Slouží jako osobní evidence nákupu a nenahrazuje originální fakturu obchodu.',80,H-90,20,'400','#999');
  return c;
}
function makePdf(jpeg,w,h){
  const enc=new TextEncoder(),parts=[],offs=[];let off=0;
  const push=b=>{if(typeof b==='string')b=enc.encode(b);parts.push(b);off+=b.length};
  const obj=(n,body)=>{offs[n]=off;push(n+' 0 obj\n'+body+'\nendobj\n')};
  push('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  offs[4]=off;push('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');push(jpeg);push('\nendstream\nendobj\n');
  const cs='q 595 0 0 842 0 0 cm /Im0 Do Q';obj(5,'<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');
  const xo=off;let x='xref\n0 6\n0000000000 65535 f \n';for(let i=1;i<=5;i++)x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
  push(x+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xo+'\n%%EOF');
  return new Blob(parts,{type:'application/pdf'});
}
function invoice(id){
  const o=S.orders.find(x=>x.id===id);if(!o)return;
  try{
    const c=invoiceCanvas(o),b64=c.toDataURL('image/jpeg',.92).split(',')[1],bin=atob(b64),u=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    saveFile('faktura-'+(o.orderNo||o.id)+'.pdf',makePdf(u,c.width,c.height),'application/pdf');
  }catch(e){toast('Nepodařilo se vygenerovat PDF')}
}

/* ========== Import (parser + deduplikace) ========== */
const KNOWN=['Alza','Mall','Datart','CZC','Okay','Notino','Rohlík','Kaufland','AliExpress','Temu','Amazon','Electroworld','iStyle','Rokid','Nike','Zalando','Mironet','Ikea','Decathlon','Hornbach','Tsbohemia'];
function num(s){s=String(s).replace(/[\s\u00a0]/g,'');if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/\.(?=\d{3}\b)/g,'');const n=parseFloat(s);return isNaN(n)?0:Math.round(n)}
function parseText(t){
  const r={name:'',shop:'',carrier:'',price:0,tracking:'',pin:'',orderNo:'',mapQ:'',category:'Ostatní'};
  const m=(re)=>{const x=t.match(re);return x?x[1].trim():''};
  if(/z[áa]silkovn|packeta|z-?box/i.test(t))r.carrier='Zásilkovna';
  else if(/alza\s?box/i.test(t))r.carrier='AlzaBox';
  else if(/\bppl\b/i.test(t))r.carrier='PPL';
  else if(/bal[ií]kovn|česk[áa] pošt/i.test(t))r.carrier='Balíkovna';
  else if(/\bdhl\b/i.test(t))r.carrier='DHL';
  r.shop=m(/(?:obchod|e-?shop|prodejce)\s*[:\-]\s*(.+)/i);
  if(!r.shop){const k=KNOWN.find(s=>new RegExp('\\b'+s+'\\b','i').test(t));if(k)r.shop=k+(/alza|mall|czc|okay|datart/i.test(k)&&!/cz$/i.test(k)&&/alza|mall|czc/i.test(k)?'.cz':'')}
  if(!r.shop){const d=t.match(/@([a-z0-9-]+)\.[a-z.]+/i);if(d)r.shop=d[1][0].toUpperCase()+d[1].slice(1)}
  const lab=t.match(/(?:celkem|k úhradě|cena celkem|částka|total|cena)[^\d\n]{0,25}(\d[\d\s\u00a0.]*(?:,\d{1,2})?)\s*(?:Kč|CZK|,-)/i);
  if(lab)r.price=num(lab[1]);else{const all=[...t.matchAll(/(\d[\d\s\u00a0.]*(?:,\d{1,2})?)\s*(?:Kč|CZK|,-)/gi)].map(x=>num(x[1]));if(all.length)r.price=Math.max(...all)}
  r.tracking=m(/(?:sledovac[íi]\s*(?:č[íi]slo|k[óo]d)|č[íi]slo\s*z[áa]silky|č[íi]slo\s*bal[íi]ku|tracking(?:\s*number|\s*code)?|z[áa]silka)\s*[:#]?\s*([A-Z]{0,3}\d{8,14}[A-Z]{0,2}|(?=[A-Z0-9]*\d)[A-Z0-9]{8,})/i);
  if(!r.tracking)r.tracking=m(/\b(Z\d{9,10})\b/);
  r.pin=m(/(?:PIN|k[óo]d\s*pro\s*vyzvednut[íi]|vyzved[aá]vac[íi]\s*k[óo]d|k[óo]d\s*boxu)\D{0,30}(\d{4,8})/i);
  r.orderNo=m(/(?:objedn[áa]vk[auy]|order)\s*(?:č\.|číslo|no\.?|#)?\s*[:#]?\s*((?=[A-Z0-9\-\/]*\d)[A-Z0-9][A-Z0-9\-\/]{4,})/i);
  r.name=m(/(?:zboží|produkt|položka|předmět)\s*[:\-]\s*(.+)/i);
  r.mapQ=m(/(?:výdejní\s*místo|adresa\s*boxu|box|místo\s*vyzvednutí)\s*[:\-]\s*(.+)/i);
  const kw={Elektronika:/sluchátk|soundcore|anker|airpods|earbuds|telefon|notebook|tv\b|brýle|mouse|myš|kabel|nabíjec/i,Móda:/boty|tričko|bunda|kalhoty|nike|zalando/i,Kosmetika:/parfém|krém|šampon|notino/i,Domácnost:/vysavač|robot|lampa|kávovar|nábytek/i,Hobby:/lego|\bhra\b|konzol|\bkolo\b/i};
  for(const[k,re]of Object.entries(kw))if(re.test(t+' '+r.name)){r.category=k;break}
  return r;
}
function importModal(prefill){
  const p=prefill||{};
  openModal(`<div class="mh"><h2 style="margin:0">Přidat / importovat objednávku</h2><button class="btn sm" data-act="closeModal">✕</button></div>
   <div class="field"><label>Text potvrzovacího e-mailu nebo SMS od dopravce</label><textarea id="impText" placeholder="Vlož e-mail nebo SMS…"></textarea></div>
   <div class="dz"><div>Nebo nahraj doklad (PDF, foto účtenky/faktury, TXT, CSV, JSON)</div><input type="file" id="impFile" accept=".pdf,.txt,.csv,.json,image/*" style="margin-top:8px"><div id="impPrev"></div></div>
   <div class="row" style="margin-bottom:12px"><button class="btn" data-act="parse">✨ Vytáhnout údaje</button><button class="btn" data-act="sample">Vložit ukázku</button></div>
   <form data-form="importOrder"><div class="two"><div class="field"><label>Produkt / popis</label><input name="name" required value="${esc(p.name||'')}"></div><div class="field"><label>Obchod</label><input name="shop" required value="${esc(p.shop||'')}"></div></div>
   <div class="two"><div class="field"><label>Cena (Kč)</label><input name="price" type="number" min="0" required value="${p.price||''}"></div><div class="field"><label>Číslo objednávky</label><input name="orderNo" value="${esc(p.orderNo||'')}"></div></div>
   <div class="two"><div class="field"><label>Dopravce</label><select name="carrier"><option value="">—</option>${CARRIERS.map(c=>`<option ${p.carrier===c?'selected':''}>${c}</option>`).join('')}</select></div><div class="field"><label>Sledovací kód</label><input name="tracking" value="${esc(p.tracking||'')}"></div></div>
   <div class="two"><div class="field"><label>PIN (AlzaBox / Z-BOX)</label><input name="pin" value="${esc(p.pin||'')}"></div><div class="field"><label>Výdejní místo (pro mapu)</label><input name="mapQ" value="${esc(p.mapQ||'')}"></div></div>
   <div class="two"><div class="field"><label>Kategorie</label><select name="category">${CATS.map(c=>`<option ${p.category===c?'selected':''}>${c}</option>`).join('')}</select></div><div class="field"><label>Stav</label><select name="status">${STEPS.map((s,i)=>`<option value="${i}" ${(p.status??1)===i?'selected':''}>${s}</option>`).join('')}</select></div></div>
   <div id="dupBox"></div><div class="row"><button class="btn pri" type="submit">Uložit objednávku</button></div></form>`);
}
function fillForm(r){
  const f=document.querySelector('form[data-form=importOrder]');if(!f)return;
  ['name','shop','price','orderNo','tracking','pin','mapQ'].forEach(k=>{if(r[k]!==undefined&&r[k]!==''&&f.elements[k])f.elements[k].value=r[k]});
  if(r.carrier)f.elements.carrier.value=r.carrier;if(r.category)f.elements.category.value=r.category;
  if(r.pin&&f.elements.status.value==='1')f.elements.status.value='2';
}
function checkDup(){
  const f=document.querySelector('form[data-form=importOrder]');if(!f)return null;
  const o={orderNo:f.elements.orderNo.value,tracking:f.elements.tracking.value};
  const d=dupOf(o);$('#dupBox').innerHTML=d?`<div class="status" style="border-color:var(--warn);color:var(--warn);margin-bottom:10px">⚠ Duplicita: „${esc(d.name)}“ (${esc(d.shop)}) už je v přehledu se stejným číslem objednávky nebo sledovacím kódem. Stávající záznam bude aktualizován.</div>`:'';
  return d;
}
function handleFile(file){
  const prev=$('#impPrev');ui.pendingDoc=null;
  if(!file)return;
  const isText=/\.(txt|csv|json)$/i.test(file.name)||file.type.startsWith('text/')||file.type==='application/json';
  const rd=new FileReader();
  rd.onerror=()=>toast('Soubor se nepodařilo načíst');
  if(isText){
    rd.onload=()=>{
      const txt=String(rd.result);
      if(/\.json$/i.test(file.name)){try{const j=JSON.parse(txt),arr=Array.isArray(j)?j:j.orders;if(Array.isArray(arr)){const n=bulkImport(arr);closeModal();toast('Naimportováno '+n.add+' nových, aktualizováno '+n.upd);return}}catch(e){}}
      if(/\.csv$/i.test(file.name)){const arr=csvToOrders(txt);if(arr.length){const n=bulkImport(arr);closeModal();toast('Z CSV: '+n.add+' nových, '+n.upd+' aktualizováno');return}}
      $('#impText').value=txt;fillForm(parseText(txt));checkDup();prev.innerHTML='<div class="sub">Načten text ze souboru '+esc(file.name)+'</div>';
    };rd.readAsText(file);
  }else{
    rd.onload=()=>{
      const keep=file.size<1.5e6;ui.pendingDoc={name:file.name,type:file.type||'application/octet-stream',dataUrl:keep?String(rd.result):''};
      prev.innerHTML=file.type.startsWith('image/')?`<img src="${rd.result}" alt="Náhled dokladu">`:`<div style="margin-top:8px">📄 ${esc(file.name)}</div>`;
      const f=document.querySelector('form[data-form=importOrder]');if(f&&!f.elements.name.value)f.elements.name.value=file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ');
    };rd.readAsDataURL(file);
  }
}
function csvToOrders(txt){
  const L=txt.split(/\r?\n/).filter(x=>x.trim());if(L.length<2)return[];
  const sep=L[0].includes(';')?';':',',H=L[0].split(sep).map(s=>s.trim().toLowerCase().replace(/"/g,''));
  const ix=re=>H.findIndex(h=>re.test(h));const c={name:ix(/produkt|název|zboží|name/),shop:ix(/obchod|shop/),price:ix(/cena|price|částka/),carrier:ix(/dopravce|carrier/),tracking:ix(/sledov|tracking/),pin:ix(/pin/),orderNo:ix(/objedn|order/),date:ix(/datum|date/)};
  if(c.name<0||c.price<0)return[];
  return L.slice(1).map(l=>{const v=l.split(sep).map(s=>s.trim().replace(/^"|"$/g,''));const g=k=>c[k]>=0?v[c[k]]||'':'';const d=g('date')?Date.parse(g('date')):NaN;return{name:g('name'),shop:g('shop')||'Neznámý',price:num(g('price')),carrier:g('carrier'),tracking:g('tracking'),pin:g('pin'),orderNo:g('orderNo'),date:isNaN(d)?Date.now():d}}).filter(o=>o.name);
}
function bulkImport(arr){
  let add=0,upd=0;
  arr.forEach(x=>{
    const o=Object.assign({id:uid(),carrier:'',tracking:'',pin:'',mapQ:'',orderNo:'',category:'Ostatní',status:1,dt:null,img:'',doc:null,date:Date.now(),shop:'Neznámý',name:'Objednávka',price:0},x);
    o.price=+o.price||0;o.status=Math.max(0,Math.min(3,+o.status||0));if(o.status===3&&!o.dt)o.dt=o.date;
    const d=dupOf(o);if(d){Object.assign(d,Object.fromEntries(Object.entries(o).filter(([k,v])=>k!=='id'&&v!==''&&v!==null&&v!==undefined)));upd++}else{S.orders.push(o);add++}
  });
  save();render();return{add,upd};
}

/* ========== Firebase (REST) + synchronizace ========== */
const fbRoot=()=>{const f=S.settings.fb;if(!f.url||!f.path)return null;return f.url.replace(/\/+$/,'')+'/'+f.path.replace(/^\/+|\/+$/g,'')};
const fbBase=()=>{const r=fbRoot();return r?r+'.json':null};
const arr=x=>Array.isArray(x)?x.filter(Boolean):(x&&typeof x==='object'?Object.values(x):[]);
function fbSet(m,bad){const e=$('#fbStatus');if(e){e.textContent=m;e.style.color=bad?'var(--bad)':'var(--tx)'}}
function payload(){return{orders:S.orders.map(o=>({...o,doc:o.doc?{name:o.doc.name,type:o.doc.type}:null})),watches:S.watches,wishlist:S.wishlist,updated:S.updated}}
function applyRemote(d){
  const keep=Object.fromEntries(S.orders.filter(o=>o.doc&&o.doc.dataUrl).map(o=>[o.id,o.doc]));
  S.orders=arr(d.orders).map(o=>({...o,doc:o.doc?(keep[o.id]||o.doc):null}));
  S.watches=arr(d.watches).map(w=>({...w,shops:arr(w.shops),hist:arr(w.hist).map(h=>({...h,p:arr(h.p)}))}));
  S.wishlist=arr(d.wishlist);S.demo=false;S.updated=d.updated||Date.now();
  save(true,true);render();
}
async function fbTest(){const u=fbBase();if(!u){fbSet('Nejdřív zadej databaseURL.',true);return}fbSet('Testuji…');try{const r=await fetch(u+'?shallow=true');fbSet(r.ok?'✓ Připojeno ('+r.status+')':'Chyba '+r.status+' – zkontroluj pravidla databáze',!r.ok)}catch(e){fbSet('Nelze se připojit (síť / CORS / sandbox).',true)}}
async function fbPush(silent){const u=fbBase();if(!u){if(!silent)fbSet('Nejdřív zadej databaseURL.',true);return}
  if(S.demo&&silent)return;
  if(silent&&!S.orders.length&&!S.watches.length&&!S.wishlist.length)return; // ochrana: prázdná aplikace nikdy nepřepíše cloud
  try{const r=await fetch(u,{method:'PUT',body:JSON.stringify(payload())});fbSet(r.ok?'✓ Odesláno '+new Date().toLocaleTimeString('cs-CZ'):'Chyba '+r.status,!r.ok)}catch(e){fbSet('Odeslání se nezdařilo (offline?).',true)}}
async function fbPull(){const u=fbBase();if(!u){fbSet('Nejdřív zadej databaseURL.',true);return}
  try{const r=await fetch(u);if(!r.ok){fbSet('Chyba '+r.status,true);return}const d=await r.json();if(!d||!d.updated){fbSet('V cloudu zatím nejsou data.',true);return}
    applyRemote(d);fbSet('✓ Staženo '+new Date().toLocaleTimeString('cs-CZ'))}catch(e){fbSet('Stažení se nezdařilo (offline?).',true)}}
let syncing=false;
async function fbSync(manual){
  const r=fbRoot();if(!r||syncing)return;syncing=true;
  try{
    const res=await fetch(r+'/updated.json');if(!res.ok)throw new Error(res.status);
    const ru=await res.json();
    if(ru==null){if(!S.demo)await fbPush(true)}
    else if(S.demo||ru>S.updated||(!S.orders.length&&!S.watches.length&&!S.wishlist.length)){const rd=await fetch(r+'.json');const d=await rd.json();if(d&&d.updated){applyRemote(d);fbSet('✓ Staženo novější data');if(manual)toast('Staženo z cloudu')}}
    else if(ru<S.updated)await fbPush(true);
    else if(manual)fbSet('✓ Synchronizováno – beze změn');
  }catch(e){if(manual)fbSet('Synchronizace se nezdařila (offline?).',true)}
  syncing=false;
}

/* ========== PWA ========== */
let deferred=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e});
const MANIFEST={name:'MyShop – Osobní nákupní centrum',short_name:'MyShop',lang:'cs',start_url:'./',scope:'./',display:'standalone',background_color:'#050506',theme_color:'#050506',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]};
const SWSRC=`const C='myshop-v1';self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.json','icon.svg'])).then(()=>self.skipWaiting()))});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>{if(x&&x.ok){const cp=x.clone();caches.open(C).then(c=>c.put(r,cp))}return x}).catch(()=>caches.match('index.html'))))});`;
function pwaSet(m,quiet){const e=$('#pwaStatus');if(e)e.textContent=m;if(!quiet)toast(m)}
async function registerSW(quiet){
  try{
    if(!('serviceWorker' in navigator)){pwaSet('Service Worker tento prohlížeč nepodporuje');return}
    if(!/^https?:$/.test(location.protocol)){pwaSet('Service Worker vyžaduje HTTPS / localhost');return}
    await navigator.serviceWorker.register('sw.js');pwaSet('Service Worker: aktivní ✓',quiet);
  }catch(e){pwaSet('Service Worker omezen (např. v náhledu iframe): '+(e.message||e))}
}
function dynamicManifest(){
  try{
    if(document.querySelector('link[rel=manifest]')&&/^https?:$/.test(location.protocol)&&location.pathname!=='/blank')return;
    const b=new Blob([JSON.stringify(MANIFEST)],{type:'application/manifest+json'});
    let l=document.querySelector('link[rel=manifest]');if(!l){l=document.createElement('link');l.rel='manifest';document.head.appendChild(l)}l.href=URL.createObjectURL(b);
  }catch(e){}
}

/* ========== Události ========== */
document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-act]');if(!el)return;
  const a=el.dataset.act,id=el.dataset.id,v=el.dataset.v;
  const ord=()=>S.orders.find(o=>o.id===id);
  switch(a){
    case 'filter':ui.filter=v;render();break;
    case 'nav':location.hash='#'+v;break;
    case 'cycle-theme':{const ks=Object.keys(THEMES),i=ks.indexOf(S.settings.theme);S.settings.theme=ks[(i+1)%ks.length];if(S.settings.theme==='emerald')S.settings.accent='emerald';save();render();break}
    case 'done':{const o=ord();if(o){setStatus(o,3);save();render();toast('Označeno jako vyzvednuto')}break}
    case 'ics':{const o=ord();if(o)icsFor(o);break}
    case 'wf':ui.wf=v;render();break;
    case 'gran':ui.gran=v;render();break;
    case 'a-reset':ui.aShop=ui.aCat=ui.aSt='all';ui.gran='month';render();break;
    case 'w-refresh-all':{toast('Obnovuji ceny…');refreshAll(true);break}
    case 'w-refresh':{const w=S.watches.find(x=>x.id===id);if(w){toast('Obnovuji ceny…');refreshWatch(w,{announce:true})}break}
    case 'wp':ui.wp=+v;watchModal(id);break;
    case 'w-alt':{const w=S.watches.find(x=>x.id===id);if(w){w.hurl=v;w.iurl='';w.hist=[];w.shops=[];w.meta={};w.alts=[];save();watchModal(id);refreshWatch(w,{announce:true})}break}
    case 'w-flag':{const w=S.watches.find(x=>x.id===id);if(w){w[v]=!w[v];save();render();watchModal(id)}break}
    case 'w-edit':watchModal(id,true);break;
    case 'del-rec':{const w=S.watches.find(x=>x.id===id);if(w){const h=w.hist[+el.dataset.hi];if(h){h.p[+el.dataset.k]=0;if(!h.p.some(x=>x>0))w.hist.splice(+el.dataset.hi,1);save();render();watchModal(id)}}break}
    case 'copy':copy(v);break;
    case 'adv':{const o=ord();if(o){setStatus(o,o.status+1);save();render()}break}
    case 'back':{const o=ord();if(o){setStatus(o,o.status-1);save();render()}break}
    case 'inv':invoice(id);break;
    case 'detail':orderModal(id);break;
    case 'del':{S.orders=S.orders.filter(o=>o.id!==id);save();closeModal();render();toast('Objednávka smazána');break}
    case 'closeModal':closeModal();break;
    case 'openImport':importModal();break;
    case 'parse':{const r=parseText($('#impText').value);fillForm(r);checkDup();toast(r.price||r.tracking||r.pin||r.orderNo?'Údaje vytaženy – zkontroluj je':'Nic jsem nenašel, doplň ručně');break}
    case 'sample':$('#impText').value='Dobrý den, děkujeme za objednávku č. 2612049931 v Alza.cz.\nZboží: Anker Soundcore Liberty 4 NC\nCelkem k úhradě: 2 790,00 Kč\nVaši zásilku doručí AlzaBox.\nVýdejní místo: AlzaBox Praha 4 Budějovická\nSledovací číslo: AZ5512093\nPIN pro vyzvednutí: 705318';break;
    case 'watch':watchModal(id);break;
    case 'wl-toggle':{const x=S.wishlist.find(i=>i.id===id);if(x){x.done=!x.done;save();render()}break}
    case 'wl-del':S.wishlist=S.wishlist.filter(i=>i.id!==id);save();render();break;
    case 'wl-watch':{const x=S.wishlist.find(i=>i.id===id);if(x){addWatch(x.name);S.wishlist=S.wishlist.filter(i=>i.id!==id);save();location.hash='#ceny';render();toast('Přesunuto do hlídače cen')}break}
    case 'wl-buy':{const x=S.wishlist.find(i=>i.id===id);if(x){importModal({name:x.name,price:x.price,status:0});ui.buyId=id}break}
    case 'w-wish':{const w=S.watches.find(x=>x.id===id);if(w){S.wishlist.push({id:uid(),name:w.name,price:(bestOf(w)||{price:0}).price,done:false});save();closeModal();toast('Přidáno do seznamu');render()}break}
    case 'w-del':S.watches=S.watches.filter(x=>x.id!==id);save();closeModal();render();break;
    case 'theme':S.settings.theme=v;save();render();break;
    case 'accent':S.settings.accent=v;save();render();break;
    case 'period':ui.period=v;render();break;
    case 'fb-test':fbTest();break;
    case 'fb-push':fbPush();break;
    case 'fb-pull':fbPull();break;
    case 'pwa-install':if(deferred){deferred.prompt();deferred=null}else openModal(`<div class="mh"><h2 style="margin:0">Přidat na plochu</h2><button class="btn sm" data-act="closeModal">✕</button></div><div class="card" style="margin-bottom:10px"><b>iPhone / iPad (Safari)</b><div class="sub">Tlačítko Sdílet → „Přidat na plochu“ → Přidat.</div></div><div class="card" style="margin-bottom:10px"><b>Android (Chrome)</b><div class="sub">Menu ⋮ → „Instalovat aplikaci“ (nebo „Přidat na plochu“).</div></div><div class="card"><b>Počítač (Chrome / Edge)</b><div class="sub">V adresním řádku klikni na ikonu instalace ⊕ nebo Menu → „Instalovat MyShop“.</div></div><div class="sub" style="margin-top:10px">Funguje jen z adresy https:// (Vercel, GitHub Pages…), ne z náhledu nebo souboru.</div>`);break;
    case 'pwa-sw':registerSW();break;
    case 'pwa-manifest':saveFile('manifest.json',JSON.stringify(MANIFEST,null,2),'application/json');break;
    case 'pwa-swfile':saveFile('sw.js',SWSRC,'text/javascript');break;
    case 'export':saveFile('myshop-export-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(S,null,2),'application/json');break;
    case 'export-copy':copy(JSON.stringify(S));break;
    case 'import-db':openModal(`<div class="mh"><h2 style="margin:0">Import databáze</h2><button class="btn sm" data-act="closeModal">✕</button></div><div class="dz"><input type="file" id="dbFile" accept=".json,application/json"></div><form data-form="importDb"><div class="field"><label>…nebo vlož JSON</label><textarea name="json"></textarea></div><button class="btn pri" type="submit">Nahradit data</button></form>`);break;
    case 'clear-demo':S.orders=[];S.watches=[];S.wishlist=[];S.demo=false;save();render();toast('Aplikace je prázdná – přidej první objednávku');break;
    case 'fb-secret':{const i=document.querySelector('form[data-form=fbSave] input[name=path]');if(i){const a=new Uint8Array(12);crypto.getRandomValues(a);i.value='myshop-'+Array.from(a,x=>x.toString(36).padStart(2,'0')).join('').slice(0,16)}break}
    case 'fb-sync':fbSync(true);break;
    case 'copy-link':if(S.settings.fb.path)copy(location.origin+location.pathname+'#sync-'+S.settings.fb.path);else toast('Nejdřív nastav a ulož tajnou cestu');break;
    case 'copy-rules':copy('{\n  "rules": {\n    ".read": false,\n    ".write": false,\n    "$secret": { ".read": true, ".write": true }\n  }\n}');break;
    case 'reset':S=seed();save(true);render();toast('Aplikace vyprázdněna');break;
  }
});
document.addEventListener('input',e=>{if(e.target.id==='q'){ui.q=e.target.value;const pos=e.target.selectionStart;render();const q=$('#q');if(q){q.focus();q.setSelectionRange(pos,pos)}}});
document.addEventListener('change',e=>{
  if(e.target.dataset&&e.target.dataset.wrule){const w=S.watches.find(x=>x.id===e.target.dataset.wrule);if(w){w.rule=e.target.value;save();render();toast('Pravidlo upozornění uloženo')}return}
  const m={'s-shop':'shop','a-shop':'aShop','a-cat':'aCat','a-st':'aSt'}[e.target.id];if(m){ui[m]=e.target.value;render()}
  if(e.target.id==='impFile')handleFile(e.target.files[0]);
  if(e.target.id==='dbFile'){const f=e.target.files[0];if(f){const rd=new FileReader();rd.onload=()=>{document.querySelector('form[data-form=importDb] textarea').value=String(rd.result)};rd.readAsText(f)}}
  if(e.target.closest&&e.target.closest('form[data-form=importOrder]')&&/orderNo|tracking/.test(e.target.name||''))checkDup();
});
/* --- Automatické ceny (Heureka přes /api/price) --- */
const REFRESH_MS=6*3600e3;
function applyOffers(w,r){
  const prev=bestOf(w),prevP=prev?prev.price:0;
  if(!w.hurl&&!w.iurl&&!w.link&&!w.hist.some(h=>h.p.some(x=>x>0))){w.shops=[];w.hist=[]} // výchozí prázdné obchody nahradí skutečné nabídky
  const idx=n=>{let k=w.shops.findIndex(s=>s.name.toLowerCase()===n.toLowerCase());if(k<0){w.shops.push({name:n,url:r.url});k=w.shops.length-1}return k};
  const pr={};r.offers.forEach(o=>{const k=idx(o.shop);if(!pr[k]||o.price<pr[k])pr[k]=o.price});
  const pt=w.shops.map((_,k)=>pr[k]||-1);
  const last=w.hist[w.hist.length-1],same=last&&new Date(last.t).toDateString()===new Date().toDateString();
  if(same){last.p=pt}else w.hist.push({t:Date.now(),p:pt});
  w.hist=w.hist.filter(h=>Date.now()-h.t<800*DAY);
  w.meta={};r.offers.forEach(o=>{w.meta[o.shop]={ship:o.ship,days:o.days,stock:o.stock,eur:o.eur}});
  w.hurl=r.url||w.hurl||'';if(r.iurl)w.iurl=r.iurl;w.checked=Date.now();if(r.img&&!w.img)w.img=r.img;
  const now=bestOf(w);return {prevP,nowP:now?now.price:0,shop:now?now.shop:''};
}
async function refreshWatch(w,opt){
  opt=opt||{};
  try{
    const qs=w.link?'l='+encodeURIComponent(w.link):'q='+encodeURIComponent(w.name)+(w.hurl?'&u='+encodeURIComponent(w.hurl):'')+(w.iurl?'&i='+encodeURIComponent(w.iurl):'');
    const r=await (await fetch('/api/price?'+qs)).json();
    w.checked=Date.now();
    if(!r.found){save();if(opt.announce)toast('Ceny se nepodařilo najít'+(r.why?' ('+r.why+')':'')+' – zkus přesnější název nebo zapiš cenu ručně');render();return false}
    if(r.alts)w.alts=r.alts;
    if(opt.announce&&r.name&&!w.named)w.name=r.name;
    if(r.link&&r.img&&!w.img)w.img=r.img;
    const d=applyOffers(w,r);save();render();
    if(opt.announce)toast('Nalezeno '+r.offers.length+' obchodů – nejlevněji '+(d.shop||r.offers[0].shop)+' '+money(d.nowP||r.offers[0].price));
    else if(d.prevP&&d.nowP&&d.nowP<d.prevP){toast('Pokles ceny: '+w.name+' −'+money(d.prevP-d.nowP)+' ('+d.shop+')');if(dropInfo(w).alert&&window.notify)notify('Pokles ceny: '+w.name,'−'+money(d.prevP-d.nowP)+' • nejlevněji '+d.shop+' za '+money(d.nowP),'drop-'+w.id)}
    return true;
  }catch(e){if(opt.announce)toast('Hledání cen není dostupné (offline?)');return false}
}
let refreshing=false;
async function refreshAll(force){
  if(refreshing||!/^https?:$/.test(location.protocol))return;refreshing=true;
  try{for(const w of S.watches.slice(0,12)){if(force||!w.checked||Date.now()-w.checked>REFRESH_MS){await refreshWatch(w);await new Promise(r=>setTimeout(r,700))}}}finally{refreshing=false}
}
function addWatch(q){
  q=(q||'').trim();if(!q)return;let name=q,url='',link='',hurl='';
  if(/^https?:\/\//i.test(q)){
    try{
      const u=new URL(q);url=q;
      if(/(^|\.)heureka\.cz$/.test(u.hostname)&&/^\/[a-z0-9-]+\/?$/.test(u.pathname))hurl=q.split('?')[0].split('#')[0];
      else link=q;
      const seg=u.pathname.split('/').filter(Boolean).pop()||u.hostname;
      name=decodeURIComponent(seg).replace(/\.(htm|html|php)$/i,'').replace(/-d\d+$/i,'').replace(/[-_+]+/g,' ').trim();name=name.charAt(0).toUpperCase()+name.slice(1)||u.hostname;
    }catch(e){toast('Neplatný odkaz');return}
  }
  const w={id:uid(),name,url,category:'Ostatní',shops:[],hist:[],added:Date.now()};
  if(link)w.link=link;if(hurl)w.hurl=hurl;
  S.watches.unshift(w);save();autoImages();setTimeout(()=>refreshWatch(w,{announce:true}),50);return w;
}
document.addEventListener('submit',e=>{
  const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();
  const fd=Object.fromEntries(new FormData(f).entries()),k=f.dataset.form;
  if(k==='addWatch'){const w=addWatch(fd.q);if(w){f.reset();render();toast('Hledám ceny v obchodech…')}}
  if(k==='addPrice'){const w=S.watches.find(x=>x.id===fd.id),p=Math.round(+fd.price),k2=+fd.shop;if(w&&p>0){const last=w.hist[w.hist.length-1],same=last&&new Date(last.t).toDateString()===new Date().toDateString();
    if(same)last.p[k2]=p;else{const np=w.shops.map(()=>0);np[k2]=p;w.hist.push({t:Date.now(),p:np})}
    save();render();watchModal(w.id);toast('Cena zapsána')}}
  if(k==='goSearch'){ui.q=(f.querySelector('input').value||'');ui.filter='all';location.hash='#zasilky';render()}
  if(k==='addOffer'){const w=S.watches.find(x=>x.id===fd.id),p=Math.round(+fd.price),nm=(fd.shop||'').trim();if(w&&p>0&&nm){
    let k2=w.shops.findIndex(x=>x.name.toLowerCase()===nm.toLowerCase());
    if(k2<0){w.shops.push({name:nm,url:(fd.url||'').trim()});k2=w.shops.length-1}else if((fd.url||'').trim())w.shops[k2].url=fd.url.trim();
    const last=w.hist[w.hist.length-1],same=last&&new Date(last.t).toDateString()===new Date().toDateString();
    if(same){while(last.p.length<w.shops.length)last.p.push(0);last.p[k2]=p}else{const np=w.shops.map(()=>0);np[k2]=p;w.hist.push({t:Date.now(),p:np})}
    save();render();watchModal(w.id);toast('Cena zapsána')}}
  if(k==='addWish'){S.wishlist.unshift({id:uid(),name:fd.name.trim(),price:+fd.price||0,done:false});save();render()}
  if(k==='importOrder'){
    const o={id:uid(),name:fd.name.trim(),shop:fd.shop.trim(),price:+fd.price||0,orderNo:fd.orderNo.trim(),carrier:fd.carrier,tracking:fd.tracking.trim(),pin:fd.pin.trim(),mapQ:fd.mapQ.trim(),category:fd.category,status:+fd.status,date:Date.now(),dt:null,img:'',doc:ui.pendingDoc};
    if(o.status===3)o.dt=Date.now();
    const d=dupOf(o);
    if(d){Object.assign(d,Object.fromEntries(Object.entries(o).filter(([k2,v])=>k2!=='id'&&k2!=='date'&&k2!=='dt'&&v!==''&&v!==null)));setStatus(d,o.status);toast('Duplicita – záznam aktualizován')}
    else{S.orders.unshift(o);toast('Objednávka uložena')}
    if(ui.buyId){S.wishlist=S.wishlist.filter(x=>x.id!==ui.buyId);ui.buyId=null}
    save();closeModal();location.hash='#prehled';render();
  }
  if(k==='fbSave'){S.settings.fb={url:fd.url.trim(),path:(fd.path||'').trim().replace(/[.$#\[\]\/]/g,''),auto:!!fd.auto};save(true);fbSet(S.settings.fb.url&&S.settings.fb.path?'Uloženo · '+S.settings.fb.url:'Lokální režim – chybí cesta (klikni Vygenerovat)');toast('Nastavení uloženo');fbSync(true)}
  if(k==='importDb'){try{const j=JSON.parse(fd.json);if(!j.orders||!j.watches)throw 0;S=fix(j);save();closeModal();render();toast('Databáze naimportována')}catch(err){toast('Neplatný JSON zálohy')}}
});
window.addEventListener('hashchange',()=>render());

/* ========== Start ========== */
(function(){const m=(location.hash||'').match(/^#sync-([A-Za-z0-9-]{8,60})$/);if(m){S.settings.fb.url=S.settings.fb.url||DEFAULT_DB;S.settings.fb.path=m[1];S.settings.fb.auto=true;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}if(!S.orders.length&&!S.watches.length&&!S.wishlist.length)S.updated=0;save(true,true)}})();
dynamicManifest();render();setTimeout(()=>refreshAll(),2500);
if(/^https?:$/.test(location.protocol)&&window.self===window.top)registerSW(true).catch(()=>{});
fbSync().finally(()=>setTimeout(autoImages,800));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')fbSync()});
window.addEventListener('online',()=>fbSync());
setInterval(()=>{if(document.visibilityState==='visible')fbSync()},60000);
