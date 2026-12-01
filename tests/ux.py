import asyncio,json
from playwright.async_api import async_playwright
db=json.load(open('/home/claude/myshop/myshop-moje-objednavky.json'))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for w,h in((375,800),(1440,900)):
            pg=await b.new_page(viewport={'width':w,'height':h},service_workers='block');errs=[]
            pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
            pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
            await pg.goto('http://localhost:8765/index.html')
            await pg.evaluate("(d)=>{S=fix(d);S.settings.fb.path='';save(true);render()}",db)
            await pg.wait_for_timeout(1200)
            print(w,'kpi',await pg.evaluate("[...document.querySelectorAll('.kpi .v')].map(x=>x.textContent)"))
            await pg.screenshot(path=f'/tmp/t/u{w}.png')
            for r in ['zasilky','ceny','analytika','nastaveni']:
                await pg.evaluate(f"location.hash='#{r}'");await pg.wait_for_timeout(300)
            res=await pg.evaluate("""()=>{const o=[];document.querySelectorAll('button,a,select').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width)return;const n=(e.getAttribute('aria-label')||e.textContent||'').trim();if(!n)o.push('NONAME');if(r.height<43)o.push('SMALL '+Math.round(r.height)+' '+n.slice(0,18))});return [...new Set(o)].slice(0,12)}""")
            print('issues',res,'unlabeled',await pg.evaluate("[...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(e=>!e.labels.length&&!e.getAttribute('aria-label')).length"))
            # dialog focus
            await pg.evaluate("location.hash='#zasilky'");await pg.wait_for_timeout(300)
            await pg.focus('[data-act=openImport]');await pg.keyboard.press('Enter');await pg.wait_for_timeout(300)
            print('dialog role',await pg.get_attribute('#modal','role'),'focus inside',await pg.evaluate("document.querySelector('#modal').contains(document.activeElement)"))
            for _ in range(40):await pg.keyboard.press('Tab')
            print('trap ok',await pg.evaluate("document.querySelector('#modal').contains(document.activeElement)"))
            await pg.keyboard.press('Escape');await pg.wait_for_timeout(200)
            print('focus restored',await pg.evaluate("document.activeElement.dataset.act"))
            await pg.keyboard.press('n');await pg.wait_for_timeout(200);print('n opens',await pg.evaluate("document.querySelector('#mbg').classList.contains('on')"));await pg.keyboard.press('Escape')
            await pg.context.set_offline(True);await pg.evaluate("dispatchEvent(new Event('offline'))");await pg.wait_for_timeout(200);print('offline banner',await pg.evaluate("!document.getElementById('offline').hidden"))
            print('ERRORS',errs)
        await b.close()
asyncio.run(main())
