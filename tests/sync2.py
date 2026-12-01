import asyncio,json,sys
sys.path.insert(0,'/home/claude/myshop/tests')
from fakefb import FakeFB
from playwright.async_api import async_playwright
DB='https://myshop-jan-default-rtdb.europe-west1.firebasedatabase.app'
P='myshop-test0001'
def item(i,n):return {'id':i,'name':n,'shop':'S','price':10,'status':1,'date':1,'orderNo':i,'carrier':'','tracking':'','pin':'','mapQ':'','category':'Ostatní','dt':None,'img':'','doc':None}
async def main():
    fb=FakeFB()
    fb.root[P]={'orders':[item('a','A'),item('b','B')],'watches':[],'wishlist':[],'updated':1000}
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(service_workers='block');pg=await ctx.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        async def route(rt):
            u=rt.request.url
            if 'googleapis.com' in u and 'signInWithPassword' in u:await rt.fulfill(status=200,body=json.dumps({'email':'a@b.cz','localId':'UID1','idToken':'TOK','refreshToken':'REF','expiresIn':'3600'}),content_type='application/json')
            elif 'firebasedatabase' in u:await fb.handle(rt)
            else:await rt.continue_()
        await pg.route('**/*',route)
        await pg.goto('http://localhost:8765/index.html#sync-'+P);await pg.wait_for_timeout(1500)
        print('1 pulled',await pg.evaluate('S.orders.map(o=>o.id)'))
        # local-only item added while remote changed elsewhere
        await pg.evaluate("S.orders.push({...S.orders[0],id:'c',name:'C'});save(true)")   # lokálně přidáno, neodesláno
        fb.root[P]['orders'].append(item('d','D'));fb.root[P]['updated']=9999999999999    # jiné zařízení přidalo D
        await pg.evaluate("fbSync(true)");await pg.wait_for_timeout(1200)
        print('2 merged',sorted(await pg.evaluate('S.orders.map(o=>o.id)')),'cloud',sorted(o['id'] for o in fb.root[P]['orders']))
        # deletion propagates via tombstone
        await pg.evaluate("S.orders=S.orders.filter(o=>o.id!=='a');save()");await pg.wait_for_timeout(2000)
        print('3 tombstone cloud',fb.root[P].get('deleted'),'orders',sorted(o['id'] for o in fb.root[P]['orders']))
        # other device (stale) pulls: simulate remote still containing a, but tombstone present
        # backups
        print('4 backups',list(fb.root.get(P+'-backups',{}).keys()))
        # restore
        day=list(fb.root[P+'-backups'].keys())[0]
        await pg.evaluate("location.hash='#nastaveni'");await pg.wait_for_timeout(300)
        await pg.click('[data-act=sx-list]');await pg.wait_for_timeout(500)
        pg.once('dialog',lambda d:asyncio.ensure_future(d.accept()))
        await pg.click('[data-act=sx-restore]');await pg.wait_for_timeout(800)
        print('5 restored',sorted(await pg.evaluate('S.orders.map(o=>o.id)')))
        await pg.click('[data-act=sx-undo]');await pg.wait_for_timeout(300)
        print('6 undo',sorted(await pg.evaluate('S.orders.map(o=>o.id)')))
        # auth
        fb.calls.clear()
        await pg.fill('#sxk','AIzaTest');await pg.fill('#sxe','a@b.cz');await pg.fill('#sxp','secret1');await pg.click('form[data-form=sxAuth] button[value=in]');await pg.wait_for_timeout(1500)
        print('7 auth',await pg.evaluate('JSON.stringify({uid:S.settings.auth&&S.settings.auth.uid})'),'db calls with token',sum(1 for c in fb.calls if c[2]),'of',len(fb.calls))
        print('ERR',errs)
        await b.close()
asyncio.run(main())
