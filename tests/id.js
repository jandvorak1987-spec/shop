const i=require('/home/claude/myshop/api/_idealo.js');
const ld={"@context":"http://schema.org","@type":"Product","name":"JBL Tour One M2","offers":{"@type":"AggregateOffer","lowPrice":119,"highPrice":298,"priceCurrency":"EUR","offerCount":9},"image":["https://cdn.idealo.com/x.jpg"]};
console.log(JSON.stringify(i.parseIdealo('<script type="application/ld+json">'+JSON.stringify(ld)+'</script>','https://u')));
console.log(i.pickIdealo('<a href="https://www.idealo.de/preisvergleich/OffersOfProduct/1_-tour-one-m2-black-jbl-audio.html"></a><a href="https://www.idealo.de/preisvergleich/OffersOfProduct/2_-wh-1000xm4-sony.html"></a>','JBL Tour One M2'));
