// GET /api/price?q=název produktu   nebo   ?u=adresa produktu na Heurece
const {lookup}=require('./_heureka');
const {idealo}=require('./_idealo');
const {pageLookup}=require('./_page');
module.exports=async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');
  const q=String(req.query.q||'').slice(0,160).trim(),u=String(req.query.u||'').slice(0,300).trim(),i=String(req.query.i||'').slice(0,300).trim(),l=String(req.query.l||'').slice(0,500).trim();
  if(!q&&!u&&!l){res.status(400).json({error:'missing q'});return}
  try{
    if(l){const p=await pageLookup(l).catch(e=>({err:String(e.message||e)}));res.setHeader('Cache-Control','s-maxage=900');if(!p||p.err||!p.offers.length){res.status(200).json({found:false,l,error:p&&p.err||'cena nenalezena'});return}res.status(200).json({found:true,name:p.name,url:'',link:l,img:p.img,offers:p.offers});return}
    const why=[];
    const [h,d]=await Promise.all([lookup({q,u}).catch(e=>{why.push('Heureka: '+(e.message||e));return null}),(q||i?idealo({q,i}).catch(e=>{why.push('Idealo: '+(e.message||e));return null}):null)]);
    res.setHeader('Cache-Control','s-maxage=1800, stale-while-revalidate=3600');
    const offers=[...(h?h.offers:[]),...(d?[{shop:d.shop,price:d.price,eur:d.eur,title:d.name,ship:null,days:null,stock:''}]:[])].sort((a,b)=>a.price-b.price);
    if(!offers.length){res.status(200).json({found:false,q,why:why.length?why.join('; '):'produkt nenalezen'});return}
    res.status(200).json({found:true,name:(h&&h.name)||(d&&d.name)||q,url:h?h.url:'',iurl:d?d.url:'',img:(h&&h.img)||(d&&d.img)||'',alts:(h&&h.alts)||[],offers});
  }catch(e){res.status(200).json({found:false,q,error:String(e.message||e)})}
};
