/* MyShop – upozornění, reklamace, sdílení do aplikace, motiv „podle systému“ */
(function(){
  const supported='Notification' in window;
  // --- systémová oznámení (běží, jen když je aplikace otevřená / na pozadí v prohlížeči)
  window.notify=function(title,body,tag){
    try{
      if(!supported||Notification.permission!=='granted'||!(S.settings.notif))return;
      if(navigator.serviceWorker&&navigator.serviceWorker.ready){
        navigator.serviceWorker.ready.then(r=>r.showNotification(title,{body,tag,icon:'icon-192.png',badge:'icon-192.png'})).catch(()=>new Notification(title,{body,tag,icon:'icon-192.png'}));
      }else new Notification(title,{body,tag,icon:'icon-192.png'});
    }catch(e){}
  };
  // jednou denně: zásilka čeká na vyzvednutí / končí lhůta pro vrácení
  function dailyNotice(){
    try{
      const day=new Date().toISOString().slice(0,10);
      if(S.settings.notifiedDay===day)return;
      const parts=[];
      const wait=S.orders.filter(o=>o.status===2);
      if(wait.length)parts.push(wait.length===1?'Čeká na vyzvednutí: '+wait[0].shop+(wait[0].pin?' (PIN '+wait[0].pin+')':''):'Na vyzvednutí čeká '+wait.length+' zásilek');
      const ret=S.orders.filter(o=>o.status===3&&o.dt&&left(retEnd(o))>0&&left(retEnd(o))<=3);
      if(ret.length)parts.push('Končí lhůta pro vrácení ('+ret.map(o=>o.shop+': '+left(retEnd(o))+' d').join(', ')+')');
      if(!parts.length)return;
      S.settings.notifiedDay=day;save(true,true);
      notify('MyShop – dnešní přehled',parts.join(' • '),'daily');
    }catch(e){}
  }
  setTimeout(dailyNotice,4000);

  // --- karta v nastavení
  const prev=window.vSettings;
  window.vSettings=function(){
    let h=prev();
    const st=!supported?'Tento prohlížeč oznámení nepodporuje.':Notification.permission==='denied'?'Oznámení jsou v prohlížeči zablokovaná – povol je v nastavení webu.':S.settings.notif&&Notification.permission==='granted'?'Zapnuto.':'Vypnuto.';
    const card=`<div class="card sec"><h2>Upozornění</h2><div class="sub" style="margin-bottom:10px">Oznámení o poklesu ceny a denní přehled zásilek (vyzvednutí, lhůta pro vrácení). Fungují, dokud je aplikace otevřená nebo běží na pozadí; pro e-mailové upozornění i při zavřené aplikaci slouží skript v Gmailu (týdenní souhrn). Stav: ${st}</div>
      <div class="row"><button class="btn ${S.settings.notif?'':'pri'}" data-act="notif-toggle">${S.settings.notif?'Vypnout oznámení':'Zapnout oznámení'}</button><button class="btn" data-act="notif-test">Vyzkoušet</button></div></div>`;
    const i=h.indexOf('<form class="card sec" data-form="fbSave">');
    return i>0?h.slice(0,i)+card+h.slice(i):h+card;
  };
  document.addEventListener('click',async e=>{
    const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
    const a=b.dataset.act;
    if(a==='notif-toggle'){
      if(S.settings.notif){S.settings.notif=false;save();render();toast('Oznámení vypnuta');return}
      if(!supported){toast('Prohlížeč oznámení nepodporuje');return}
      const p=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      if(p==='granted'){S.settings.notif=true;save();render();toast('Oznámení zapnuta');notify('MyShop','Oznámení jsou zapnutá.','test')}
      else toast('Oznámení nebyla povolena');
    }else if(a==='notif-test'){
      if(!S.settings.notif){toast('Nejdřív oznámení zapni');return}
      notify('MyShop','Takhle bude vypadat upozornění na pokles ceny.','test');
    }else if(a==='claim'){
      const o=S.orders.find(x=>x.id===b.dataset.id);if(!o)return;
      const subj='Reklamace / odstoupení od smlouvy – objednávka '+(o.orderNo||'');
      const body=['Dobrý den,','','uplatňuji [reklamaci / odstoupení od smlouvy do 14 dnů] u zboží:','','Zboží: '+o.name,'Číslo objednávky: '+(o.orderNo||'—'),'Datum objednávky: '+fdate(o.date),o.dt?'Datum převzetí: '+fdate(o.dt):'','Cena: '+money(o.price),'','Popis vady / důvod: [doplňte]','Požaduji: [opravu / výměnu / vrácení peněz]','','Doklad o koupi přikládám.','','S pozdravem'].filter((x,i,arr)=>x!==''||arr[i-1]!=='').join('\n');
      location.href='mailto:?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body);
      try{navigator.clipboard&&navigator.clipboard.writeText(body)}catch(_){}
      toast('Šablona otevřena v e-mailu (zkopírována i do schránky) – doplň adresu obchodu');
    }
  });

  // --- sdílení do aplikace (Share Target): ?url= / ?text= / ?title=
  function shared(){
    const p=new URLSearchParams(location.search);
    const v=p.get('url')||p.get('text')||p.get('title');if(!v)return;
    const m=v.match(/https?:\/\/\S+/);const q=m?m[0]:v;
    history.replaceState(null,'',location.pathname+'#ceny');
    setTimeout(()=>{try{if(addWatch(q)){location.hash='#ceny';render();toast('Přidáno do hlídače cen')}}catch(e){}},600);
  }
  shared();

  // --- motiv „podle systému“
  try{matchMedia('(prefers-color-scheme: light)').addEventListener('change',()=>{if(S.settings.theme==='auto')render()})}catch(e){}
})();
