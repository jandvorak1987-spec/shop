// Cena z libovolné stránky produktu (JSON-LD / meta tagy). Funguje u většiny e-shopů; chráněné weby (např. Amazon) mohou přístup odmítnout.
const {eurRate}=require('./_idealo');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const num=v=>{if(v==null)return 0;let s=String(v).replace(/\s| /g,'');if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');return parseFloat(s)||0};
function shopName(url){
  const h=new URL(url).hostname.replace(/^www\./,'');
  const base=h.split('.').slice(0,-1).join('.')||h;
  const tld=h.split('.').pop();
  return base.charAt(0).toUpperCase()+base.slice(1)+(tld==='cz'||tld==='de'||tld==='sk'||tld==='pl'?'.'+tld:'');
}
function collectOffers(o,out){
  if(!o||typeof o!=='object')return;
  if(Array.isArray(o)){o.forEach(x=>collectOffers(x,out));return}
  if(o.price!=null||o.lowPrice!=null){out.push({price:num(o.price!=null?o.price:o.lowPrice),cur:o.priceCurrency||'',avail:String(o.availability||'')})}
  if(o.priceSpecification)collectOffers(o.priceSpecification,out);
  if(o.offers)collectOffers(o.offers,out);
}
function parsePage(html,url){
  let name='',img='';const offers=[];
  for(const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)){
    let j;try{j=JSON.parse(m[1])}catch(e){continue}
    const nodes=[];(function w(x){if(!x||typeof x!=='object')return;if(Array.isArray(x)){x.forEach(w);return}if(x['@graph'])w(x['@graph']);if(x['@type']&&/Product/.test([].concat(x['@type']).join(',')))nodes.push(x)})(j);
    nodes.forEach(p=>{if(!name&&p.name)name=String(p.name);if(!img)img=[].concat(p.image||[])[0]&&(typeof [].concat(p.image)[0]==='string'?[].concat(p.image)[0]:[].concat(p.image)[0].url)||'';collectOffers(p.offers,offers)});
  }
  if(!offers.length){
    const pm=html.match(/<meta[^>]+(?:property|itemprop|name)="(?:product:price:amount|og:price:amount|price)"[^>]+content="([^"]+)"/i)||html.match(/<meta[^>]+content="([^"]+)"[^>]+(?:property|itemprop|name)="(?:product:price:amount|og:price:amount|price)"/i);
    const cm=html.match(/<meta[^>]+(?:property|itemprop)="(?:product:price:currency|og:price:currency|priceCurrency)"[^>]+content="([^"]+)"/i);
    if(pm)offers.push({price:num(pm[1]),cur:cm?cm[1]:''});
  }
  if(!name){const t=html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i)||html.match(/<title>([^<]+)<\/title>/i);if(t)name=t[1]}
  if(!img){const i=html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);if(i)img=i[1]}
  const o=offers.filter(x=>x.price>0).sort((a,b)=>a.price-b.price)[0];
  if(!o)return null;
  return {name:name.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim(),img,price:o.price,cur:(o.cur||'CZK').toUpperCase(),inStock:!/OutOfStock|SoldOut/i.test(o.avail||''),url,shop:shopName(url)};
}
async function pageLookup(url){
  if(!/^https?:\/\//.test(url))throw new Error('bad url');
  const r=await fetch(url,{headers:{'User-Agent':UA,'Accept-Language':'cs-CZ,cs;q=0.9,en;q=0.8','Accept':'text/html'},redirect:'follow'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const p=parsePage(await r.text(),r.url);if(!p)return null;
  let czk=p.price,eur;
  if(p.cur==='EUR'){eur=p.price;czk=Math.round(p.price*await eurRate())}
  else if(p.cur!=='CZK'){return null}
  return {name:p.name,img:p.img,url,offers:[{shop:p.shop,price:Math.round(czk),eur,ship:null,days:null,stock:p.inStock?'IN_STOCK':'',title:p.name}]};
}
module.exports={pageLookup,parsePage};
