/* Synchronizace 2.0: slučování po položkách, zálohy, obnovení, přihlášení (Firebase e-mail + heslo) */
'use strict';
(function(){
  const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const PREV='myshop.prev',DAYMS=864e5;

  /* ---------- Přihlášení: token se přidává ke všem voláním databáze ---------- */
  const auth=()=>S.settings.auth||null;
  const isDb=u=>{const b=S.settings.fb&&S.settings.fb.url;return b&&String(u).indexOf(b.replace(/\/+$/,''))===0};
  async function freshToken(){
    const a=auth();if(!a||!a.refresh)return '';
    if(a.idToken&&a.exp>Date.now()+60e3)return a.idToken;
    const r=await origFetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(a.apiKey),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.refresh)});
    const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'refresh');
    a.idToken=j.id_token;a.refresh=j.refresh_token||a.refresh;a.exp=Date.now()+(+j.expires_in||3600)*1000;
    try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
    return a.idToken;
  }
  const origFetch=window.fetch.bind(window);
  window.fetch=async function(input,init){
    try{
      const url=typeof input==='string'?input:input.url;
      if(auth()&&auth().refresh&&isDb(url)&&!/[?&]auth=/.test(url)){
        const t=await freshToken();
        if(t)input=url+(url.indexOf('?')<0?'?':'&')+'auth='+encodeURIComponent(t);
      }
    }catch(e){/* bez tokenu pokračuj – databáze případně odmítne */}
    return origFetch(input,init);
  };
  async function signIn(mode,apiKey,email,password){
    const ep=mode==='up'?'signUp':'signInWithPassword';
    const r=await origFetch('https://identitytoolkit.googleapis.com/v1/accounts:'+ep+'?key='+encodeURIComponent(apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
    const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'chyba přihlášení');
    S.settings.auth={apiKey,email:j.email,uid:j.localId,idToken:j.idToken,refresh:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000};
    try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  }

  /* ---------- Tombstony (smazané položky) ---------- */
  let prevIds=null;
  const idsNow=()=>new Set([...S.orders,...S.watches,...S.wishlist].map(x=>x.id));
  const baseSave=window.save;
  window.save=function(skipSync,keepTs){
    S.deleted=S.deleted||{};
    const now=idsNow();
    if(prevIds){
      prevIds.forEach(id=>{if(!now.has(id))S.deleted[id]=Date.now()});
      now.forEach(id=>{if(S.deleted[id]>0)S.deleted[id]=-Date.now()}); // obnovená položka (Zpět)
    }
    prevIds=now;
    const cut=Date.now()-90*DAYMS;Object.keys(S.deleted).forEach(k=>{if(Math.abs(S.deleted[k])<cut)delete S.deleted[k]});
    return baseSave.call(this,skipSync,keepTs);
  };
  prevIds=idsNow();

  window.payload=function(){return{orders:S.orders.map(o=>({...o,doc:o.doc?{name:o.doc.name,type:o.doc.type}:null})),watches:S.watches,wishlist:S.wishlist,deleted:S.deleted||{},updated:S.updated}};

  /* ---------- Slučování po položkách ---------- */
  const A=x=>Array.isArray(x)?x.filter(Boolean):(x&&typeof x==='object'?Object.values(x):[]);
  function mergeList(local,remote,del){
    const out=[],seen=new Set();let localOnly=0;
    remote.forEach(r=>{if(!r||!r.id)return;seen.add(r.id);if(!(del[r.id]>0))out.push(r)});
    local.forEach(l=>{if(seen.has(l.id)||del[l.id]>0)return;out.push(l);localOnly++});
    return {out,localOnly};
  }
  window.applyRemote=function(d){
    try{localStorage.setItem(PREV,JSON.stringify(S))}catch(e){}
    const keep=Object.fromEntries(S.orders.filter(o=>o.doc&&o.doc.dataUrl).map(o=>[o.id,o.doc]));
    const rd=d.deleted||{},ld=S.deleted||{},del={};
    new Set([...Object.keys(rd),...Object.keys(ld)]).forEach(k=>{const a=rd[k]||0,b=ld[k]||0;del[k]=Math.abs(a)>=Math.abs(b)?a:b});
    const ro=A(d.orders).map(o=>({...o,doc:o.doc?(keep[o.id]||o.doc):null}));
    const rw=A(d.watches).map(w=>({...w,shops:A(w.shops),hist:A(w.hist).map(h=>({...h,p:A(h.p)}))}));
    const o=mergeList(S.orders,ro,del),w=mergeList(S.watches,rw,del),l=mergeList(S.wishlist,A(d.wishlist),del);
    S.orders=o.out;S.watches=w.out;S.wishlist=l.out;S.deleted=del;S.demo=false;
    prevIds=idsNow();
    const extra=o.localOnly+w.localOnly+l.localOnly;
    if(extra){S.updated=Date.now();save()}   // místní položky, které v cloudu chyběly, se odešlou zpět
    else{S.updated=d.updated||Date.now();save(true,true)}
    render();
  };

  /* ---------- Zálohy ---------- */
  const bRoot=()=>{const r=fbRoot();return r?r+'-backups':null};
  const today=()=>new Date().toISOString().slice(0,10);
  async function cloudBackup(){
    const b=bRoot();if(!b||S.demo||!(S.orders.length||S.watches.length))return;
    const f=S.settings.fb;if(f.lastBackupTs&&Date.now()-f.lastBackupTs<3*3600e3)return;
    try{
      const r=await fetch(b+'/'+today()+'.json',{method:'PUT',body:JSON.stringify(payload())});
      if(!r.ok)return;f.lastBackupTs=Date.now();
      const keys=await (await fetch(b+'.json?shallow=true')).json();
      const old=Object.keys(keys||{}).sort().slice(0,-14);
      for(const k of old)await fetch(b+'/'+k+'.json',{method:'DELETE'});
      try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
    }catch(e){}
  }
  const basePush=window.fbPush;
  window.fbPush=async function(silent){const r=await basePush.call(this,silent);setTimeout(cloudBackup,300);return r};
  async function listBackups(){const b=bRoot();if(!b)return [];const k=await (await fetch(b+'.json?shallow=true')).json();return Object.keys(k||{}).sort().reverse()}
  async function restoreBackup(day){
    const b=bRoot();const d=await (await fetch(b+'/'+day+'.json')).json();if(!d||!d.orders&&!d.watches)throw new Error('záloha je prázdná');
    try{localStorage.setItem(PREV,JSON.stringify(S))}catch(e){}
    S.orders=A(d.orders);S.watches=A(d.watches).map(w=>({...w,shops:A(w.shops),hist:A(w.hist).map(h=>({...h,p:A(h.p)}))}));S.wishlist=A(d.wishlist);S.deleted={};
    prevIds=idsNow();S.updated=Date.now();save();render();
  }
  function undoLastSync(){
    const p=localStorage.getItem(PREV);if(!p)return toast('Žádný předchozí stav není uložený');
    const o=JSON.parse(p);S.orders=o.orders||[];S.watches=o.watches||[];S.wishlist=o.wishlist||[];S.deleted=o.deleted||{};prevIds=idsNow();S.updated=Date.now();save();render();toast('Vrácen stav před poslední synchronizací');
  }

  /* ---------- Nastavení: karty Zabezpečení a Zálohy ---------- */
  const baseSettings=window.vSettings;
  window.vSettings=function(){
    const a=auth(),hasPrev=!!localStorage.getItem(PREV);
    const sec=a&&a.refresh
      ?`<div class="card sec"><h2>Zabezpečení účtem</h2><div class="sub">Přihlášen jako <b>${esc(a.email)}</b>. Všechna volání databáze nesou tvůj přihlašovací token.</div>
         <div class="sub" style="margin:8px 0">Pro zamčení databáze zkopíruj pravidla a vlož je ve Firebase → Realtime Database → Rules. <b>Nejdřív</b> přihlas všechna zařízení a nastav <code>FB_SECRET</code> (viz README), jinak přestane fungovat import e-mailů a denní kontrola cen.</div>
         <div class="row"><button class="btn" data-act="sx-rules">Zkopírovat zamykací pravidla</button><button class="btn bad" data-act="sx-out">Odhlásit</button></div></div>`
      :`<div class="card sec"><h2>Zabezpečení účtem (doporučeno)</h2><div class="sub">Dnes chrání data jen tajná adresa. S přihlášením (Firebase e-mail + heslo) k nim bude mít přístup jen tvůj účet.
         Ve Firebase zapni Authentication → Sign-in method → E-mail/heslo a vytvoř si účet tady nebo v konzoli. Web API key najdeš v Project settings → General.</div>
         <form data-form="sxAuth" style="margin-top:10px"><div class="field"><label class="fl" for="sxk">Web API key</label><input id="sxk" name="apiKey" required placeholder="AIza…" autocomplete="off"></div>
         <div class="row" style="flex-wrap:nowrap;margin-top:8px"><div class="field" style="flex:1"><label class="fl" for="sxe">E-mail</label><input id="sxe" name="email" type="email" required autocomplete="username"></div><div class="field" style="flex:1"><label class="fl" for="sxp">Heslo</label><input id="sxp" name="password" type="password" minlength="6" required autocomplete="current-password"></div></div>
         <div class="row" style="margin-top:10px"><button class="btn pri" type="submit" name="mode" value="in">Přihlásit</button><button class="btn" type="submit" name="mode" value="up">Vytvořit účet</button></div></form></div>`;
    const bk=`<div class="card sec"><h2>Zálohy a obnovení</h2><div class="sub">Denní záloha se ukládá do cloudu (posledních 14 dní). Před každým stažením z cloudu se uloží i místní předchozí stav.</div>
       <div class="row" style="margin-top:8px"><button class="btn" data-act="sx-undo" ${hasPrev?'':'disabled'}>↶ Vrátit stav před poslední synchronizací</button><button class="btn" data-act="sx-list">Zobrazit cloudové zálohy</button></div><div id="sxBackups" style="margin-top:10px"></div>
       <div class="sub" style="margin-top:12px">Chyby aplikace: <button class="btn sm" data-act="sx-log">Zobrazit protokol</button></div></div>`;
    return baseSettings()+sec+bk;
  };
  document.addEventListener('click',async e=>{
    const el=e.target.closest('[data-act^=sx-]');if(!el)return;const a=el.dataset.act;
    if(a==='sx-undo')undoLastSync();
    else if(a==='sx-list'){
      const box=$('#sxBackups');box.textContent='Načítám…';
      try{const l=await listBackups();box.innerHTML=l.length?l.map(d=>`<div class="rec"><span>${esc(d)}</span><button class="btn sm" data-act="sx-restore" data-v="${esc(d)}">Obnovit</button></div>`).join(''):'<div class="sub">Zatím žádné zálohy (vzniknou po první synchronizaci).</div>'}catch(err){box.textContent='Zálohy se nepodařilo načíst.'}
    }else if(a==='sx-restore'){
      if(!confirm('Obnovit data ze zálohy '+el.dataset.v+'? Současný stav se předtím uloží a půjde vrátit.'))return;
      try{await restoreBackup(el.dataset.v);toast('Obnoveno ze zálohy '+el.dataset.v)}catch(err){toast('Obnovení se nezdařilo')}
    }else if(a==='sx-rules'){
      const uid=auth()&&auth().uid;copy('{\n  "rules": {\n    ".read": false,\n    ".write": false,\n    "$secret": {\n      ".read": "auth.uid === \''+uid+'\'",\n      ".write": "auth.uid === \''+uid+'\'"\n    }\n  }\n}');
    }else if(a==='sx-out'){delete S.settings.auth;save(true,true);render();toast('Odhlášeno')}
    else if(a==='sx-log'){const l=JSON.parse(localStorage.getItem('myshop.log')||'[]');alert(l.length?l.map(x=>x.t+' '+x.m).join('\n'):'Protokol je prázdný.')}
  });
  document.addEventListener('submit',async e=>{
    const f=e.target.closest('form[data-form=sxAuth]');if(!f)return;e.preventDefault();
    const fd=new FormData(f),mode=(e.submitter&&e.submitter.value)||'in';
    try{await signIn(mode,fd.get('apiKey').trim(),fd.get('email').trim(),fd.get('password'));render();toast(mode==='up'?'Účet vytvořen a přihlášen':'Přihlášeno');fbSync(true)}
    catch(err){toast('Přihlášení se nezdařilo: '+err.message)}
  });

  /* ---------- Protokol chyb ---------- */
  function logErr(m){try{const l=JSON.parse(localStorage.getItem('myshop.log')||'[]');l.push({t:new Date().toISOString().slice(0,19),m:String(m).slice(0,300)});localStorage.setItem('myshop.log',JSON.stringify(l.slice(-50)))}catch(e){}
    try{if(/^https?:$/.test(location.protocol))navigator.sendBeacon&&navigator.sendBeacon('/api/log',JSON.stringify({m:String(m).slice(0,300),u:location.pathname}))}catch(e){}}
  addEventListener('error',e=>logErr(e.message+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));
  addEventListener('unhandledrejection',e=>logErr('promise: '+(e.reason&&e.reason.message||e.reason)));
})();
