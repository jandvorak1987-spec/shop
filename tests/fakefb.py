"""Jednoduchá náhrada Firebase RTDB pro testy (Playwright route)."""
import json,re
from urllib.parse import urlparse,parse_qs
class FakeFB:
    def __init__(self):self.root={};self.calls=[]
    def _walk(self,path,create=False):
        node=self.root;parts=[p for p in path.strip('/').split('/') if p]
        for p in parts:
            if not isinstance(node,dict):return None
            if p not in node:
                if not create:return None
                node[p]={}
            node=node[p]
        return node
    async def handle(self,rt):
        r=rt.request;u=urlparse(r.url);q=parse_qs(u.query);path=u.path[:-5] if u.path.endswith('.json') else u.path
        self.calls.append((r.method,path,'auth' in q))
        parts=[p for p in path.strip('/').split('/') if p]
        if r.method=='GET':
            n=self._walk(path)
            if 'shallow' in q and isinstance(n,dict):n={k:True for k in n}
            return await rt.fulfill(status=200,body=json.dumps(n),content_type='application/json')
        body=json.loads(r.post_data) if r.post_data else None
        if r.method in('PUT','PATCH'):
            if not parts:
                if r.method=='PUT':self.root=body
                else:self.root.update(body)
            else:
                par=self._walk('/'.join(parts[:-1]),True)
                if r.method=='PUT':par[parts[-1]]=body
                else:
                    cur=par.setdefault(parts[-1],{});cur.update(body)
        if r.method=='DELETE' and parts:
            par=self._walk('/'.join(parts[:-1]))
            if isinstance(par,dict):par.pop(parts[-1],None)
        return await rt.fulfill(status=200,body='null',content_type='application/json')
