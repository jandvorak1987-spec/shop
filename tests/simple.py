import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for vw in ({'width':1280,'height':900},{'width':390,'height':800}):
            pg=await b.new_page(viewport=vw,service_workers='block');errs=[];calls=[]
            pg.on('pageerror',lambda e:errs.append(str(e)))
            async def route(rt):
                u=rt.request.url
                if '/api/price' in u:
                    calls.append(u)
                    if 'l=' in u:body={'found':True,'name':'Sony WH-1000XM5','link':'x','img':'','offers':[{'shop':'Alza.cz','price':6990,'ship':None,'days':None,'stock':'IN_STOCK'}]}
                    else:body={'found':True,'name':'JBL Tour ONE M2','url':'https://sluchatka.heureka.cz/jbl-tour-one-m2/','img':'','offers':[{'shop':'planeo.cz','price':2497,'ship':49,'days':0,'stock':'IN_STOCK'},{'shop':'Alza.cz','price':3690,'ship':49,'days':0,'stock':'IN_STOCK'}]}
                    await rt.fulfill(status=200,body=json.dumps(body),content_type='application/json')
                elif 'firebase' in u:await rt.fulfill(status=200,body='null')
                else:await rt.continue_()
            await pg.route('**/*',route)
            await pg.goto('http://localhost:8765/index.html#ceny');await pg.wait_for_timeout(400)
            print('inputs in add form',await pg.locator('form[data-form=addWatch] input').count())
            for q in ['jbl tour one m2','https://www.alza.cz/sony-wh-1000xm5-d7800.htm','https://sluchatka.heureka.cz/jbl-tour-one-m2/']:
                await pg.fill('form[data-form=addWatch] input[name=q]',q);await pg.click('form[data-form=addWatch] button[type=submit]');await pg.wait_for_timeout(700)
            print(await pg.evaluate("JSON.stringify(S.watches.map(w=>({n:w.name,link:w.link||'',hurl:w.hurl||'',shops:w.shops.map(s=>s.name)})))"))
            print([c.split('/api/price?')[1][:70] for c in calls])
            await pg.click('[data-act=watch] >> nth=0');await pg.wait_for_timeout(300)
            print('manual form collapsed',await pg.evaluate("!document.querySelector('.modal details').open"))
            await pg.screenshot(path=f's{vw["width"]}.png') if False else None
            print(errs)
        await b.close()
asyncio.run(main())
