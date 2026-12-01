// Denně obnoví ceny všech hlídaných produktů přímo v databázi, i když je aplikace zavřená.
// Vyžaduje proměnnou prostředí FB_PATH (tajná cesta). FB_URL je volitelná.
const {lookup}=require('./_heureka');
const {idealo}=require('./_idealo');
const {pageLookup}=require('./_page');
const DAY=864e5;
module.exports=async(req,res)=>{
  const sec=process.env.CRON_SECRET;
  if(sec&&req.headers.authorization!=='Bearer '+sec){res.status(401).json({error:'unauthorized'});return}
  const base=(process.env.FB_URL||'https://myshop-jan-default-rtdb.europe-west1.firebasedatabase.app').replace(/\/+$/,'');
  const path=process.env.FB_PATH;
  if(!path){res.status(500).json({error:'FB_PATH není nastavena'});return}
  const root=base+'/'+path;
  const SEC=process.env.FB_SECRET?'auth='+encodeURIComponent(process.env.FB_SECRET):'';
  const J=(p,q)=>root+p+'.json'+(SEC||q?'?'+[SEC,q].filter(Boolean).join('&'):'');
  try{
    const ws=await (await fetch(J('/watches'))).json();
    const list=Array.isArray(ws)?ws:Object.values(ws||{});
    const out=[];let changed=0;
    const arr=Array.isArray(ws)?ws:Object.keys(ws||{}).map(k=>ws[k]);
    for(let i=0;i<arr.length;i++){
      const w=arr[i];if(!w)continue;
      let r=null,d=null;
      if(w.link){try{r=await pageLookup(w.link);if(r)r.url=''}catch(e){}}
      else{try{r=await lookup({q:w.name,u:w.hurl})}catch(e){}
      try{d=await idealo({q:w.name,i:w.iurl})}catch(e){}
      if(!r&&d)r={url:w.hurl||'',offers:[]};}
      if(d)r.offers.push({shop:d.shop,price:d.price,eur:d.eur,ship:null,days:null,stock:''});
      if(!r||!r.offers.length){out.push({name:w.name,ok:false});continue}
      r.offers.sort((a,b)=>a.price-b.price);
      const shops=(w.shops||[]).map(s=>({...s}));
      const idx=n=>{let k=shops.findIndex(s=>s.name.toLowerCase()===n.toLowerCase());if(k<0){shops.push({name:n,url:r.url});k=shops.length-1}return k};
      const pr={};r.offers.forEach(o=>{const k=idx(o.shop);if(!pr[k]||o.price<pr[k])pr[k]=o.price});
      const pt=shops.map((_,k)=>pr[k]||-1);const meta={};r.offers.forEach(o=>{meta[o.shop]={ship:o.ship,days:o.days,stock:o.stock,eur:o.eur}});
      const hist=(w.hist||[]).slice();
      const last=hist[hist.length-1],same=last&&new Date(last.t).toDateString()===new Date().toDateString();
      if(same)hist[hist.length-1]={t:last.t,p:pt};else hist.push({t:Date.now(),p:pt});
      const keep=hist.filter(h=>Date.now()-h.t<800*DAY);
      await fetch(J('/watches/'+i),{method:'PATCH',body:JSON.stringify({shops,hist:keep,hurl:r.url||w.hurl||'',iurl:d?d.url:(w.iurl||''),checked:Date.now(),meta})});
      changed++;out.push({name:w.name,ok:true,best:r.offers[0]});
    }
    if(changed)await fetch(J(''),{method:'PATCH',body:JSON.stringify({updated:Date.now()})});
    // denní záloha celé databáze (posledních 14 dní)
    try{
      const all=await (await fetch(J(''))).json();
      if(all&&(all.orders||all.watches)){
        const bk=root+'-backups',day=new Date().toISOString().slice(0,10);
        const Q=SEC?'?'+SEC:'';
        await fetch(bk+'/'+day+'.json'+Q,{method:'PUT',body:JSON.stringify(all)});
        const keys=await (await fetch(bk+'.json?shallow=true'+(SEC?'&'+SEC:''))).json();
        for(const k of Object.keys(keys||{}).sort().slice(0,-14))await fetch(bk+'/'+k+'.json'+Q,{method:'DELETE'});
      }
    }catch(e){}
    res.status(200).json({checked:out.length,changed,out});
  }catch(e){res.status(500).json({error:String(e.message||e)})}
};
