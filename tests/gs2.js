const fs=require('fs');const src=fs.readFileSync('/home/claude/myshop/gmail-import.gs','utf8');
const db={orders:[{id:'o1',orderNo:'555',shop:'Datart',tracking:'',status:1,date:1,name:'Datart – objednávka 555'}]};
const writes=[];
const mk=(from,subj,body)=>({getFrom:()=>from,getSubject:()=>subj,getBody:()=>body,getPlainBody:()=>body,getDate:()=>new Date()});
const msgs=[mk('DPD <info@dpd.cz>','Vaše zásilka bude doručena dnes','Číslo zásilky: 15501234567890\nOdesílatel: Datart'),mk('PPL <noreply@ppl.cz>','Zásilka připravena k vyzvednutí','Sledovací číslo 70980249778\nVýdejní místo: ABOX Blansko\nKód pro vyzvednutí: 482913'),mk('PPL <noreply@ppl.cz>','Zásilka doručena','Sledovací číslo 70980249778 byla doručena')];
const GmailApp={search:(q)=>q.includes('myshop-ceny')?[]:[{getMessages:()=>msgs}],getUserLabelByName:()=>({}),createLabel:()=>({})};
const UrlFetchApp={fetch:(u,o)=>{if(!o)return{getContentText:()=>JSON.stringify(u.includes('/orders')?db.orders:[])};writes.push([o.method,u.split('.app')[1].slice(-26),o.payload.slice(0,150)]);const j=JSON.parse(o.payload);const m=u.match(/orders\/(\d+)\.json/);if(m){db.orders[+m[1]]=o.method==='put'?j:Object.assign(db.orders[+m[1]],j)}return{getContentText:()=>''}}};
new Function('GmailApp','UrlFetchApp','Logger','PropertiesService',src+';run()')(GmailApp,UrlFetchApp,{log:console.log},{getScriptProperties:()=>({getProperty:()=>''})});
console.log(writes.map(w=>w.join(' ')).join('\n'));console.log(JSON.stringify(db.orders.map(o=>[o.id,o.shop,o.tracking,o.status,o.pin,o.carrier])));
