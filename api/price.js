// GET /api/price?q=název produktu   nebo   ?u=adresa produktu na Heurece
const {lookup}=require('./_heureka');
const {idealo}=require('./_idealo');
module.exports=async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');
  const q=String(req.query.q||'').slice(0,160).trim(),u=String(req.query.u||'').slice(0,300).trim(),i=String(req.query.i||'').slice(0,300).trim();
  if(!q&&!u){res.status(400).json({error:'missing q'});return}
  try{
    const [h,d]=await Promise.all([lookup({q,u}).catch(()=>null),(q||i?idealo({q,i}).catch(()=>null):null)]);
    res.setHeader('Cache-Control','s-maxage=1800, stale-while-revalidate=3600');
    const offers=[...(h?h.offers:[]),...(d?[{shop:d.shop,price:d.price,eur:d.eur,title:d.name,ship:null,days:null,stock:''}]:[])].sort((a,b)=>a.price-b.price);
    if(!offers.length){res.status(200).json({found:false,q});return}
    res.status(200).json({found:true,name:(h&&h.name)||(d&&d.name)||q,url:h?h.url:'',iurl:d?d.url:'',img:(h&&h.img)||(d&&d.img)||'',offers});
  }catch(e){res.status(200).json({found:false,q,error:String(e.message||e)})}
};
