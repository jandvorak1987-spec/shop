// Idealo.de: nejnižší cena v EU (včetně obchodů jako Amazon.de) převedená na Kč kurzem ČNB.
const {toks}=require('./_heureka');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
let rate={v:0,t:0};
async function eurRate(){
  if(rate.v&&Date.now()-rate.t<6*3600e3)return rate.v;
  try{
    const r=await fetch('https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt');
    const t=await r.text(),m=t.match(/\|EUR\|([\d,]+)/);
    if(m){rate={v:parseFloat(m[1].replace(',','.')),t:Date.now()};return rate.v}
  }catch(e){}
  return rate.v||24.3;
}
async function get(url){
  const r=await fetch(url,{headers:{'User-Agent':UA,'Accept-Language':'de-DE,de;q=0.9','Accept':'text/html'},redirect:'follow'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  return {html:await r.text(),url:r.url};
}
function pickIdealo(html,q){
  const qt=toks(q);
  const urls=[...new Set([...html.matchAll(/href="(https:\/\/www\.idealo\.de\/preisvergleich\/OffersOfProduct\/\d+_-[a-z0-9-]+\.html)"/g)].map(m=>m[1]))];
  let best=null,bs=0;
  for(const u of urls){
    const slug=toks(u.split('_-')[1].replace('.html',''));
    const hit=qt.filter(t=>slug.includes(t)).length;
    if(hit<Math.max(1,Math.ceil(qt.length*.6)))continue;
    const sc=hit*10-(slug.length-hit);if(sc>bs){bs=sc;best=u}
  }
  return best;
}
function parseIdealo(html,url){
  for(const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
    let j;try{j=JSON.parse(m[1])}catch(e){continue}
    const arr=Array.isArray(j)?j:[j];
    for(const x of arr){
      if(x&&x['@type']==='Product'&&x.offers&&x.offers.lowPrice>0)
        return {name:x.name||'',eur:Number(x.offers.lowPrice),count:x.offers.offerCount||0,cur:x.offers.priceCurrency||'EUR',url,img:Array.isArray(x.image)?x.image[0]:x.image||''};
    }
  }
  return null;
}
async function idealo({q,i}){
  let page,pu=i&&/^https:\/\/www\.idealo\.de\/preisvergleich\/OffersOfProduct\//.test(i)?i:null;
  if(!pu){
    const s=await get('https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q='+encodeURIComponent(q));
    pu=pickIdealo(s.html,q);if(!pu)return null;
  }
  page=await get(pu);
  const p=parseIdealo(page.html,page.url);if(!p||p.cur!=='EUR')return null;
  const rt=await eurRate();
  return {shop:'Idealo.de (nejnižší v EU)',price:Math.round(p.eur*rt),eur:p.eur,url:p.url,count:p.count,ship:null,days:null,stock:'',img:p.img,name:p.name};
}
module.exports={idealo,parseIdealo,pickIdealo,eurRate};
