/* FX – animace a notifikace bez závislostí (Sonner / Magic UI / Motion styl) */
'use strict';
(function(){
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* ---- Toasty ---- */
  let snap=null;
  window.toast=function(msg,opt){
    if(snap&&msg===snap.n&&!(opt&&opt.action))return;
    opt=opt||{};const box=document.getElementById('toasts');if(!box)return;
    const t=document.createElement('div'),d=opt.action?6000:2800;
    t.className='tst';t.style.setProperty('--d',d+'ms');t.setAttribute('role','status');
    t.innerHTML='<span class="ti">✓</span><span class="tm"></span><i></i>';
    t.querySelector('.tm').textContent=msg;
    const kill=()=>{if(!t.isConnected)return;t.classList.add('out');setTimeout(()=>t.remove(),320)};
    if(opt.action){const b=document.createElement('button');b.textContent=opt.action.label;b.onclick=()=>{opt.action.fn();kill()};t.insertBefore(b,t.querySelector('i'))}
    t.addEventListener('click',e=>{if(e.target.tagName!=='BUTTON')kill()});
    box.appendChild(t);setTimeout(kill,d);
    while(box.children.length>4)box.firstChild.remove();
  };
  /* ---- Zpět po smazání ---- */
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]');if(!el)return;
    const a=el.dataset.act;
    if(a==='del'||a==='w-del'||a==='wl-del')snap={a,s:JSON.stringify({o:S.orders,w:S.watches,l:S.wishlist}),n:a==='del'?'Objednávka smazána':a==='w-del'?'Produkt smazán':'Položka smazána'};
  },true);
  document.addEventListener('click',e=>{
    if(!snap)return;const sn=snap;snap=null;
    setTimeout(()=>{window.toast(sn.n,{action:{label:'Zpět',fn:()=>{const o=JSON.parse(sn.s);S.orders=o.o;S.watches=o.w;S.wishlist=o.l;save();render()}}})},30);
  });
  /* ---- Number ticker ---- */
  const nf=n=>Math.round(n).toLocaleString('cs-CZ');
  function ticker(el){
    const txt=el.textContent.trim(),m=txt.match(/^([\d\s ]*\d)(\s*Kč)?$/);if(!m)return;
    const to=parseInt(m[1].replace(/[\s ]/g,''),10),suf=m[2]||'';if(!(to>0)||reduce)return;
    const t0=performance.now(),dur=900;
    (function f(t){const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,4);el.textContent=nf(to*e)+suf;if(k<1)requestAnimationFrame(f)})(t0);
  }
  /* ---- Po každém renderu ---- */
  let lastRoute=null,lastKpi='';
  const baseRender=window.render;
  window.render=function(){
    const r=location.hash||'#prehled',changed=r!==lastRoute;lastRoute=r;
    const out=baseRender.apply(this,arguments);
    const main=document.getElementById('main');if(!main)return out;
    const kp=[...main.querySelectorAll('.kpi .v')];
    const sig=kp.map(x=>x.textContent).join('|');
    main.classList.toggle('enter',changed);
    if(changed){
      let i=0;main.querySelectorAll('.card,.rw2,.order,.offer,.sech,.top,.chips,.searchbar,.lr').forEach(x=>x.style.setProperty('--i',Math.min(i++,14)));
      main.scrollTop=0;
    }
    if(changed||sig!==lastKpi)kp.forEach(ticker);
    lastKpi=sig;
    main.querySelectorAll('.chartbox svg path[stroke],.modal svg path[stroke]').forEach(p=>{try{const l=Math.ceil(p.getTotalLength());p.style.setProperty('--len',l);p.style.strokeDasharray=l}catch(e){}});
    return out;
  };
  /* modální okno – kreslení grafu při otevření */
  const mo=new MutationObserver(()=>{document.querySelectorAll('.modal svg path[stroke]').forEach(p=>{if(p.style.strokeDasharray)return;try{const l=Math.ceil(p.getTotalLength());p.style.setProperty('--len',l);p.style.strokeDasharray=l}catch(e){}})});
  const mb=document.getElementById('modal');if(mb)mo.observe(mb,{childList:true,subtree:true});
  /* první vykreslení s animací */
  lastRoute=null;window.render();
})();
