const h=require('/home/claude/myshop/api/_heureka.js');
const nd={props:{pageProps:{initialData:{productDetail:{product:{name:'JBL Tour ONE M2',mainImage:{url:'https://img/x.jpg'}},offers:{regular:[
 {price:3690,name:'a',shop:{name:'Alza.cz'}},{price:2497,name:'b',shop:{name:'planeo.cz'}},{price:2815,name:'c',shop:{name:'CinemaShop'}}],highlighted:[{price:2497,name:'b',shop:{name:'planeo.cz'}}]}}}}}};
const html='<html><script id="__NEXT_DATA__" type="application/json">'+JSON.stringify(nd)+'</script></html>';
console.log(JSON.stringify(h.parseProduct(html,'https://x.heureka.cz/jbl-tour-one-m2/')));
const list='<a href="https://sluchatka.heureka.cz/jbl-tour-one-m3/"></a><a href="https://sluchatka.heureka.cz/jbl-tour-one-m2-anc/"></a><a href="https://sluchatka.heureka.cz/jbl-tour-one-m2/"></a><a href="https://www.heureka.cz/a/"></a><a href="https://herni-konzole.heureka.cz/playstation-5/"></a>';
console.log(h.pickProduct(list,'JBL Tour One M2'),h.pickProduct(list,'Sony headphones'));
