// Společná logika: najde produkt na Heurece podle názvu a vrátí nabídky všech obchodů.
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const toks=s=>norm(s).split(' ').filter(Boolean);

async function get(url){
  const r=await fetch(url,{headers:{'User-Agent':UA,'Accept-Language':'cs-CZ,cs;q=0.9','Accept':'text/html,application/xhtml+xml'},redirect:'follow'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  return {html:await r.text(),url:r.url};
}
function nextData(html){
  const m=html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if(!m)return null;try{return JSON.parse(m[1])}catch(e){return null}
}
// Vybere z výpisu odkaz na produkt, který nejlépe odpovídá hledanému názvu.
function pickProduct(html,q){
  const qt=toks(q);if(!qt.length)return null;
  const urls=[...new Set([...html.matchAll(/href="(https:\/\/[a-z0-9-]+\.heureka\.cz\/[a-z0-9-]+\/)"/g)].map(m=>m[1]))]
    .filter(u=>!/^https:\/\/(www|akce|obchody|blog|poradna)\./.test(u));
  let best=null,bs=0;
  for(const u of urls){
    const st=toks(u.split('/')[3]);const hit=qt.filter(t=>st.includes(t)).length;
    if(hit<Math.max(1,Math.ceil(qt.length*.6)))continue;
    const score=hit*10-(st.length-hit); // méně nadbytečných slov v adrese = přesnější shoda
    if(score>bs){bs=score;best=u}
  }
  return best;
}
// Další kandidáti z výpisu (varianty/podobné produkty) pro ruční výběr.
function rankProducts(html,q,n){
  const qt=toks(q);if(!qt.length)return[];
  const urls=[...new Set([...html.matchAll(/href="(https:\/\/[a-z0-9-]+\.heureka\.cz\/[a-z0-9-]+\/)"/g)].map(m=>m[1]))]
    .filter(u=>!/^https:\/\/(www|akce|obchody|blog|poradna)\./.test(u));
  return urls.map(u=>{const st=toks(u.split('/')[3]);const hit=qt.filter(t=>st.includes(t)).length;
    return{url:u,name:u.split('/')[3].replace(/-/g,' '),s:hit*10-(st.length-hit)}})
    .filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,n||6).map(({url,name})=>({url,name}));
}
function parseProduct(html,url){
  const nd=nextData(html);
  const pd=nd&&nd.props&&nd.props.pageProps&&nd.props.pageProps.initialData&&nd.props.pageProps.initialData.productDetail;
  if(!pd||!pd.offers)return null;
  const seen=new Set(),offers=[];
  [...(pd.offers.regular||[]),...(pd.offers.highlighted||[])].forEach(o=>{
    if(!o||!o.shop||!(o.price>0))return;
    const k=o.shop.name+'|'+o.price;if(seen.has(k))return;seen.add(k);
    const av=o.availability||{};offers.push({shop:String(o.shop.name),price:Math.round(o.price),title:o.name||'',ship:typeof o.minDeliveryPrice==='number'?o.minDeliveryPrice:null,days:typeof av.days==='number'?av.days:null,stock:av.type||''});
  });
  offers.sort((a,b)=>a.price-b.price);
  const p=pd.product||{},mi=p.mainImage;
  const img=typeof mi==='string'?mi:(mi&&(mi.url||mi.src||mi.image))||'';
  return {name:p.name||'',url,img,offers};
}
async function lookup({q,u}){
  let page;
  if(u){
    if(!/^https:\/\/[a-z0-9-]+\.heureka\.cz\//.test(u))throw new Error('bad url');
    page=await get(u);
  }else{
    page=await get('https://www.heureka.cz/?h%5Bfraze%5D='+encodeURIComponent(q));
  }
  let res=parseProduct(page.html,page.url);
  if(!res&&!u){
    const alts=rankProducts(page.html,q,6);
    const pu=pickProduct(page.html,q);
    if(pu){const p2=await get(pu);res=parseProduct(p2.html,p2.url);if(res)res.alts=alts}
  }
  return res;
}
module.exports={rankProducts,lookup,parseProduct,pickProduct,toks};
