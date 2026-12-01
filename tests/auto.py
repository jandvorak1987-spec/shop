import asyncio,json,time
from playwright.async_api import async_playwright
calls=[]
def offers(base):return {'found':True,'name':'JBL Tour ONE M2','url':'https://sluchatka.heureka.cz/jbl-tour-one-m2/','img':'','offers':[{'shop':'planeo.cz','price':base,'title':''},{'shop':'CinemaShop','price':base+318,'title':''},{'shop':'Alza.cz','price':base+1193,'title':''}]}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for vw in ({'width':1280,'height':900},{'width':390,'height':800}):
            pg=await b.new_page(viewport=vw,service_workers='block');errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text and 'Failed' not in m.text else None)
            price={'v':2990}
            async def route(rt):
                u=rt.request.url
                if '/api/price' in u:
                    calls.append(u);await rt.fulfill(status=200,body=json.dumps(offers(price['v'])),content_type='application/json')
                elif 'firebase' in u:await rt.fulfill(status=200,body='null')
                else:await rt.continue_()
            await pg.route('**/*',route)
            await pg.goto('http://localhost:8765/index.html#ceny');await pg.wait_for_timeout(500)
            await pg.fill('form[data-form=addWatch] input[name=q]','jbl tour one m2');await pg.click('form[data-form=addWatch] button[type=submit]');await pg.wait_for_timeout(900)
            w=await pg.evaluate("JSON.stringify({n:S.watches[0].name,shops:S.watches[0].shops.map(s=>s.name),h:S.watches[0].hist.map(h=>h.p),u:S.watches[0].hurl})");print(w)
            print('cards',await pg.locator('.watch').count(),'offers in card',await pg.locator('.offs > div').count())
            # simulate 3 days ago history then price drop
            await pg.evaluate("S.watches[0].hist[0].t-=3*86400000;S.watches[0].checked=0;save()")
            price['v']=2490
            await pg.evaluate("refreshAll(true)");await pg.wait_for_timeout(1500)
            print('hist len',await pg.evaluate("S.watches[0].hist.length"),'alert',await pg.evaluate("JSON.stringify(dropInfo(S.watches[0]))"),'bang',await pg.locator('.bang').count(),'toast',await pg.evaluate("[...document.querySelectorAll('.tst .tm')].map(x=>x.textContent)"))
            await pg.screenshot(path=f'/tmp/t/a{vw["width"]}.png')
            print('api calls',len(calls),'ERR',errs)
        await b.close()
asyncio.run(main())
