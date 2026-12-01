import asyncio,json
from playwright.async_api import async_playwright
O={'found':True,'name':'JBL Tour ONE M2','url':'https://sluchatka.heureka.cz/jbl-tour-one-m2/','img':'','offers':[
 {'shop':'planeo.cz','price':2497,'ship':49,'days':0,'stock':'IN_STOCK'},{'shop':'GSM-Market.cz','price':4444,'ship':0,'days':0,'stock':'IN_STOCK'},{'shop':'Elektro Oáza','price':7990,'ship':75,'days':31,'stock':'MORE_THAN_MONTH'}]}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1280,'height':900},service_workers='block');errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        async def route(rt):
            u=rt.request.url
            if '/api/price' in u:await rt.fulfill(status=200,body=json.dumps(O),content_type='application/json')
            elif 'firebase' in u:await rt.fulfill(status=200,body='null')
            else:await rt.continue_()
        await pg.route('**/*',route)
        await pg.goto('http://localhost:8765/index.html#ceny');await pg.wait_for_timeout(400)
        await pg.fill('form[data-form=addWatch] input[name=q]','jbl');await pg.click('form[data-form=addWatch] button[type=submit]');await pg.wait_for_timeout(800)
        await pg.click('[data-act=watch] >> nth=0');await pg.wait_for_timeout(300)
        print('offers',await pg.locator('.modal .offer').count())
        await pg.click('input[data-v=fFree]');await pg.wait_for_timeout(300);print('free only',await pg.locator('.modal .offer').count())
        await pg.click('input[data-v=fFree]');await pg.click('input[data-v=fFast]');await pg.wait_for_timeout(300);print('fast only',await pg.locator('.modal .offer').count())
        await pg.click('input[data-v=fFast]');await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/t/ship.png');print(errs)
        await b.close()
asyncio.run(main())
