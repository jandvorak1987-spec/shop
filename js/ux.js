/* UX vrstva – přístupnost dialogů, popisky, offline stav, klávesové zkratky */
'use strict';
(function(){
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  /* ---- Popisky a role po každém vykreslení ---- */
  function a11y(){
    all('input:not([type=hidden]):not([type=checkbox]),select,textarea').forEach(e=>{
      if(e.labels&&e.labels.length||e.getAttribute('aria-label'))return;
      const t=e.placeholder||({q:'Hledat',price:'Cena v Kč',shop:'E-shop',path:'Tajná cesta synchronizace',url:'Odkaz'}[e.name])||e.name||e.id;
      if(t)e.setAttribute('aria-label',t);
    });
    all('input[type=checkbox]:not([aria-label])').forEach(e=>{const l=e.closest('label');if(!l)e.setAttribute('aria-label',e.name==='auto'?'Synchronizovat automaticky':e.name)});
    all('button').forEach(b=>{if(!b.getAttribute('aria-label')&&!b.textContent.trim())b.setAttribute('aria-label',b.title||'Tlačítko')});
    all('button.x').forEach(b=>b.setAttribute('aria-label','Smazat záznam'));
    all('.chartbox svg,.modal svg,.spark').forEach(s=>{if(s.tagName==='svg'&&!s.getAttribute('role')){s.setAttribute('role','img');s.setAttribute('aria-label','Graf vývoje ceny v čase')}});
    all('.chips .chip').forEach(c=>c.setAttribute('aria-pressed',c.classList.contains('on')));
    all('.seg button').forEach(c=>c.setAttribute('aria-pressed',c.classList.contains('on')));
    all('[data-act=watch],[data-act=detail]').forEach(e=>{if(!/BUTTON|A/.test(e.tagName)&&!e.hasAttribute('tabindex')){e.tabIndex=0;e.setAttribute('role','button')}});
  }
  const base=window.render;
  window.render=function(){const r=base.apply(this,arguments);a11y();net();return r};
  document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[role=button][data-act]:not(button)')){e.preventDefault();e.target.click()}});

  /* ---- Dialogy: role, fokus, trap, návrat fokusu, zámek scrollu ---- */
  const bg=$('#mbg'),modal=$('#modal');let opener=null;
  const foc=()=>[...modal.querySelectorAll('a[href],button:not([disabled]),input:not([type=hidden]):not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>x.offsetParent!==null);
  function onToggle(){
    const open=bg.classList.contains('on');
    if(open&&!bg.dataset.o){
      bg.dataset.o=1;opener=document.activeElement;document.body.style.overflow='hidden';
      modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.tabIndex=-1;
      setTimeout(()=>{const h=modal.querySelector('h1,h2,h3');if(h){h.id='mdl';modal.setAttribute('aria-labelledby','mdl')}const f=modal.querySelector('input:not([type=hidden]),textarea,select')||foc()[0]||modal;if(f&&!/mobile/i.test(navigator.userAgent))f.focus({preventScroll:true});else modal.focus({preventScroll:true})},60);
    }else if(!open&&bg.dataset.o){
      delete bg.dataset.o;document.body.style.overflow='';
      if(opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null;
    }
  }
  if(bg)new MutationObserver(onToggle).observe(bg,{attributes:true,attributeFilter:['class']});
  document.addEventListener('keydown',e=>{
    if(e.key!=='Tab'||!bg||!bg.classList.contains('on'))return;
    const f=foc();if(!f.length)return;const a=f[0],z=f[f.length-1];
    if(e.shiftKey&&(document.activeElement===a||document.activeElement===modal)){e.preventDefault();z.focus()}
    else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
  });

  /* ---- Offline / synchronizace ---- */
  function net(){
    const off=!navigator.onLine,b=$('#offline'),d=$('#netdot');
    if(b)b.hidden=!off;
    if(d){const fb=(typeof S!=='undefined'&&S.settings&&S.settings.fb)||{};d.className='dot '+(off?'off':(fb.path?'ok':''));
      d.parentElement.title=off?'Offline':fb.path?'Synchronizace zapnutá':'Synchronizace není nastavena – klepni pro nastavení'}
  }
  addEventListener('online',()=>{net();window.toast&&window.toast('Zpět online – synchronizuji')});
  addEventListener('offline',()=>{net();window.toast&&window.toast('Jste offline – data zůstávají v zařízení')});

  /* ---- Klávesové zkratky ---- */
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    const t=e.target,typing=t.matches&&t.matches('input,textarea,select,[contenteditable]');
    if(typing||(bg&&bg.classList.contains('on')))return;
    if(e.key==='/'){e.preventDefault();if(!$('#q')){location.hash='#zasilky'}setTimeout(()=>{const q=$('#q');if(q)q.focus()},60)}
    else if(e.key==='n'){e.preventDefault();document.querySelector('[data-act=openImport]').click()}
    else if(/^[1-6]$/.test(e.key)){const r=ROUTES[+e.key-1];if(r)location.hash='#'+r[0]}
  });
  /* skip link bez změny hash routeru */
  document.addEventListener('click',e=>{const a=e.target.closest('.skip');if(a){e.preventDefault();const m=$('#main');m.focus();m.scrollIntoView()}});
  a11y();net();
})();
