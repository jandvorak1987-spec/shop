// Přijímá hlášení chyb z aplikace a zapisuje je do logů Vercelu (Logs v projektu).
module.exports=(req,res)=>{
  try{let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch(e){b={m:b}}}console.error('[myshop-client-error]',JSON.stringify(b||{}).slice(0,400))}catch(e){}
  res.status(204).end();
};
