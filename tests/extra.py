import asyncio,json,time
from playwright.async_api import async_playwright
DAY=86400000
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1280,'height':900},service_workers='block');errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        async def route(rt):
            u=rt.request.url
            if 'firebase' in u:await rt.fulfill(status=200,body='null')
            elif '/api/' in u:await rt.fulfill(status=200,body=json.dumps({'found':False}),content_type='application/json')
            else:await rt.continue_()
        await pg.route('**/*',route)
        await pg.goto('http://localhost:8765/index.html?url=https%3A%2F%2Fwww.alza.cz%2Fx-d1.htm#ceny');await pg.wait_for_timeout(1500)
        print('share target ->',await pg.evaluate("S.watches.map(w=>w.link||w.name)"),await pg.evaluate("location.search+location.hash"))
        now=int(time.time()*1000)
        await pg.evaluate("""(n)=>{const D=86400000;S.watches=[{id:'w1',name:'Test',shops:[{name:'A',url:''}],hist:[{t:n-10*D,p:[1000]},{t:n-5*D,p:[1000]},{t:n,p:[960]}],added:n-10*D}];
          S.orders=[{id:'o1',shop:'Alza',name:'Myš',price:500,status:3,dt:n-5*D,date:n-6*D,carrier:'DPD',tracking:'12345678901234',category:'Ostatní',orderNo:'77'}];save();render()}""",now)
        print('rule auto alert (4%):',await pg.evaluate("dropInfo(S.watches[0]).alert"))
        await pg.evaluate("S.watches[0].rule='any'");print('rule any alert:',await pg.evaluate("dropInfo(S.watches[0]).alert"))
        await pg.evaluate("S.watches[0].rule='p10'");print('rule p10 alert:',await pg.evaluate("dropInfo(S.watches[0]).alert"))
        await pg.evaluate("location.hash='#ceny'");await pg.wait_for_timeout(300)
        await pg.click('[data-act=watch] >> nth=0');await pg.wait_for_timeout(300)
        print('period buttons',await pg.locator('[data-act=wp]').count(),'rule select',await pg.locator('#wrule').count())
        await pg.click('[data-act=wp][data-v="30"]');await pg.wait_for_timeout(300)
        await pg.select_option('#wrule','p5');await pg.wait_for_timeout(200)
        print('rule saved',await pg.evaluate("S.watches[0].rule"))
        await pg.evaluate("location.hash='#zasilky'");await pg.wait_for_timeout(300)
        print('dpd link',await pg.evaluate("[...document.querySelectorAll('a')].map(a=>a.href).filter(h=>/dpd/.test(h))"))
        await pg.evaluate("location.hash='#zaruky'");await pg.wait_for_timeout(300)
        print('claim btn',await pg.locator('[data-act=claim]').count())
        await pg.evaluate("S.settings.theme='auto';render()");print('auto theme ->',await pg.evaluate("document.documentElement.dataset.theme"))
        await pg.evaluate("location.hash='#nastaveni'");await pg.wait_for_timeout(300)
        print('notif card',await pg.locator('[data-act=notif-toggle]').count())
        print('errors',errs)
        await b.close()
asyncio.run(main())
