const fs=require('fs');const src=fs.readFileSync('/home/claude/myshop/gmail-import.gs','utf8');
const orders0=[{id:'o1',orderNo:'555',shop:'Datart',tracking:'',status:1,date:1,name:'X'}];
const mk=(from,subj,body)=>({getFrom:()=>from,getSubject:()=>subj,getBody:()=>body,getPlainBody:()=>body,getDate:()=>new Date()});
const cases=[
 ['DPD <info@dpd.cz>','Vaše zásilka bude doručena dnes','Číslo zásilky: 15501234567890\nOdesílatel: Datart\nZásilka je na cestě.'],
 ['PPL <noreply@ppl.cz>','Zásilka připravena k vyzvednutí','Sledovací číslo 70980249778\nVýdejní místo: ABOX Blansko Na Řadech 2347/1\nKód pro vyzvednutí: 482913'],
 ['GLS <x@gls-group.eu>','Parcel delivered','Parcel number: 5045839984 was delivered.'],
 ['UPS <pkginfo@ups.com>','Your package shipped','Tracking number 1Z999AA10123456784 is on its way'],
 ['Kdosi <info@neznamy-dopravce.cz>','Vaše zásilka je na cestě','Sledovací číslo: ZX99887766 doručíme zítra'],
 ['Amazon <shipment-tracking@amazon.de>','Shipped: Your order 305-1234567-7654321','tracking TBA123456789012'],
 ['Newsletter <a@spam.cz>','Sleva 50 %','Nakupujte teď'],
];
const F=new Function('PropertiesService',src+';return {parse}')({getScriptProperties:()=>({getProperty:()=>''})});
for(const c of cases){const r=F.parse(mk(...c));console.log(c[0].slice(0,22).padEnd(22),'=>',JSON.stringify(r))}
